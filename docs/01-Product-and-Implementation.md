# Clarity Atlas — Codex implementation brief

**Status:** implementation-ready design specification, not an implemented application
**Product:** an offline-first bilingual aspirational-clarity worksheet for mobile and Python CLI
**Working title:** Clarity Atlas (German UI: Klarheitsatlas)
**Audience:** people who want to clarify and align their aspirations with their own concrete actions.


**Companion requirements:** Read `02-Folio-and-Visual-Design.md` and `03-Media-and-Interchange.md` alongside this brief. They define the aesthetic reference and image workflow. `04-Acceptance-and-Delivery.md` adds corresponding acceptance tests.

## 0. Instructions to Codex

Implement this specification as an original, visually refined application, not a generic task manager. Build the Python CLI and mobile app as independently usable interfaces with a shared portable document format. Read the entire brief before making changes. Inspect the repository and any existing AGENTS.md first; preserve established conventions if a repository exists. If empty, initialize the suggested structure. Do not silently change the four categories of fields or their fixed geometric relationships.

Deliver working source, automated tests, a short setup and use guide, sample EN/DE documents and screenshots or a screen recording of both mobile navigation directions. Run all feasible tests and report anything not verified on real devices. Do not claim app-store release, signing or native-device testing unless performed. Avoid paid services, API keys, network access, account requirements and telemetry. Do not implement AI-generated goals or actions: the person's own choices are central to the exercise.

## 1. Product and method

A single document represents one physical 9×9 worksheet, formed by nine contiguous 3×3 panels. There are exactly 81 cells, of which 17 are populated by a guided setup and 64 are populated manually by the person performing the exercise.

| Cell kind | Count | Content requirement |
|---|---:|---|
| Focal aspiration | 1 | A personally meaningful overarching desired way of being/living |
| Situational domain | 8 | A short, neutral label for an area or situation in life affected by the aspiration |
| Domain aspiration | 8 | A desired state in the respective domain, congruent with the focal aspiration |
| Congruent action | 64 | A concrete action within the user's control that enables the domain's desired state, expressed using SMART criteria |

The 64 slots are not free-form brainstorming, affirmations, outcomes, intentions, or tasks assigned to other people. They are the user's own enabling actions. They can remove obstacles, build capabilities, establish routines, change environments, obtain resources, initiate conversations and otherwise create enabling conditions. The user must determine which actions are genuinely congruent. Congruence is additional to SMART; a meticulously measurable action is not useful if unrelated to its desired state.

Do not force a quantified deadline onto the focal aspiration. A domain aspiration can be observable and can have a time horizon, but remains a description of a desired state, not an assigned action. SMART is technically required for completed **action** records. The guided onboarding asks for exactly the 17 setup entries; the action workshop is a distinct, manual process that can occur over time. Do not invent actions to make the grid look complete.

### Geometry and invariant

Use zero-based row/column coordinates with the same orientation in every interface. Eight domain positions are fixed:
NW=(0,0), N=(0,1), NE=(0,2), W=(1,0), E=(1,2), SW=(2,0), S=(2,1), SE=(2,2). Centre=(1,1).

- Inner/central panel: central cell is the focal aspiration; its eight surrounding cells are the situational domain labels.
- Each outer panel corresponds to the domain label in the identical relative position of the central panel. Its central cell is that domain's desired state, and its eight surrounding cells are action slots.
- The global cell coordinate for outer panel (pr,pc) and local cell (lr,lc) is (3*pr+lr, 3*pc+lc). The focal aspiration is global (4,4).
- Do not use any domain label twice as additional worksheet content. Domain labels may be reused in navigation metadata and card headers; those headers are not extra cells.
- Do not reorder or independently drag domains in one panel. If reordering is offered later, swap the entire domain record and preserve actions and identifiers atomically.
- All 81 cells must appear in both full-grid export and derived view; total counts must not include metadata, icons or card headings.

## 2. Information architecture and flow

### Screen A — Home / documents

