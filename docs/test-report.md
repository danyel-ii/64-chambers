# Acceptance report

Tested locally on Apple silicon with Python 3.12.13, Node 20.19.5, Expo 54.0.38, React Native 0.81.5, React 19.1, JDK 17 and Chrome 159.0.8154.113. [Method changes and evidence](05-Harada.md) · [Folio decision record](design.md)

## Android 1.0.7 · Map and diary refinements

Chrome verified touch-and-hold help with no activation, ordinary tap, the illustrated library, map headers, diary history, direct switching between pinned and recent maps, and per-map chamber and diary resumption after restart. The Android package was installed and launched on a Galaxy S25 Ultra.

## Android 1.0.6 · Map buttons

Chrome verified the side-by-side icon buttons at 360 and 430 pixels, localized hover and keyboard-focus help, and access to both actions by their accessible names. The Android package was installed and launched on a Galaxy S25 Ultra.

## Android 1.0.5 · Map covers

Chrome verified seven distinct illustrations offline, a stable automatic cover, persistence of a saved cover after reload, bundle export, replacement by a custom photo and return to the automatic cover. The Android package was installed and launched on a Galaxy S25 Ultra. The cover workflow ran in Chrome.

## Android 1.0.4 · Navigation

Chrome exercised the icon toolbar, setup arrows, map and diary back and forward history, and switching to a new destination. The navigation labels work in English and German. Android installed and launched the updated APK on a Galaxy S25 Ultra. The full navigation test ran in Chrome.

## Android 1.0.3 · Branding

The home header uses the **64 Chambers** name and the map view uses the localized **Overview** label.

## Android 1.0.2 · Map inventory

Installed version code 3 over version code 2 on the Android 16 emulator in airplane mode. The [existing library](../screenshots/android-library-de.png) retained all three maps. Created a fourth with a name alone, returned through the header, pinned another map and force-stopped the app. Both changes [survived restart](../screenshots/android-inventory-resume.png).

The browser suite tested three independent maps, name and goal search, pinned-first alphabetical order, German text, rename, restart, archive, restore, export, deletion confirmation and duplicate diary isolation. The unit test covers repeated names, draft fallback, malformed preference recovery and preservation of document content. No physical phone or high-volume library stress test was performed.

## Android 1.0.1 · 64 Chambers

The full opening title is **Enter the Harada (64 Chambers)** in both languages. Chrome checked empty and saved libraries at 360 and 430 CSS pixels. The Android emulator retained three test documents after installing version code 2 over version code 1. The APK label is **64 Chambers**. The Pixel 5 launcher shows the [full label at 432 dp](../screenshots/android-launcher.png) and [shortens it at 393 dp](../screenshots/android-launcher-compact.png). Android controls the available space. See the [English library](../screenshots/android-library.png) and [German library](../screenshots/android-library-de.png).

The maintained clients are Android and the Python CLI. The browser remains a development preview. Earlier product briefs are historical where platform or naming instructions differ.

## Results

