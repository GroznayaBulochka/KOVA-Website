import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {websiteLegalDraft,websiteDraftsMayBeMirrored} from '../scripts/current-website-legal.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = name => readFile(resolve(root, name), 'utf8');
const context = { window:{} };
vm.runInNewContext(await read('project-content.js'), context);
let translations = 0;
for (const [page, languages] of Object.entries(context.window.KOVA_PROJECT_PAGES)) {
  assert.deepEqual(Object.keys(languages).sort(), ['en','pl','ru']);
  const html = await read(`${page}.html`);
  for (const language of ['pl','en','ru']) {
    const data = languages[language];
    assert.ok(data.title && data.intro && data.label, `${page}/${language}: missing main content`);
    assert.equal(data.cards.length, languages.pl.cards.length, `${page}/${language}: missing cards`);
    assert.equal(data.actions.length, languages.pl.actions.length, `${page}/${language}: missing actions`);
    for (const [heading, content] of data.cards) assert.ok(heading && content);
    for (const [, href] of data.actions) {
      if (href.startsWith('mailto:')) assert.equal(href, 'mailto:contact@kovacompass.app');
      else if(href.startsWith('https:')) assert.ok(['https://www.instagram.com/kova_money/','https://www.tiktok.com/@kova_money'].includes(href),'Only confirmed project channels');
      else await access(resolve(root, href.split('#')[0]));
    }
    translations++;
  }
  assert.ok(html.includes(languages.pl.title), `${page}: Polish content is missing without JS`);
  assert.ok(!html.includes('document-progress'), `${page}: unverified progress percentage`);
}

const home = await read('index.html');
const landing = await read('landing.js');
const copyContext = {window:{}};
vm.runInNewContext(landing.slice(landing.indexOf('  const dictionaries'),landing.indexOf('  const videoSlides'))+'\nwindow.copy = dictionaries;',copyContext);
for (const key of new Set([...home.matchAll(/data-i18n(?:-html|-alt|-aria)?="([^"]+)"/g)].map(match=>match[1]))) {
  for (const lang of ['pl','en','ru']) assert.ok(copyContext.window.copy[lang][key], `Missing landing copy: ${lang}/${key}`);
}
const faqSection=home.match(/<section\b[^>]*\bid="faq"[^>]*>[\s\S]*?<\/section>/)?.[0]??'';
assert.equal((faqSection.match(/<details\b/g) || []).length, 10, 'All ten FAQ answers must remain available without JS');
const pages = (await readdir(root)).filter(name=>name.endsWith('.html') && name !== 'workspace.html');
for (const page of pages) {
  const html = await read(page);
  assert.ok(html.includes('site-shell.js') && html.includes('site-ui.css') && html.includes('language-picker.js'), `${page}: missing shared navigation/styles/language picker`);
}
const shell = await read('site-shell.js');
for (const target of ['contact.html','privacy.html','terms.html','cookies.html','updates.html','roadmap.html','status.html']) assert.ok(shell.includes(target));
console.log(JSON.stringify({ publicPages:pages.length, translatedProjectPages:translations, faqAnswers:10, result:'PASS' },null,2));

// Optional repository-to-repository check, without changing legal text.
if (process.argv[2]) {
  const appRoot=resolve(process.argv[2]);
  const config=JSON.parse(await read('release-config.json'));
  const version=await readFile(resolve(appRoot,'release.properties'),'utf8');
  const property=name=>version.match(new RegExp('^'+name+'=(.+)$','m'))?.[1].trim();
  assert.equal(config.appVersionName,property('VERSION_NAME'),'Current development source version');
  assert.equal(config.appVersionCode,Number(property('VERSION_CODE')),'Current development source version code');
  assert.equal(config.appVersionScope,'DEVELOPMENT_SOURCE_NOT_PUBLIC_PLAY');
  const owner=JSON.parse(await readFile(resolve(appRoot,'docs/release/OWNER_CONFIRMED_LEGAL_FACTS.json'),'utf8'));
  const approved=websiteDraftsMayBeMirrored(owner);
  const pins=JSON.parse(await read('qa/artifacts/content-refresh-2026-10-29/app-source-pins.json')).artifacts.filter(x=>x.destination?.startsWith('legal/'));
  assert.equal(pins.length,54,'All public website drafts are pinned');
  let documents=0,localSourceDrift=0;
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
  const canonical=text=>text.replace(/\r\n/g,'\n').replace(/\n*$/,'\n');
  for(const kind of ['privacy-policy','terms-of-service'])for(const lang of Object.keys(JSON.parse(await read('language-registry.json')))){
    const name=`${kind}-${lang}.md`,path=`legal/${name}`;
    const appBytes=await readFile(resolve(appRoot,'docs/release/local-freemium-legal',name));
    const publicBytes=await readFile(resolve(root,path));
    const pin=pins.find(x=>x.destination===path);
    assert.ok(pin,`${name}: known public draft pin`);
    if(hash(appBytes)!==pin.sourceSha256)localSourceDrift++;
    if(approved){
      const expected=await websiteLegalDraft(kind,lang,appBytes.toString('utf8'));
      assert.equal(canonical(publicBytes.toString('utf8')),canonical(expected),`${name}: current approved source drift`);
    }else{
      assert.equal(hash(publicBytes),pin.sha256,`${name}: preserve exact previously prepared public draft`);
      if(owner.publisher?.postalAddress)assert.ok(!publicBytes.toString('utf8').includes(owner.publisher.postalAddress),`${name}: private contact details must stay out of public drafts`);
      assert.ok(publicBytes.toString('utf8').includes('OWNER_INPUT_REQUIRED'),`${name}: pending owner approval retained`);
    }
    documents++;
  }
  console.log(JSON.stringify({websiteDraftsVerified:documents,localSourceDrift,latestAppDraftsAuthorizedForWebsite:approved,scope:approved?'Approved source plus privacy section3 delta':'Existing public draft pins preserved; newer local-only drafts deliberately not mirrored',result:'PASS'}));
}
