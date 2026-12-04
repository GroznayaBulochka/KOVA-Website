# Updating the public device gallery

The public preview is from a **fictional English/USD ledger**, never a real
account, checkout or notification history. The phone and landscape tablet run
the Android UI; the Wear OS preview renders the same balance and category
shares from the phone's projection. The preview does not qualify pairing or a
subscription for release.

1. Capture the ordinary app screens in the isolated QA package for phone and
   tablet in both themes. Save the original PNGs under
   `<gallery>/<phone|tablet>/<dark|light>/<id>.png`, with the Android hierarchy
   and fixture/projection/run receipts under `<gallery>/evidence/`. Capture
   Wear Home, the dashboard and category detail, transaction forms and pickers,
   goals, shopping, tasks and the three work states on a round emulator in both
   modes. Keep both sets of test results and the **actual projections used**.
   Do not repair mismatches by editing a picture or replacing a receipt after
   the capture. A legitimately empty list stays empty in the watch preview.
2. From the site root run `python qa/package-device-gallery.py <gallery>`
   to check the native dataset and create the reusable original-size ZIP.
   Then run `python qa/import-device-gallery.py <gallery>`. The importer
   checks all three devices before generating web assets; click targets come
   from the phone's accessibility hierarchy for each theme.
3. Regenerate the share card with `node qa/render-social-preview.mjs`, build
   with `npm run build`, then run `npm test`. Start `npm run preview` to check
   the built site. Run `node qa/device-showcase-browser.mjs http://127.0.0.1:4174`
   to test the three-device hero, system and manual theme changes, full-size
   images and no-JavaScript links.

The website shows the opposite device palette (light page → dark app).
Only approved images and resized thumbnails ship. Capture logs, emulator
state, hierarchy XMLs and the full reusable gallery are not deployed.
