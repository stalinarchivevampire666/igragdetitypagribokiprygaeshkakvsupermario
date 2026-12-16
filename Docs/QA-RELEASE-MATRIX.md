# GRIBOBAS 0.9: independent QA gates

Run the tests against the extracted, checksum-verified release ZIP, not the checkout HTML and not a generated lookalike. Fail immediately if there is more than one playable HTML entry, build badge differs from the advertised release, or fresh offline load requests network resources.

| Gate | Minimal test and evidence |
| --- | --- |
| Package/preinstall | ZIP CRC and published SHA-256; actual extracted index opens offline. Confirm game badge, no HTTP requests or JavaScript errors. Diff asset's exact bytes and source commit. |
| Portrait + landscape | Real Playwright touch and keyboard start/hit/pause at 390×844, 360×800, 844×390; resize mid-run through narrow 320×640 and wide 430×932; assert refreshed world geometry without new game. |
| Background lifecycle | Pause on visibility loss, no input/frame callbacks or elapsed game time while hidden; show does not unpause; explicit resume does not also hit. Muted launch audio context/oscillator counts zero; explicit audio enable creates one; mute/pagehide suspend, no sound on automatic restore. |
| 600 game seconds | Seeded 60 Hz gameplay ticks, periodic renders, regular deliberate no-input misses, automatic decoy passes, repeated input probes, stable spawn counters and records. Independent script: node Tests/soak-browser.cjs EXTRACTED_INDEX EXPECTED_VERSION. |
| Save compatibility | Seed genuine supported old keys through existing storage namespace, load next release, reset only versioned records; preserve difficulty/mode, XP, currency, badges/hats, boosts and quest. Earn a new record and reload again. |
| Gameplay and economy | Reuse actual ZIP scripts for 36s pace, independent passive fall/manual hit, enemy tiers, decoy warning/no reward, quest, all five shop tools with expiry and classic exclusion. |
| Native capable host / manual | Real iPhone Safari/PWA and Local Vibe import: loading/upgrading existing save, hardware muted audio; real portrait-to-landscape safe-area layout; actual 10-minute wall-clock battery, thermals, responsiveness, memory plateau; interruption by system audio and lock/unlock. Offline under WKWebView and stale installation after upgrade. Do not substitute Chromium emulation for native signoff. |

The 60 Hz soak deliberately invokes actual game.update-equivalent advance() and renders every simulated second, preserving game logic while avoiding ten minutes of wall-clock time. It does not measure render FPS; use real frames on physical devices for that gate.
