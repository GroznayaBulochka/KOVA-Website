// The external player is created only after the visitor explicitly asks to play.
(() => {
  'use strict';
  const preview = document.querySelector('[data-video-preview]');
  if (!preview) return;
  const viewport = preview.querySelector('[data-video-viewport]');
  const poster = preview.querySelector('[data-video-poster]');
  const play = preview.querySelector('[data-youtube-play]');
  const stop = preview.querySelector('[data-youtube-stop]');
  const title = preview.querySelector('[data-video-frame-title]');
  const notice = preview.querySelector('[data-video-unavailable]');
  const privacy = preview.querySelector('#video-privacy');
  const watch = preview.querySelector('[data-video-watch]');
  const actions = preview.querySelector('.video-actions');
  if (!viewport || !poster || !play || !stop || !title || !notice || !privacy || !watch || !actions) return;

  const embedOrigin = 'https://www.youtube-nocookie.com';
  const embedUrl = embedOrigin + '/embed/kSQAEnmcP94?autoplay=1&playsinline=1';
  // HEAD checks the policy actually sent by the host rather than relying on
  // a generated _headers file which some static hosts do not enforce. Only
  // an explicit, effective allowance of our single iframe origin is enough.
  // Multiple enforced policies intersect; a meta policy can restrict them.
  function permitsEmbed(header) {
    const meta = [...document.querySelectorAll('meta[http-equiv]')]
      .filter(node => node.httpEquiv.toLowerCase() === 'content-security-policy')
      .map(node => node.content);
    const policies = [header, ...meta].flatMap(value => (value || '').split(','))
      .map(value => value.trim()).filter(Boolean);
    let explicit = false;
    for (const policy of policies) {
      const directives = new Map();
      for (const part of policy.split(';')) {
        const [name, ...sources] = part.trim().split(/\s+/);
        if (name && !directives.has(name.toLowerCase())) directives.set(name.toLowerCase(), sources);
      }
      const sources = directives.get('frame-src') ?? directives.get('child-src') ?? directives.get('default-src');
      if (!sources) continue; // This particular policy imposes no frame limit.
      const exact = sources.some(value => value.toLowerCase().replace(/\/$/, '') === embedOrigin);
      if (!exact || sources.includes("'none'")) return false;
      explicit = true;
    }
    return explicit;
  }

  let player = null;
  const fallback = (userAttempt = false) => {
    player?.remove();
    player = null;
    preview.dataset.videoMode = 'fallback';
    poster.hidden = false;
    play.hidden = true;
    stop.hidden = true;
    privacy.hidden = true;
    notice.hidden = false;
    viewport.append(watch);
    watch.setAttribute('aria-describedby', 'video-unavailable');
    if (userAttempt) watch.focus({preventScroll:true});
  };
  const enable = () => {
    preview.dataset.videoMode = 'embed';
    privacy.hidden = false;
    notice.hidden = true;
    actions.append(watch);
    watch.removeAttribute('aria-describedby');
    play.hidden = false;
  };
  const updateTitle = () => {
    if (player) player.title = title.textContent.trim();
  };
  play.addEventListener('click', () => {
    if (player || preview.dataset.videoMode !== 'embed') return;
    player = document.createElement('iframe');
    player.title = title.textContent.trim();
    player.src = embedUrl;
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    player.width = '1280';
    player.height = '720';
    play.hidden = true;
    poster.hidden = true;
    viewport.append(player);
    stop.hidden = false;
    player.focus({preventScroll:true});
  });
  stop.addEventListener('click', () => {
    if (!player) return;
    player.remove();
    player = null;
    poster.hidden = false;
    play.hidden = false;
    stop.hidden = true;
    play.focus({preventScroll:true});
  });
  window.addEventListener('kova:video-language', updateTitle);
  document.addEventListener('securitypolicyviolation', event => {
    if (!player || event.disposition !== 'enforce') return;
    if (!['frame-src', 'child-src', 'default-src'].includes(event.effectiveDirective)) return;
    // A changed/mismatched response policy must never leave a blank frame.
    if (event.blockedURI.startsWith(embedOrigin) || event.blockedURI === '') fallback(true);
  });

  // No connection to Google: this checks only the current site's policy.
  // A failed/unsupported probe leaves the normal YouTube link usable.
  (async () => {
    try {
      const url = new URL(location.href);
      url.hash = '';
      const response = await fetch(url.href, {method:'HEAD', credentials:'same-origin', cache:'no-store', redirect:'error', signal:AbortSignal.timeout(4000)});
      if (response.ok && permitsEmbed(response.headers.get('Content-Security-Policy'))) enable();
      else fallback();
    } catch { fallback(); }
  })();
})();