| Area | Evidence |
| --- | --- |
| Python | 23 tests passed. The duplicate ZIP case intentionally triggers a duplicate-name warning. Wheel built and installed in a separate environment without Pillow. German JSON validation passed there. |
| Mobile | TypeScript, ESLint, 8 unit tests and the local browser scripts passed. Dependency compatibility check passed. Expo generated the Android project and exported the Android Hermes bundle. |
| Geometry and lifecycle | All coordinates checked before animation. v1 retains 17 setup entries and 64 action positions. v2 mirrors the eight labels for nine unique setup answers. Draft, context, SMART and review counts, copy identity, rejection of future versions, calendar bounds and preserved diary marks checked. |
| Interaction | Browser surface at 360×800 EN and 430×932 DE, in offline mode after local load. All nine cards forward and back, eight routes through the center, reduced motion, rapid tap, Escape, list editing, switching languages and persistence, SMART invalidation, diary, routine table, self-check, delete and collision handling. No external page requests observed in that test. |
| Storage | Python atomic replacement failure, replacement backup, cancellation, copy and deletion tested. Browser malformed IndexedDB record, failed write and retry tested. No simulated SQLite disk exhaustion or interrupted native transaction. |
| Media and ZIP | All 81 paths, shared hashes, orientation, metadata stripping on a synthetic EXIF image, invalid crop, incorrect size, MIME, hash, missing, unreferenced and corrupt files, symlinks, duplicate and unsafe names tested across the suites. Browser used a test screenshot as the crop source. For each language, browser → Python → browser preserved a cropped JPEG, SMART edit, multilingual diary, manifest and IDs. Compared JSON values and image bytes after the second browser export. |
| Print | Eight CSS print-media checks across both renderers, A3/A4 and sparse/long input. Checked 81 cells, page-one dimensions, escaped content and retained long text. No physical print or system PDF output checked. |
| Android | Local ARM64 APK built using Gradle 8.14.3 and the generated debug key. APK v2 signature verified. Android 16 API 36 Google APIs emulator, Pixel 5 profile, WebView 133.0.6943.137, airplane mode. Created and edited a draft, imported JSON and a Python bundle, switched language, opened the center and outer panels and SMART editor, used system Back, edited a diary entry, force-stopped and reopened with the edit intact. Tested Android photo picker through crop preview, cancellation and camera permission denial. Opened and dismissed the OS share sheet. No transmission. |

The initial SwiftShader emulator renderer showed duplicated strips of content, including system UI artifacts. A cold start with host GPU rendering produced clean overview, [center](../screenshots/android-center.png) and [outer panel](../screenshots/android-outer.png) views. Use host graphics for this emulator. No physical-device performance claim. The [forward and reverse recording](../screenshots/turn.mp4) comes from Chrome. The [CSS comparison](../screenshots/folio-comparison.png) uses sample content on the left.

## Remaining checks and limits

* No real phones, successful camera capture, physical HEIC library, exhaustive native rotation/background stress, large archive load tests, TalkBack, hardware keyboard matrix, large-type audit or full WCAG verification. Native picker prompts use system language. Some argparse-generated help and parsing errors use the interpreter locale.
* Archives and selected images are bounded but staged in memory. Base64, image decoding and the WebView bridge can make peak memory significant. An oversized image is rejected with a request for a smaller file. There is no separate downscale wizard. Unreferenced image bytes may remain in private storage. No application encryption or automatic cloud sync. Device backups and exported copies are independent.
* The 33 self-reflection items are original prompts inspired by practitioner guidance. They are not a validated assessment or an official translation. Coaching is represented by a support prompt. There is no coach account or certification workflow. The diary is an explicit user record. SMART confirmation is independent of doing the action.
* npm audit --omit=dev reported 6 moderate and 3 high findings in the Expo dependency tree, including transitive build tools. npm proposed a breaking Expo downgrade for part of the tree. No forced downgrade applied. No finding was verified as exploitable in this app. Resolve and retest dependencies before distribution. The APK is a local test build. No production signing or store submission.
* The mobile worksheet uses system pinch zoom where available, a fit/enlarge control and an accessible full list. Full text and print details are separate from the compact grid. The CLI uses compact coordinate references plus the full listing.

## Reproduce

Follow the installation steps in [README](../README.md). Run from the project root with the Python environment activated. The browser scripts require Google Chrome. The visual script also requires ffmpeg. In a separate terminal run `cd mobile && npm run preview`. The roundtrip scripts use temporary test files in /tmp. Optionally point FOLIO_CSS at the authorized desktop stylesheet for the comparison.

```sh
pytest -q python
python -m pip install build
python -m build --wheel python
cd mobile
npm run build
npm run check
npm test
node tests/smoke.mjs
node tests/inventory.mjs
node tests/navigation.mjs
node tests/refinements.mjs
node tests/covers.mjs
node tests/workflow.mjs
node tests/recovery.mjs
node tests/browser.mjs
../.venv/bin/python ../scripts/transfer.py
node tests/roundtrip.mjs
node tests/visual.mjs
npx expo export --platform android --output-dir native-dist
```

See the README for native assembly. All screenshots and the recording use example data.
