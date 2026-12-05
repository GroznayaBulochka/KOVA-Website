# Live video hosting verification — 2026-12-05

This follow-up supersedes only the live video fallback finding in the December 4 audit. The Cloudflare rule **KOVA - security and fresh browser content** for `kovacompass.app` and `www.kovacompass.app` now sets the existing `Content-Security-Policy` with `frame-src https://www.youtube-nocookie.com` added. No other directive, response header, host condition, or analytics rule was changed. The rule is configured at the Cloudflare edge; the matching generated `_headers` policy is not a substitute for the live rule on GitHub Pages.

Verified against the public release `7114c44ad3ff2416882a` (website revision `b18e8dc`):

- The homepage and Ukrainian and Cantonese landing pages returned `200` and `EMBED_ALLOWED` under `scripts/verify-deployment.mjs`. `X-Frame-Options: DENY` was retained; it protects KOVA from being framed by other pages, not KOVA's own outgoing video frame.
- In the Polish homepage, **Zobacz aplikację** moved to `#video-demo`. The iframe count was zero before **Odtwórz film** and one afterwards. Video `kSQAEnmcP94` played within the public page from `www.youtube-nocookie.com`, without redirecting the visitor. The direct YouTube link remained available.
- The public release contained all 48 newly pinned feature-preview files. `/sitemap.xml` still returned `200` and the Polish homepage retained canonical and hreflang metadata.

After any hosting change, rerun the production verification against the exact release manifest and confirm that landing pages report `EMBED_ALLOWED`. If reverting only the player authorization, remove this single `frame-src` directive from the same existing Cloudflare header; verify `BLOCKED_FALLBACK` and the direct video link. Do not remove the whole policy or add a competing CSP header.
