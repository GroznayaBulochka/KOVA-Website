// Server-rendered, crawlable localization and the privacy boundary for the
// optional video player. Runs in CI without a browser or external requests.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {languages,file} from '../scripts/seo.mjs';
import {sha256} from '../scripts/asset-versioning.mjs';
const root=new URL('../',import.meta.url),
  read=name=>readFile(new URL(name,root),'utf8');
const manifest=JSON.parse(await read('dist/build-manifest.json'));
const pins=new Map(manifest.files.map(p=>[p.path,p.sha256]));
const watch='https://www.youtube.com/watch?v=kSQAEnmcP94',thumb='assets/video/kova-demo.jpg';
for(const name of ['site-video.js',thumb]){
  const bytes=await readFile(new URL('dist/'+name,root));
  assert.equal(sha256(bytes),pins.get(name),`Public manifest pins ${name}`);
}
const headers=await read('dist/_headers');
assert.match(headers,/frame-src https:\/\/www\.youtube-nocookie\.com;/,'Allow only the selected privacy-enhanced embed origin');
assert.match(headers,/script-src 'self';/);
assert.match(headers,/connect-src 'self';/);
assert.match(headers,/img-src 'self' data:;/);
assert.match(headers,/frame-ancestors 'none';/,'Embedding our own website remains prohibited');
assert.doesNotMatch(headers,/google-analytics|googletagmanager|frame-src[^;]*\*/);
for(const lang of languages){
  const html=await read('dist/'+file('index',lang));
  const video=html.match(/<section\b[^>]*\bid="video-demo"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(video?.includes('data-video-preview'),lang+': player has its own video-demo section next to the retained interactive presentation');
  assert.ok(video.includes('data-video-mode="fallback"'),lang+': starts in honest fail-closed fallback mode');
  assert.match(video,/<button\b(?=[^>]*\bdata-youtube-play(?=[\s>]))(?=[^>]*\bhidden(?=[\s>]))[^>]*>/,lang+': inline play appears only after CSP capability is confirmed');
  assert.match(video,/<p\b(?=[^>]*\bdata-video-unavailable(?=[\s>]))(?![^>]*\bhidden(?=[\s>]))[^>]*>/,lang+': manual-watch fallback notice visible before JS');
  assert.match(video,/<p\b(?=[^>]*\bid="video-privacy")(?=[^>]*\bhidden(?=[\s>]))[^>]*>/,lang+': conditional inline-player privacy notice hidden until embedding is supported');
  assert.ok(html.includes('href="#video-demo"'),lang+': introductory CTA jumps to the film section');
  const fallback=[...video.matchAll(/<a\b[^>]*>/g)].find(([tag])=>tag.includes('data-video-watch'))?.[0];
  assert.ok(fallback?.includes(`href="${watch}"`),lang+': direct watch fallback works before JS');
  const posterViewport=video.match(/<div\b[^>]*\bdata-video-viewport(?=[\s>])[^>]*>[\s\S]*?<\/div>/)?.[0];
  assert.ok(posterViewport?.includes(fallback),lang+': the manual watch link is centered on the poster before JS');
  assert.ok(video.indexOf('data-video-unavailable')<video.indexOf('data-video-viewport'),lang+': the fallback explanation precedes the poster');
  assert.ok(video.includes(`${thumb}?v=${manifest.version}`),lang+': poster loads locally with the build version');
  for(const key of ['videoPlay','videoPrivacy','videoWatch','videoStop','videoFrameTitle','videoUnavailable']){
    assert.match(video,new RegExp(`data-i18n="${key}"[^>]*>[^<]+<`),lang+': visible localized '+key);
  }
  assert.doesNotMatch(html,/<iframe\b|(?:src|srcset)="https?:\/\/[^"\s]+(?:youtube|youtu\.be|ytimg)|rel="(?:preconnect|dns-prefetch|prefetch|prerender)"[^>]*(?:youtube|youtu\.be|ytimg)/i,lang+': no preload, iframe or external thumbnail before activation');
  assert.ok(html.includes('data-phone-preview')&&html.includes('data-video-dialog'),lang+': interactive phone and native gallery remain available');
  const scripts=JSON.parse(html.match(/<script type="application\/json" id="kova-runtime-scripts">([^<]+)<\/script>/)[1]);
  assert.ok(scripts.some(name=>name.startsWith('site-video.js')),lang+': shipped video runtime');
  assert.ok(scripts.some(name=>name.startsWith('phone-preview.js')),lang+': interactive phone simulator remains active');
}
console.log(JSON.stringify({result:'PASS',languages:languages.length,iframeBeforeActivation:false,poster:'local',fallback:'YouTube watch link and visible notice by default',conditionalFrameSource:'https://www.youtube-nocookie.com'}));
