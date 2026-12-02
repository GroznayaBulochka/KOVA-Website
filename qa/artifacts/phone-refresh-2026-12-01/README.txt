KOVA website phone demo capture refresh — 2026-12-01

New imagery comprises seven genuine, historical Android QA frames:
- 2026-11-21 (QA700): overview, accounts, transactions, expense limit and Add expense.
- 2026-11-15 (QA585): income goal and its matching detail sheet.

All examples came from an isolated synthetic owner on API25 / 4 KiB, not real customer data. Test-only Pro entitlement was active; no Play purchase occurred. These are not screenshots of the exact December shipping version. See provenance.json for original source paths, artifact identities, source proof hashes, image hashes and dimensions. Preserved raw files in raw/ are byte-identical to the source files. The generator strips only 78 opaque black pixels from each side of the 1020x1920 letterboxed native capture. The retained 864x1920 pixels are exactly the original UI pixels, verified after RGBA decoding, and the 9:20 ratio is unchanged. 360/720 WebP previews are aspect-preserving derived versions.

Routes use 1080x2400 Android coordinates from the matching UI XML or the observed screen captures. Home and Transactions open Add expense; back returns without recording data. The old Home 'All transactions' filter has no invented navigation link. The expense-limit demo opens the income example; its card opens matching historical details. System and app Back affordances on the new frames return through navigation history. Edits, purchases, actual saves, payments and financial calculations are not simulated. The earlier savings creation interface is unavailable because current source restricts creation to expense limits and income goals. Old imagery and evidence remain preserved on disk.

Historical demo imagery includes independent examples and differing dates. Each captured screen's date is indicated in the gallery, and its accompanying copy explains that only selected navigation is interactive. For regenerated source images run register-beta-captures.mjs with the sibling KOVA-App evidence and sharp available; standard QA does not require Sharp or the sibling app. The public builder ships only selected image assets and derivatives, never raw QA evidence.

Static checks performed: qa/presentation-check.mjs PASS; qa/phone-preview-check.mjs PASS (14 views including demo More menu, seven refreshed captures, 14 derivatives, all 27 locale dictionaries, bounded and non-overlapping hotspot rectangles, no obsolete savings reachability, build manifest and image hashes verified). No new emulator session, live runtime capture, Play approval or physical phone test performed for this refresh.