- A calm title and a list of saved atlases (title, last edited date, 17-field setup status, number of complete actions out of 64).
- Primary button: **New atlas / Neuer Atlas**.
- Secondary: **Import atlas / Atlas importieren**.
- In the header or settings, show persistent **EN | DE** segmented toggle. A single tap changes the UI immediately. No restart. Do not translate the user's own text, including titles and entries. Selection is a global UI preference on that device, not a change to the atlas.
- Document menu: open, rename, duplicate, export, delete with confirmation.

### Screen B — Guided setup

Ask one question at a time, show progress and Back/Next. Save each draft immediately. The step label tells the user the *type of formulation needed*, along with a positive example and a contrasting non-example. User may skip a question and return to it later; it stays visibly incomplete. The 17-count reflects populated setup fields only, never placeholders. Default ordering is row-major excluding center for the eight positions; show a mini-map with the position highlighted.

Sequence:
1. One focal aspiration.
2. Eight situational domains, one per position. Ask for the domain name, not a goal or task. Display already entered domains to reduce overlap.
3. Eight domain-specific aspirations, one at a time; show focal aspiration and domain label above each prompt. Each aspiration stays attached to its domain position.
4. Review the 17 entries in a simple list and preview of the 3×3 overview. Allow edits. Open the atlas regardless of unfinished slots; make their incompleteness visible.

### Exact bilingual questionnaire copy

The examples are illustrative, not defaults. Do not auto-fill them.

| Stage | English | Deutsch |
|---|---|---|
| 1 — Aspirational formulation | **What do you deeply aspire to?** Describe the kind of life or way of being you want to move towards. State what you want to be true, not a task you plan to complete. | **Was ist dein tiefstes Anliegen?** Beschreibe, welche Art zu leben oder zu sein du anstrebst. Formuliere, was wahr sein soll, statt eine Aufgabe zu nennen, die du erledigen willst. |
| Example | “I live with intellectual independence and meaningful connection.” Not: “Read five books.” | „Ich lebe geistig selbstbestimmt und in tragfähiger Verbundenheit.“ Nicht: „Fünf Bücher lesen.“ |
| 2 — Domain-identifying formulation | **Where in your life would this aspiration matter?** Name a situation or area of life in a few words. Do not say what you should accomplish there yet. | **In welchem Lebensbereich würde dieses Anliegen eine Rolle spielen?** Benenne eine Situation oder einen Lebensbereich in wenigen Worten. Formuliere noch kein Ziel und keine Aufgabe. |
| Example | “Learning and research.” Not: “Become an expert” or “Read every day.” | „Lernen und Forschung.“ Nicht: „Experte werden“ oder „Täglich lesen.“ |
| 3 — Aspirational formulation for a domain | **What would a desirable state look like in this area?** Imagine your focal aspiration expressed in this domain. Describe a condition you want to be true—not yet the steps to get there. | **Wie sähe ein erstrebenswerter Zustand in diesem Bereich aus?** Stell dir vor, wie sich dein tiefstes Anliegen hier ausdrückt. Beschreibe den gewünschten Zustand, noch nicht die Schritte dorthin. |
| Example | “I understand unfamiliar ideas deeply and can evaluate them independently.” Not: “Spend an hour reading each day.” | „Ich verstehe neue Ideen in der Tiefe und kann sie eigenständig beurteilen.“ Nicht: „Jeden Tag eine Stunde lesen.“ |
| 4 — Congruent action, manually entered after setup | **What must you do to make this desired state possible?** Choose one action that you can personally take and that contributes directly to this state. Make it specific, measurable, achievable, relevant and time-bound. | **Was musst du selbst tun, damit dieser gewünschte Zustand möglich oder Wirklichkeit wird?** Wähle eine Handlung, die du selbst ausführen kannst und die unmittelbar zu diesem Zustand beiträgt. Formuliere sie spezifisch, messbar, erreichbar, relevant und terminiert. |
| Example | “For the next four weeks, spend 45 minutes each Wednesday studying one unfamiliar concept and write a five-sentence explanation.” Not: “Become more knowledgeable.” | „In den nächsten vier Wochen beschäftige ich mich jeden Mittwoch 45 Minuten mit einem unbekannten Konzept und verfasse dazu eine Erklärung aus fünf Sätzen.“ Nicht: „Wissender werden.“ |

