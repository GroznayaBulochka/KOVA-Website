import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {languages,pages,prepareRenderer,urlPath} from '../scripts/seo.mjs';

const root=new URL('../',import.meta.url),read=name=>readFile(new URL(name,root),'utf8');
const render=await prepareRenderer(root),origin='https://kovacompass.app';
let checks=0;
for(const page of pages){
  const source=await read(page+'.html');
  for(const lang of languages){
    const html=await render(source,page,lang,origin,true);
    const footer=html.match(/<footer class="public-footer">([\s\S]*?)<\/footer>/)?.[1];
    assert.ok(footer,`${lang}/${page}: full static public footer`);
    const local=target=>urlPath(target,lang)+(lang==='pl'?'?lang=pl':'');
    for(const target of ['contact','status','privacy','terms','cookies','delete-account'])assert.ok(footer.includes(`href="${local(target)}"`),`${lang}/${page}: footer ${target}`);
    assert.ok(footer.includes('href="mailto:contact@kovacompass.app"'));
    assert.ok(footer.includes('href="#main"'));
    assert.equal((html.match(/<footer\b/g)||[]).length,1);
    assert.equal((html.match(/id="main"/g)||[]).length,1);
    assert.ok(html.includes('class="skip-link" href="#main"'));
    assert.ok(html.includes('class="language-fallback" href="#site-languages"'));
    assert.ok(html.includes('class="menu-fallback" href="#public-nav"'));
    const alternatives=html.match(/<nav class="seo-language-links" id="site-languages"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(alternatives,`${lang}/${page}: language alternatives`);
    assert.equal((alternatives.match(/data-language-link/g)||[]).length,27);
    assert.equal((alternatives.match(/aria-current="page"/g)||[]).length,1);
    assert.ok(alternatives.includes(`href="${local(page)}" aria-current="page"`));
    for(const l of languages)assert.ok(alternatives.includes(`href="${urlPath(page,l)}${l==='pl'?'?lang=pl':''}"`));
    assert.ok(html.includes('<meta name="theme-color" content="#fafaf8" media="(prefers-color-scheme: light)">'));
    assert.ok(html.includes('<meta name="theme-color" content="#0b0c09" media="(prefers-color-scheme: dark)">'));
    checks++;
  }
}
const css=await read('theme.css');
const blocks=[css.match(/:root \{([^}]+)\}/)[1],css.match(/:root\[data-theme="dark"\] \{([^}]+)\}/)[1]];
const palette=block=>Object.fromEntries([...block.matchAll(/--theme-([a-z-]+):\s*(#[\da-f]{6})(?:;|\s*;)/g)].map(([,k,v])=>[k,v]));
const luminance=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).reduce((sum,c,i)=>sum+(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const aLum=luminance(a)+.05,bLum=luminance(b)+.05;return Math.max(aLum,bLum)/Math.min(aLum,bLum);};
const palettes=blocks.map(palette);
assert.deepEqual(palettes.map(p=>[p.paper,p.surface,p.ink,p.accent]),[
  ['#fafaf8','#ffffff','#111111','#946400'],['#0b0c09','#16160f','#f8f4ec','#f8bb45']
],'Public palette agrees with app KovaTokens default roles');
const ratios=[];
for(const p of palettes){
  for(const foreground of ['ink','muted','accent'])for(const background of ['paper','surface','raised','tint','footer']){
    const ratio=contrast(p[foreground],p[background]);
    assert.ok(ratio>=4.5,`${p.paper}: ${foreground} on ${background} (${ratio.toFixed(2)}:1)`);
    ratios.push(ratio);
  }
  for(const background of ['accent','accent-hover']){
    const ratio=contrast(p['on-accent'],p[background]);assert.ok(ratio>=4.5);ratios.push(ratio);
  }
}
const ui=await read('site-ui.css');
assert.match(ui,/\.public-header:not\(\[data-menu-ready\]\) \.public-nav:target \{ display:flex/);
assert.match(ui,/\.public-header:not\(\[data-menu-ready\]\) \.public-menu \{ display:none/);
console.log(JSON.stringify({result:'PASS',staticPages:checks,languages:languages.length,palettePairs:ratios.length,minimumContrast:Number(Math.min(...ratios).toFixed(2)),scope:'App palette, static localized header/footer/skip and language navigation; browser responsiveness verified separately.'}));
