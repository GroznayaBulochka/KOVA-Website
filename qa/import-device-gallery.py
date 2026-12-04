"""Import reviewed *native* captures; never paint or recolor app UI.

Usage: python qa/import-device-gallery.py PATH_TO_ORIGINAL_GALLERY
Requires Pillow. Originals and private evidence stay outside the deployment.
"""
import hashlib
import json
import re
import shutil
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parents[1]
DATE = '2026-12-04'
EVIDENCE = Path('qa/artifacts/presentation-2026-12-04-native')
IDS = 'home accounts transactions budgets recurring reports calendar notes work income-goal income-detail add-expense settings more'.split()
THEMES = ('dark', 'light')
WEAR_PAGES = 'add-expense add-income goals work work-active work-break shopping tasks overview category accounts categories'.split()
PACKAGE = 'com.kova.budget.offlinequalification'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')


def copy(source, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, dest)


def local(path):
    return path.relative_to(ROOT).as_posix()


def routes_for(path, page, width, height):
    tree = ET.parse(path)
    parents = {child: parent for parent in tree.iter() for child in parent}
    def rect(node):
        bounds = re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', node.get('bounds', ''))
        if bounds:
            x, y, r, b = map(int, bounds.groups())
            if 0 <= x < r <= width and 0 <= y < b <= height:
                return (x, y, r, b)
    routes = []
    def add(target, labels, region='any'):
        for node in tree.iter('node'):
            if node.get('package') != PACKAGE:
                continue
            for label in (node.get('content-desc', ''), node.get('text', '')):
                if label.casefold().strip() not in labels:
                    continue
                clicked = node
                while clicked.get('clickable') != 'true' and clicked in parents:
                    clicked = parents[clicked]
                box = rect(clicked)
                if not box or clicked.get('clickable') != 'true':
                    continue
                x,y,r,b = box
                if b-y > height*.31 or (region=='nav' and y < height*.80):
                    continue
                if any(max(x,a)<min(r,c) and max(y,f)<min(b,d) for a,f,c,d in (row['sourceBounds'] for row in routes)):
                    continue
                left,right = round(x*1080/width),round(r*1080/width)
                top,bottom = round(y*2400/height),round(b*2400/height)
                routes.append(dict(target=target,bounds=[left,top,right-left,bottom-top],
                                   sourceBounds=list(box),uiLabel=label))
                return
    add('back', {'back','go back','navigate up','close'})
    if page in ('home','transactions'):
        add('add-expense', {'add transaction','add','new transaction','add expense'})
    if page == 'budgets':
        add('income-goal', {'income goal','income goals'})
    if page == 'income-goal':
        add('income-detail', {'salary'})
        add('budgets', {'spending limit','expense limit','spending limits','expense limits'})
    if page == 'more':
        for target,labels in [('accounts',{'accounts'}),('work',{'work & income','work and income'}),
                              ('reports',{'reports'}),('calendar',{'financial calendar'}),
                              ('settings',{'settings'}),('budgets',{'goals & limits','goals and limits'})]:
            add(target,labels)
    if page not in ('add-expense','income-detail'):
        for target in ('home','notes','more'):
            if page != target:
                add(target,{target},'nav')
    return routes


def phone_images(raw_file,theme,page):
    stem=f'current-20261204-{theme}-{page}'
    image=ROOT/'assets/screenshots'/(stem+'.png')
    copy(raw_file,image)
    derivatives=[]
    sha=digest(image)
    with Image.open(image) as raw:
        width,height=raw.size
        for w in (360,720):
            dest=image.parent/'thumbs'/f'{stem}-{w}.webp'
            h=round(height*w/width)
            dest.parent.mkdir(parents=True,exist_ok=True)
            raw.resize((w,h),Image.Resampling.LANCZOS).save(dest,'WEBP',quality=90,method=6)
            derivatives.append(dict(asset=local(dest),width=w,height=h,sourceSha256=sha,sha256=digest(dest)))
    return image,derivatives


def hero_preview(gallery):
    """Local layout review while the rest of the capture batch runs. Does not authorize a build."""
    for theme in THEMES:
        truth=read(gallery/'evidence/wear/projection.json')
        for form in ('phone','tablet'):
            assert read(gallery/'evidence'/form/theme/'wear-hero.json')==truth
        phone_images(gallery/'phone'/theme/'home.png',theme,'home')
        for form in ('tablet','wear'):
            dest=ROOT/'assets'/form/f'home-{theme}.webp'
            dest.parent.mkdir(parents=True,exist_ok=True)
            with Image.open(gallery/form/theme/'home.png') as im:
                im.save(dest,'WEBP',lossless=True,method=6)