### Screen C — Atlas overview

The mobile overview is strictly a 3×3 grid of equal-size square cards, not the full 9×9. Eight outer cards represent domain aspirational states; the middle card represents the focal aspiration. Outer fronts display the user-selected cover image or fallback icon, short domain label, abbreviated state preview and action completion status (e.g. 3/8); center front displays the focal aspiration's optional cover image or fallback focus icon and focal aspiration preview. On compact screens the text can be max two lines per label/state, with full original text accessible on tap. Avoid needing to horizontally scroll. All cards must be reachable and readable with assistive technology.

Illustrative positions (user is free to choose completely different domains):

| NW · Work | N · Learning | NE · Relationships |
| --- | --- | --- |
| W · Health | **C · Focal aspiration** | E · Community |
| SW · Home | S · Finances | SE · Creativity |

Do not force these defaults on the user. On opening a blank draft, offer the labels as optional suggestions only.

### Screen D — zoom-and-flip interaction

This is the defining product feature. Preserve spatial orientation, card identity and color through transition.

1. User taps one of the nine cards.
2. The selected card scales and translates from its actual position to the center of the available screen while neighboring cards softly recede.
3. Once centered (or during the final 40% of the zoom), rotate it about its vertical axis through 180°. Switch front to back at 90°, so no content is mirrored.
4. Back face contains the selected LOWER-LEVEL 3×3 grid. It occupies the width available above the bottom navigation. For outer panels, central cell shows the domain aspiration; eight surrounding cells contain action previews or an add icon. For the central panel, center holds the focal aspiration and surrounding cells show the eight domain labels.
5. The selected panel title and full central aspiration are always accessible via a readable header/sheet; never require reading a tiny square to discover the full text.
6. Tapping the center cell opens the full-text editor. Tapping an action slot opens its editor as a bottom sheet or accessible full-screen form. Tapping a domain label inside the central panel opens its corresponding domain's grid, with an explicit Edit domain label action in the header or sheet. Empty domain labels open the editor.
7. Back control, system back, or a supported swipe-down returns to the preceding navigation state. Returning directly to overview reverses the flip and zoom back into its original grid position. A domain opened from central panel returns to central panel first. Do not flip the whole screen.
8. Enforce one transition at a time; prevent repeated taps during an animation. Do not mount two interactive copies simultaneously. Manage focus on transition completion; if the phone rotates or app backgrounds, restore the settled state without losing edits.
9. Use reduced-motion setting: replace zoom and 3D flip with an immediate or 120ms opacity transition. Provide ordinary back controls; no gesture is mandatory.

Suggested timings: zoom 220–280ms, flip 200–260ms, total under 500ms (overlap permitted). Spring easing for translation/scale, no dramatic overshoot. Outer neighboring cards fade only enough to direct attention. Animation must be smooth on a mid-range Android phone. Use a single shared element representation; absolute measured origin and target geometry in viewport coordinates.

Screen D example:
| Action 1 | Action 2 | Action 3 |
|---|---|---|
| Action 4 | **Desired state** | Action 5 |
| Action 6 | Action 7 | Action 8 |

An empty slot shows a subtle plus icon and “Add action / Handlung hinzufügen” accessibility label; a draft shows an incomplete treatment; a SMART-confirmed action has a small check indicator, not a task-completion checkbox. Writing a formulation does not mean the action has already been executed.

### Screen E — manual congruent-action workshop

Show the focal aspiration, domain and desired state in a collapsible header; keep the desired state visible as the immediate reference. The user writes each of the 64 fields manually, in any order. Never generate or prepopulate their actions. A short action title is optional; the full action is the source of truth.

