# Enter the Harada (64 Chambers)

The launcher name is **64 Chambers**. The existing `clarity-atlas` CLI and app identifiers remain compatible with earlier installations.

Offline English/German Harada practice on Android and the Python command line. The [Harada revision](docs/05-Harada.md) records the method research and takes precedence over the earlier handoff. [Design](docs/design.md) · [Test report](docs/test-report.md) · [Card turn](screenshots/turn.mp4)

![Opening screen](screenshots/home.png) ![Overview](screenshots/overview-en.png)

## My maps

Tap the **page with a plus** to create a map and enter any name in the optional field. The **page with an inward arrow** imports a map. Both buttons show their labels on hover and keyboard focus. Tap the map name at the top to open the picker. It shows pinned and recent maps and a **My maps** shortcut, even with the goal and areas still blank. You can create several independent maps this way. An unnamed map uses the goal as its display name, or **Untitled** if both fields are empty. No category is required.

* Tap a row to open the map. Search the current tab by name or goal. Sort by last edit or alphabetically. Pinned maps stay at the top.
* Use **⋯** beside a map to rename, pin, duplicate, export, archive or delete it. Archiving removes a pin and keeps the map available under **Archive**. Choose **Restore** to return it to **Active**. Deletion asks for confirmation.
* Duplicating copies the worksheet, pictures, plan, schedules and diary into an independent map. Choose **New map** for a blank one. Map names travel with JSON and .atlas exports. Pins, archive state and sort order stay on the device.
* The maps pictured below are examples. The app starts with an empty library.

![Example inventory](screenshots/inventory.png) ![Map controls](screenshots/manage-map.png)

## Map covers

Open **Map cover** from the image icon above a map or from its **⋯** menu. Choose one of seven built-in illustrations and tap **Save**, or choose a photo. Every map gets an automatic illustration until you choose a cover. The cover appears in **My maps** and on the center card. An explicitly chosen cover travels with a .atlas bundle. The automatic cover is drawn from the built-in library using the map ID.

## Navigation

Use the header’s left and right arrows to revisit screens in the current map. The right arrow becomes available after going back. The bottom toolbar uses icons for the map, plan, diary, full sheet, and export. Each toolbar icon has an English and German accessibility label. Hold an icon to read its label on a touchscreen. During setup, use the arrows below the question to move one step at a time. **Continue where you left off** on a map’s overview takes you to its last chamber or diary date. The device saves that position per map.

## First session

1. Choose **New map**. Write one concrete long-term goal and eight supporting areas. Skip and resume freely. The nine answers populate 17 positions because each area also appears at its panel center.
2. Open **Plan**. Record a date, purpose, effects for yourself and others, target levels, interim dates, experience, possible obstacles and support. The self-reliance reflection is a private 33-item adaptation. Ratings have no total.
3. Choose an area. Its center edits the shared name and optional success note. Choose any surrounding square to write an action. Use the SMART questions and final confirmation for a reviewed formulation. You can also schedule a written draft. The ✓ in the chart refers only to the formulation.
4. Choose a start date for daily or weekly practice, with an optional last date, or choose one date for a single task. In **Diary**, plan the day, mark actions, reflect and choose tomorrow’s adjustment. Open the routine sheet for a seven-day view from the selected date. Each mark keeps a copy of that day's wording. Changing a schedule changes which unmarked days show the action.
5. The central overview card opens the eight areas around the goal. Back returns through the same panels. List mode and the reduced-motion option in the menu avoid the turn. Use **Review entries** after a goal or area change. Existing text survives.
6. For a photo, open the center editor. In a supporting area, the first image is the inner label, the cover is the outer card. Zoom and move the crop, describe it and save. Action photos live in their own editor. Use **Export including images** to move everything between clients.

## Python 3.11+