def main(gallery):
    proof = gallery/'evidence'
    base = ROOT/EVIDENCE
    source = proof/'phone'/'dark'
    fixture = read(source/'fixture.json')
    projection = read(source/'wear-hero.json')
    pkgs = {row['package']:row for row in read(source/'packages.json')}
    app = pkgs[PACKAGE]
    assert fixture['status']=='PASS' and fixture['data']=='FICTIONAL_SYNTHETIC_ONLY'
    assert projection['currency']=='USD' and projection['asOf']==DATE and projection['balanceMinor']>0
    assert all(0<=row['percent']<=100 and row['name'] for row in projection['orbit'])
    assert read(proof/'wear'/'projection.json') == projection, 'Watch must display the very same projection'
    fixture_commit = read(source/'phone-dark.json')['sourceCommit']
    assert re.fullmatch(r'[0-9a-f]{40}',fixture_commit)
    phone_manifest=read(proof/'native-phone-tablet.json')
    assert phone_manifest['balanceMinorUnits']==projection['balanceMinor'] and phone_manifest['locale']=='en-US'
    frames={(r['device'],r['theme'],r['screen']): r for r in phone_manifest['assets']}
    assert len(frames)==len(phone_manifest['assets'])==len(IDS)*4
    # Check every required input before touching the website.
    for form in ('phone','tablet'):
        for theme in THEMES:
            evidence = proof/form/theme
            assert read(evidence/'fixture.json') == fixture
            assert read(evidence/'wear-hero.json') == projection
            notes = read(evidence/f'{form}-{theme}.json')
            assert (notes['locale'],notes['currency'],notes['sourceCommit'],notes['theme'])==('en','USD',fixture_commit,theme)
            for page in IDS:
                record=frames[form,theme,page]
                assert digest(gallery/form/theme/(page+'.png'))==record['pngSha256']
                assert digest(evidence/(page+'.xml'))==record['xmlSha256']
                assert record['targetApkSha256']==app['sha256']
                with Image.open(gallery/form/theme/(page+'.png')) as im:
                    assert im.format=='PNG' and im.size==((1080,2400) if form=='phone' else (1920,1200))
                xml = (evidence/(page+'.xml')).read_text(encoding='utf-8')
                assert f'package="{PACKAGE}"' in xml
                assert 'PLN' not in xml and 'zł' not in xml, f'Non-USD text: {form}/{theme}/{page}'
                if page=='calendar':
                    assert re.search(r'\bAll \([1-9]\d*\)',xml), f'Calendar event data is not ready: {form}/{theme}'
                if page=='reports':
                    assert 'Financial snapshot' in xml and 'Net Cash Flow' in xml, f'Report data not ready: {form}/{theme}'
    for form in ('phone','tablet','wear'):
        imgs = [gallery/form/theme/'home.png' for theme in THEMES]
        with Image.open(imgs[0]) as d,Image.open(imgs[1]) as l:
            assert d.size==l.size
            assert ImageStat.Stat(l.convert('L')).mean[0]-ImageStat.Stat(d.convert('L')).mean[0]>25, 'Not opposite native themes: '+form
    wear_evidence = proof/'wear'
    watch_run=read(wear_evidence/'screens.json')
    required={(page,theme) for page in WEAR_PAGES for theme in THEMES}
    pairs={(r['id'],r['theme']): r for r in watch_run['screenshots'] if r['id']!='home'}
    assert set(pairs)==required and len(pairs)==len([r for r in watch_run['screenshots'] if r['id']!='home']), 'Missing or duplicate Wear state'
    for (page,theme),p in pairs.items():
        src=gallery/'wear'/theme/(page+'.png')
        xml=wear_evidence/theme/(page+'.xml')
        assert digest(src)==p['sha256'] and digest(xml)==p['uiSha256']
        with Image.open(src) as im:
            assert im.format=='PNG' and im.width==im.height
        assert 'com.kova.budget.wearqa' in xml.read_text(encoding='utf-8')
    pictures,derivatives,companions,watch_screens,meta = {},[],[],[],{}
    for name in ('capture.json','projection.json','light.log','dark.log'):
        copy(proof/'wear'/name,base/'wear/native'/name)
    for name in ('screens.json','routes-projection.json','routes-light.log','routes-dark.log'):
        copy(wear_evidence/name,base/'wear/native'/name)
    for (page,theme),p in pairs.items():
        dest=ROOT/'assets/wear'/f'{page}-{theme}.webp'
        src=base/'wear'/theme/(page+'.png')
        xml=base/'wear'/theme/(page+'.xml')
        copy(gallery/'wear'/theme/(page+'.png'),src)
        copy(wear_evidence/theme/(page+'.xml'),xml)
        with Image.open(src) as raw:
            raw.save(dest,'WEBP',lossless=True,method=6)
            with Image.open(dest) as encoded:
                assert encoded.convert('RGB').tobytes()==raw.convert('RGB').tobytes()
            watch_screens.append(dict(id=page,theme=theme,device='wear',source=local(src),asset=local(dest),
                                      width=raw.width,height=raw.height,sourceSha256=digest(src),sha256=digest(dest),
                                      uiEvidence=local(xml),uiSha256=digest(xml)))
    receipts=[]
    for form in ('phone','tablet'):
        for theme in THEMES:
            p=proof/form/theme
            notes=read(p/f'{form}-{theme}.json')
            assert notes['package']==PACKAGE
            receipts.append(dict(device=form,theme=theme,versionCode=app['versionCode'],
                                 sdk=notes['sdk'],sourceCommit=notes['sourceCommit'],projection=read(p/'wear-hero.json'),
                                 screens=[dict(id=id,sha256=digest(gallery/form/theme/(id+'.png')),
                                               uiSha256=digest(p/(id+'.xml'))) for id in IDS]))
    save(base/'native-receipts.json',receipts)
    copy(proof/'native-phone-tablet.json',base/'native-phone-tablet.json')
    for theme in THEMES:
        pictures[theme]=[]
        for page in IDS:
            image,thumbs=phone_images(gallery/'phone'/theme/(page+'.png'),theme,page)
            derivatives.extend(thumbs)
            xml = base/'ui'/theme/(page+'.xml')
            copy(proof/'phone'/theme/(page+'.xml'),xml)
            with Image.open(image) as raw:
                width,height=raw.size
                pin=dict(id=page,theme=theme,asset=local(image),original=local(image),width=width,height=height,
                         sha256=digest(image),uiEvidence=local(xml),uiSha256=digest(xml),edited=False,capturedAt=DATE)
                pictures[theme].append(pin)
            routes=routes_for(xml,page,width,height)
            if theme=='dark':
                meta[page]=dict(image=local(image),captureDate=DATE,width=width,height=height,hotspots=routes)
            elif routes!=meta[page]['hotspots']:
                meta[page]['lightHotspots']=routes
        for form in ('tablet','wear'):
            src=base/form/(theme+'.png')
            dest=ROOT/'assets'/form/f'home-{theme}.webp'
            copy(gallery/form/theme/'home.png',src)
            dest.parent.mkdir(parents=True,exist_ok=True)
            with Image.open(src) as raw:
                assert (raw.width>raw.height if form=='tablet' else raw.width==raw.height)
                raw.save(dest,'WEBP',lossless=True,method=6)
                with Image.open(dest) as encoded:
                    assert encoded.convert('RGB').tobytes()==raw.convert('RGB').tobytes()
                pin=dict(device=form,theme=theme,source=local(src),asset=local(dest),width=raw.width,height=raw.height,
                         sourceSha256=digest(src),sha256=digest(dest))
            if form=='tablet':
                ui=base/form/(theme+'.xml')
                copy(proof/form/theme/'home.xml',ui)
                pin.update(uiEvidence=local(ui),uiSha256=digest(ui))
            companions.append(pin)
    save(base/'fixture.json',fixture)
    save(base/'projection.json',projection)
    cap=dict(schema='coherent-device-gallery-v1',status='PASS',data=fixture['data'],payments=0,sourceCommit=fixture_commit,
             appVersionName=app['versionName'],appVersionCode=app['versionCode'],targetApkSha256=app['sha256'],
             testApkSha256=frames['phone','dark','home']['testApkSha256'],testApkScope='phone/dark/home; see native-phone-tablet.json for each frame',
             capturedAt=DATE,fixture=fixture,projection=projection,
             runtime=dict(packageName=PACKAGE,language='en',currency='USD',premium='INSTRUMENTATION_ONLY_MOCK_NOT_PLAY',
                          captureMethod='Actual isolated Android UI, synthetic Room ledger; watch uses verified phone projection.'),
             screenshots=pictures['dark'],alternates=pictures['light'],derivatives=derivatives,companions=companions,
             watchScreens=watch_screens)
    save(base/'provenance.json',cap)
    text=ROOT/'phone-preview-data.js'
    prefix='// Captured screen coordinates and localized preview labels.\nwindow.KOVA_PHONE_DATA = Object.freeze('
    data=json.loads(text.read_text(encoding='utf-8').removeprefix(prefix).removesuffix(');\n'))
    for page,entry in meta.items():
        target=next((s for s in data['screens'] if s['id']==page),None)
        if target is None:
            data['overrides'][page]=entry
        else:
            target.pop('lightHotspots',None)
            target.update(entry)
    text.write_text(prefix+json.dumps(data,ensure_ascii=False,indent=2)+');\n',encoding='utf-8',newline='\n')
    config=read(ROOT/'release-config.json')
    config.update(presentationEvidence=(EVIDENCE/'provenance.json').as_posix(),presentationLanguage='en',
                  presentationVersionName=app['versionName'],presentationVersionCode=app['versionCode'],
                  appVersionSourceRevision=fixture_commit[:8],presentationSource=fixture_commit,presentationScreens=len(IDS))
    save(ROOT/'release-config.json',config)
    print(f'{len(IDS)*2} native phone images, {len(derivatives)} thumbnails, {len(companions)} companion previews')


if __name__=='__main__':
    (hero_preview if '--hero-preview' in sys.argv[2:] else main)(Path(sys.argv[1]).resolve(strict=True))