Provide a plain-language structured composer, not a wall of mandatory jargon. Fields should be guided in the following order; permit saving incomplete drafts.

| Criterion | EN prompt | DE prompt |
|---|---|---|
| Specific | What exactly will **you** do? Start with an action verb. | Was genau wirst **du selbst** tun? Beginne mit einem Handlungsverb. |
| Measurable | How will you know the action has been carried out? Specify a count, frequency, duration, output or observable completion criterion. | Woran erkennst du, dass du die Handlung ausgeführt hast? Nenne eine Anzahl, Häufigkeit, Dauer, ein Ergebnis oder ein überprüfbares Kriterium. |
| Achievable | Can you realistically do this with your available time, resources and abilities? What makes it feasible? | Kannst du das mit deiner Zeit, deinen Mitteln und Fähigkeiten realistisch umsetzen? Warum ist es machbar? |
| Relevant / congruent | How does this action help make the desired state possible? Explain the connection in your own words. | Wie trägt diese Handlung dazu bei, den gewünschten Zustand zu ermöglichen? Erkläre den Zusammenhang in eigenen Worten. |
| Time-bound | When will you do it, by when, or how often and for what period? | Wann, bis wann oder wie oft und über welchen Zeitraum wirst du die Handlung ausführen? |

Display a user-editable composed full sentence. The app can assemble a literal draft from the entered fragments through simple language-specific templates or offer an empty editor; it must not invent content. If the user edits the final sentence, invalidate confirmation until the user checks it again. Ask a single final confirmation: “Is this a SMART action within your own control that supports the desired state?” / “Ist dies eine SMART formulierte Handlung, die in deinem eigenen Einflussbereich liegt und den gewünschten Zustand unterstützt?”

Technical validation: require all five meaningful nonblank fields, a full statement and affirmative final confirmation to mark a formulation complete. Reject whitespace-only input. Do not falsely certify semantics from a regex or from field presence. Achievability, relevance and the validity of the measure require human judgment; the user confirms them. Quality helpers may explain a missing criterion; they should not censor aspirations or demand a generic numerical target when an observable completion criterion is appropriate. A user can always retain a draft.

Examples for the desired state “I understand unfamiliar ideas deeply and can evaluate them independently”:
- Enabling action: For the next four weeks, study one unfamiliar concept every Wednesday for 45 minutes and write a five-sentence explanation.
- Enabling action: By the last Friday of next month, prepare one page comparing two sources on a topic and list two reasons they differ.
- Incongruent: “I will increase my social media following by 20% within a month.” It may be SMART but does not support this particular desired state.
- Outcome, not action under control: “My colleagues will recognize my expertise by Friday.”

For editing an already confirmed focal aspiration, mark downstream domain aspirations and actions for **review**, preserving all entered text. Editing a domain label or domain aspiration marks that domain's existing state/actions for review as appropriate. Never delete or rewrite downstream material automatically. Action completion counts only confirmed actions not pending review; expose pending-review and draft counts separately. Reconfirm text without rewriting when still congruent. Metadata edits (title, icon, UI language) never invalidate content.

### Screen F — complete worksheet and export

On mobile, an optional “Full worksheet / Gesamtübersicht” displays the true 9×9 geometry. It may be a zoomable/pannable read-only overview, not the main editing interface. Provide a fit-to-screen toggle, pinch zoom and accessible list alternative. Never clip or omit information in printed/exported output.

Export:
- Versioned portable JSON (roundtrip CLI ↔ app, text and metadata only) and a self-contained .atlas ZIP bundle (roundtrip CLI ↔ app, including personal media).
- Print-friendly standalone UTF-8 HTML (and system print/share-to-PDF workflow; if direct PDF generation is implemented, test it).
- Plain-text/Markdown listing organized by domains as a secondary helpful output.
- A full 9×9 sheet on the print page, with clear 3×3 panel boundaries, emphasized center cells and empty cells left blank or lightly ruled. Text should wrap. When content cannot fit legibly, generate a compact numbered worksheet plus appended full-entry detail pages, keeping position identifiers explicit. Never silently truncate actual entries. Offer landscape A3 as ideal print size and workable A4 compact mode.
- Export defaults to current UI language for headings; original user text stays unchanged. No online share by default; invoke OS share only after explicit user action.