From this folder, use a Python 3.11 or newer interpreter. Omit the photos extra for text-only use.

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -e 'python[photos]' pytest
clarity-atlas new --output work.json --lang en
clarity-atlas resume work.json --lang de
clarity-atlas plan work.json
clarity-atlas self work.json
clarity-atlas actions work.json --domain NW
clarity-atlas schedule work.json
clarity-atlas diary work.json --date 2027-01-08
clarity-atlas show work.json
clarity-atlas edit work.json
clarity-atlas review work.json
clarity-atlas media attach work.json --cell focal --image photo.jpg --alt "My studio"
clarity-atlas media list work.json
clarity-atlas media remove work.json --cell focal
clarity-atlas export work.json --format bundle --output work.atlas
clarity-atlas import work.atlas --output restored.json
clarity-atlas export work.json --format html --paper A3 --images --output chart.html
clarity-atlas export work.json --format markdown --output notes.md
clarity-atlas validate work.json
```

`python -m clarity_atlas` works too. Enter keeps or skips, /back navigates questions, /clear asks before clearing, /quit exits, and /en or /de changes preference. Use literal `\n` for line breaks. The CLI language override wins over ~/.clarity-atlas-lang. In edit, entries 10–17 are optional notes for Harada. In schedule, enter area/action such as NW/N. Media paths are focal, domain/NW/label, domain/NW/aspiration and domain/NW/action/N. Substitute any of the eight compass positions. Optional `--crop x y width height` uses fractions of the oriented image. Pillow handles installed input codecs. Convert unsupported formats to JPEG or PNG first.

## Android

Use Node 20.19.5 or compatible, npm, JDK 17 and Android SDK 36. Dependencies and SDK 54 versions are pinned by mobile/package-lock.json. Installation and native compilation may need internet. The app itself works locally.

```sh
cd mobile
npm ci
npm run build
npm run check
npm test
npm run preview
```

Preview at http://127.0.0.1:4181 using IndexedDB. Rebuild after changing src or shared files. The app bundles the same React surface into a local WebView. React Native handles SQLite, system back, photo picker, camera, import, print and share. Development builds use Metro. For a standalone local Android test build with the generated debug signing key, run the following from mobile. Omit the architecture flag for other CPUs.

```sh
npm run build
npx expo prebuild -p android --no-install
cd android
NODE_ENV=production ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
adb install -r app/build/outputs/apk/release/app-release.apk
```

To update an installation, use the same signing key and Android package ID. The app preserves its existing local library when installed as an update.

## Interchange and privacy

* [English](shared/fixtures/harada.en.json) and [German](shared/fixtures/harada.de.json) sample atlases demonstrate the new v2 format. The v1 fixtures marked complete are structural test markers. New v1 worksheets remain available under the home menu or with `new --legacy`. They preserve 17 setup questions and independent desired states. Open either format directly. Language switching never translates entries.
* JSON carries text, diary, ratings, metadata and optional image references. It excludes image files. Use .atlas for the matching bytes. HTML print exports have a landscape grid and full details. Choose A3 or A4 and match the print dialog. Markdown is for reading. Treat personal exports as private and use a trusted viewer.
* CLI media live under `work.json.assets/<sha256>`. Move the directory together with the JSON. Backups have their own sidecars. CLI writes go through a sibling temporary file and atomic replacement. Mobile uses local SQLite transactions. Replacement keeps a copy. Invalid saved records can be exported for recovery. Neither client adds encryption. Android automatic backup is disabled. System caches and copies you share can outlive an app document. Unreferenced image bytes may remain in local storage. Deleting a CLI document leaves its sidecar. Remove that directory separately once you no longer need it.
* The portable ZIP subset uses stored or deflated regular files with known sizes, no descriptors, archive comments or encryption. Caps are 5 MiB JSON, 15 MiB per photo, 40 MP decoded, 100 MiB archive, 200 MiB expanded and 82 entries. Images are checked and staged in memory. Keep large libraries small enough for device memory.
* After editing bilingual copy in scripts/copy.txt or the contract in scripts/contract.py run `python scripts/contract.py`, then rebuild mobile. The generator extracts the v1 questionnaire from docs/01 and packages the same schema and catalogs for Python.