## 3. Visual design system

Design language: visually congruent with the user's Folio app, subject to the design-reference instructions in docs/02-Folio-and-Visual-Design.md. Pending an identified Folio reference, use a provisional quiet editorial style with restrained geometric lines, generous whitespace, subtle elevation and large type. The product is reflective, not a gamified productivity dashboard. No decorative badges, streaks, rewards, inspirational filler, confetti or generic hero imagery. Icons are navigational, meaningful, consistent outline weight. Use an original visual identity.

| Token | Light | Dark |
|---|---|---|
| canvas | #F7F5F0 | #151B1B |
| card | #FFFFFF | #212929 |
| primary text | #1C2C2B | #F0F2EF |
| secondary text | #526260 | #B9C9C4 |
| focus accent | #244C46 | #9AD2BF |
| divider | #D9E1DC | #354541 |
| action draft | #94641E | #E9C681 |
| confirmed | #32634C | #95D6AC |

These tokens are **provisional fallbacks, not confirmed Folio design tokens**; verify contrast (WCAG AA) on actual components. The central/focal card may have a deep evergreen surface and cream text in light mode, with brighter/muted appropriate dark mode equivalent. Outer cards use subtle tinted backgrounds, with icons in a darker accent. Distinct states use labels and symbols as well as color. Use a system sans or a bundled properly licensed typeface; consider editorial serif only for focal statement if legibility remains strong.

Icon vocabulary (Lucide-style outline icons, or equivalent licensed library). Images are preferred when the user chooses one; icons are optional fallbacks selected from a list. Every domain is user-defined and can choose its own image, icon or plain card:
- Focal aspiration: compass or target (compass preferred)
- Work / Beruf: briefcase-business
- Learning / Lernen: book-open
- Relationships / Beziehungen: heart-handshake
- Health / Gesundheit: heart-pulse
- Community / Gemeinschaft: users-round
- Home / Zuhause: house
- Finances / Finanzen: wallet
- Creativity / Kreativität: palette
- Nature / Natur: leaf
- Spirituality / Spiritualität: sun or sparkles
- Personal development / Persönliche Entwicklung: sprout
- Other / Sonstiges: shapes
If the icon library lacks an identifier, map to an available equivalent; avoid broken icons. Never infer identity/sensitive attributes from text. Icon choice does not determine meaning.

Mobile layout:
- Aim for 360–430 dp portrait widths, responsive beyond them. Grid width=min(available width, approximately 540dp); outer margins 16dp, gutter 8dp; squares 1:1, radius 14–18dp.
- Top bar includes atlas title, explicit back affordance when inside a panel and an unobtrusive EN | DE toggle reachable from header or a fixed header action. Include full grid/export controls in a menu; do not crowd the overview.
- 44×44dp minimum touch target; no labels whose only display is a microscopic caption. Dynamic Type / font scaling; use accessible list mode if grid text cannot fit. Text preview ellipses are allowed only on interactive cards, never as the only full-text view.
- Use matching symbols and accent colors in panel face, header, central state and domain label.
- Do not use visible slot numbering as decoration; keep internal position identifiers for geometry/exports. Show numbering only when useful for correspondence in print detail pages.
- Show a progress hint such as “24 of 64 actions formulated” / “24 von 64 Handlungen formuliert”, not a completion claim about execution.

## 4. Architecture

Recommended MVP technology choices (decisions, not requirements from the user):
- Python 3.11+ CLI, standard library where possible: argparse, dataclasses, json, pathlib, html, tempfile. Optional pytest as development dependency. No AI, server, or database needed for CLI.
- Expo React Native + TypeScript for Android and iOS, with a compatible animation library (e.g. Reanimated) and Expo-compatible file/share APIs. Use Expo Router or a typed navigation stack with stable back behavior. Choose package versions compatible with the project's installed SDK, do not hardcode unverified latest versions. Use a small icon library.
- Local device SQLite for multiple atlases and settings, storing JSON documents transactionally; a migration/version table. Alternative atomic local file persistence is acceptable if proven durable. No network backend. No auth, analytics, notification, account, cloud sync or API keys in MVP.
- Shared versioned JSON format and JSON Schema, tested by both clients. JSON and .atlas ZIP import/export are the only cross-device transfer mechanisms in MVP. Use a portable media manifest and local assets as specified in docs/03-Media-and-Interchange.md.
- Use ordinary domain-specific validation in addition to JSON Schema for positional/semantic invariants. No LLM required.

Suggested monorepo:
```text
clarity-atlas/
  README.md
  shared/
    atlas.schema.json
    fixtures/
      partial.en.json
      complete.en.json
      complete.de.json
      invalid/
    i18n/
      en.json
      de.json
  python/
    pyproject.toml
    clarity_atlas/
      __init__.py
      __main__.py
      cli.py
      model.py
      questionnaire.py
      storage.py
      render.py
      i18n.py
    tests/
  mobile/
    app/
    src/
      components/
        AtlasOverview.tsx
        ZoomFlipCard.tsx
        PanelGrid.tsx
        ActionComposer.tsx
        LanguageToggle.tsx
      model/
      storage/
      screens/
      i18n/
      theme/
    tests/
  docs/
    method.md
    design.md
    test-report.md
```

Source strings in common bilingual catalog where practical, with stable semantic keys and placeholders; each client builds from/loads the same catalog without depending on repository-relative paths at runtime. Test identical key sets, missing keys and Unicode. German and English each cover UI, dialogs, validation, prompts, accessibility labels, exports and help. Use locale-appropriate dates; store ISO dates and timestamps in JSON. Do not assume the language in which an atlas was authored.

## 5. Portable data contract

The document's source of truth is the aspiration and eight domain objects, each with eight position-keyed actions. Do not store a separate mutable 81-cell array to prevent divergence. Both clients derive the same 81-cell view. Use UUIDs for atlas/domain/action identity; domain IDs and action IDs stay stable during edits. Fixed position strings are stable keys.

Schema v1 root (illustrative TypeScript contract; implement rigorous JSON Schema plus cross-field checks):

```ts
type Position = "NW" | "N" | "NE" | "W" | "E" | "SW" | "S" | "SE";

type Action = {
  id: string;
  title: string;                  // optional display shortcut; may be ""
  statement: string;              // manually authored final formulation
  smart: {
    specific: string;
    measurable: string;
    achievable: string;
    relevant: string;             // explain congruence with domain aspiration
    timeBound: string;
  };
  confirmed: boolean;
  needsReview: boolean;
  updatedAt: string;              // ISO 8601 UTC
};

type Domain = {
  id: string;
  label: string;
  icon: string;
  aspiration: string;
  needsReview: boolean;
  actions: Record<Position, Action>;
};

type Atlas = {
  schemaVersion: 1;
  id: string;
  title: string;
  focalAspiration: string;
  domains: Record<Position, Domain>;
  createdAt: string;
  updatedAt: string;
  media?: MediaManifest;          // optional; see docs/03-Media-and-Interchange.md
};
```

All slots instantiated from beginning with empty string fields; no absent keys or placeholder data; exactly eight domains and eight actions per domain. New documents can use an empty title as draft or a localized fallback UI title. Ensure valid unique IDs, correct position keys, recognized schema version, reasonable size limit (e.g. 5 MiB import), strict field types and valid timestamps. Preserve German umlauts, ß, emoji, punctuation, and multiline statements. Reject malformed or oversize imports gracefully, do not silently drop fields. Unsupported future schema versions show clear EN/DE error. Imported documents with colliding IDs must prompt to import as copy (new IDs including nested ids) or replace after confirmation; cancel safe by default. Keep original backup on explicit replacement. Duplicate title is allowed.

Derived views:
- setupCount: 0–17 from nonblank trimmed focal, domain labels and aspirations. Review status tracked separately.
- completedActionCount: sum(complete(action) AND NOT action.needsReview AND NOT domain.needsReview) for all 64, where complete requires confirmed + nonblank statement + each SMART field.
- draftCount: nonblank content in any action field except confirmed valid actions or pending review.
- pendingReviewCount: existing populated actions with review flag or affected populated actions in a flagged domain.
- empty slots remain uncounted. Enforce mutually exclusive display categories.
- If the associated domain label or aspiration is blank, action editing is permitted as draft but final confirmation disabled until required context is supplied. Similarly a blank focal blocks confirmation. No accidental complete statuses from missing upstream context.

Derivation pseudocode:
```text
for panelRow, panelCol in 0..2:
  for localRow, localCol in 0..2:
    globalRow = panelRow * 3 + localRow
    globalCol = panelCol * 3 + localCol
    if panel is centre:
      value = focalAspiration if local is centre else domains[localPosition].label
    else:
      domain = domains[panelPosition]
      value = domain.aspiration if local is centre else domain.actions[localPosition].statement
    output cell (globalRow, globalCol, kind, value, stable ID or stable field path)
```

For focal/domain center locations, use stable derived field paths if no dedicated cell ID. Keep render logic pure and cross-client parity tested.

## 6. Python CLI

Installable invocation: `python -m clarity_atlas` (optional console script `clarity-atlas`).

Proposed commands:
```sh
python -m clarity_atlas new --lang en --output atlas.json
python -m clarity_atlas resume atlas.json --lang de
python -m clarity_atlas show atlas.json --lang en
python -m clarity_atlas actions atlas.json --domain NW --lang en
python -m clarity_atlas edit atlas.json --lang de
python -m clarity_atlas export atlas.json --format html --output atlas.html --lang de
python -m clarity_atlas export atlas.json --format markdown --output atlas.md --lang en
python -m clarity_atlas export atlas.json --format bundle --output atlas.atlas --lang en
python -m clarity_atlas import atlas.atlas --output imported-atlas.json
python -m clarity_atlas validate atlas.json
```

Language precedence: explicit `--lang en|de` over saved local preference over English default. Interactive main menu offers a language switch; update preference without changing atlas content. Persist draft after each answer using atomic temp file + fsync/replace (platform-appropriate). Ask before replacing an existing unrelated file. Never overwrite invalid input. Recover cleanly on Ctrl-C, EOF, and back/skip. Do not print example placeholder text as if it were the answer. No remote services. The terminal show command prints a compact 9×9 positional table with clear 3×3 boundaries and an accompanying full-text listing if terminal width cannot fit all statements. HTML export must escape user input and require no network resources.

Action mode: select domain, view desired state, select one of eight slots and answer the five SMART prompts; confirm final statement or save draft. Allow editing/removing individual actions with appropriate confirmation; do not reset unrelated content. A review command/menu should list invalidated entries and support reconfirmation.

## 7. Persistence, privacy and accessibility

- Local-only storage by default; no network calls, including fonts, analytics, photos or automatic sync.
- Let users delete documents and exports under their control; do not claim that deleting inside the app erases copies already shared or printed.
- No guarantee of encryption at rest beyond platform protections unless actual encryption is implemented and tested. Do not log personal content. Document device-backup behavior transparently; avoid automatic cloud backup of app content where platform configuration permits.
- Atomic persistence, durable resume, restore previous data on write failure; verify app startup on malformed saved record and offer non-destructive recovery.
- Escape user text in HTML and never execute imported data. Limit file sizes. Treat strings as literal text.
- Accessibility: logical row-major reading order, labels with full aspiration/action text and status, screen-reader focus into opened panel, backwards focus restored, large text, keyboard navigation where available, reduced motion, WCAG AA contrast, support for system back and standard gestures. Provide list editing alternative to grid in large text mode.
- Do not add categorization scores, algorithmic aspiration quality judgments, streaks, reminders, tracking or execution metrics in MVP. Goal is clarity and congruence, not productivity surveillance.

## 8. Required tests and acceptance criteria

1. Fresh setup creates 81 cells: one focal, eight labels, eight domain aspirations, 64 empty action slots.
2. Populate every slot with unique markers; validate global coordinates, outer mapping, 9×9 export geometry and central coordinate (4,4) in CLI and app. Fixture data must verify all eight positions, not just NW.
3. Guided setup asks exactly 17 content questions; can skip, backtrack, edit and resume with saved data. Manual action entry is separate.
4. Domain-identifying prompts are plainly distinct from aspirational state prompts, with examples/non-examples in EN and DE.
5. Each completed action has five nonblank SMART fields, statement, final user confirmation and current upstream context; incomplete actions remain drafts. An outcome attributed to others must be called out in guidance, not silently auto-certified.
6. Exactly 64 action slots; 64 complete actions produces 64/64, with no claim that they were performed.
7. Upstream edit preserves all downstream strings and flags affected items for review; unrelated domain unaffected; language change and icon change do not affect counts.
8. Identical fixtures import in both clients; roundtrip semantic equality, Unicode, timestamps, stable IDs, empty positions, multiline text. Newer schema and malformed/missing/extra positions rejected without modifying stored atlas.
9. Language toggles instantly anywhere without translating or losing user text, layout accommodates longer German strings, restart retains language preference.
10. Overview has 3×3 grid on 360dp and 430dp screens, tap actual card origin -> zoom -> flip -> correct nested grid -> back reverses. Test all nine cards, system back, rapid taps, reduced motion and keyboard/screen-reader alternative.
11. In center panel, all eight domain labels lead to their correct domain panel (with separate edit path). Outer center shows exactly the aspiration for that label. Editing a preview opens full text.
12. Airplane mode: create, fill, close, reopen, edit, export/import and switch languages. No data loss.
13. HTML export is escaped, contains full text with clear 3×3 group lines, print detail fallback instead of truncation. Print test A3/A4 for sparse and long entries.
14. Destructive delete, replace, reset and duplicate semantics tested. Invalid import and write failure preserve existing data.
15. Confirm main UI has no filler, notification prompts, account registration, AI or auto-generated content. Ensure completed counts reflect formulation, not execution.
16. Run Python tests, mobile typecheck/lint and unit/integration suite, test Android interaction and if available iOS. Document device/simulator versions and missing coverage.

## 9. Suggested implementation milestones

1. Shared contract, stable position map, bilingual string catalog, fixtures, cross-client validation.
2. Python CLI: guided setup, editing and SMART action mode; storage, grid table and HTML/Markdown output; tests.
3. Mobile model and persistence, onboarding, language toggle, home and import/export.
4. Build refined overview, panel grid, icon chooser and editors. Verify every mapping without animations first.
5. Implement shared-element zoom/flip with forward/back state and reduced motion. Test focus and responsive layouts.
6. Add complete worksheet view, print/export, media import/cropping and portable ZIP bundle, review workflow and accessibility refinements.
7. Run tests; fix issues; deliver setup guide, demo fixtures, screenshots and known limitations.

## 10. Scope boundaries and decisions to confirm later

The working name, technology stack, provisional color palette, local-only storage and review mechanism are proposed design decisions. Folio aesthetic congruence and user-selected imagery are explicit requirements; the specific Folio reference still needs to be supplied or resolved in the user's repository. They can be changed without affecting the method. The method itself has a strict 81-cell geometry, 17 prompted setup entries and 64 manually formulated congruent SMART actions. Do not introduce additional cells, generate suggestions as if authored by the user, assign automatic importance scores, or replace the grid with a list of to-dos.

The tool establishes a relationship between the way a person aspires to live and the actions they can personally take to help make that way of living possible. It does not claim that an action guarantees an outcome, and cannot determine the person's values or validate feasibility on their behalf.
