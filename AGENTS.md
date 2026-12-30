# Codex — project instructions

**Platform scope** Maintain Android and the Python CLI. The browser preview is a test surface. This supersedes older platform targets.

**Current instructions** Read docs/05-Harada.md last. The user corrected the method. Its v2 defaults, self-assessment and daily practice override conflicting v1 requirements below and in docs/01–04. Keep v1 compatibility.

The application is **Enter the Harada (64 Chambers)**. Show that title on the opening screen in both languages and **64 Chambers** beneath the app icon. Preserve the existing package IDs, CLI commands and portable file format.

## Read before implementation
1. README.md
2. docs/01-Product-and-Implementation.md
3. docs/02-Folio-and-Visual-Design.md
4. docs/03-Media-and-Interchange.md
5. docs/04-Acceptance-and-Delivery.md

These files collectively define requirements. The media/design companion documents supersede older provisional icon-only or JSON-only wording in the main specification. Do not treat example domains, example prompts or example pictures as default authored content.

## Non-negotiable invariants
- Exactly 81 fields: one focal aspiration, eight self-defined domain labels, eight domain-specific aspirational states, and 64 manually formulated congruent SMART actions. Preserve positional identity.
- Precisely 17 setup questions; the action workshop is separate. All 64 actions must remain under the user's control and aligned with the corresponding desired state; no AI authorship.
- EN/DE switching throughout both clients; never translate user-authored text silently.
- Mobile overview and panel are each 3×3, with spatial zoom/flip and accessible reduced-motion fallback.
- User-supplied photographs are optional on each cell and especially meaningful on the nine card fronts. No required domain categories or external image fetching.
- Aesthetic congruence with Folio: inspect authorized project/reference assets first. If unavailable, keep a clearly provisional replaceable theme and report the missing reference; do not fabricate visual verification or block the functional MVP.
- Implement Python CLI and mobile app using the same portable model. Local-only; no backend, telemetry, mandatory login or API key.
- Preserve user work across edits, imports, interrupted writes and review flows. Destructive operations require confirmation.

## Workflow
Inspect repository and existing instructions first. Write a short plan and milestones, then implement incrementally. Test positional mapping before animations. Validate storage and imports, including ZIP security. Use shared semantic rules and bilingual fixtures across both clients. Finish with documented run commands, tests, screenshots and known gaps. Do not invent device test results or claim app-store release.

## Map inventory
Keep maps independent. Users choose their own names. Never require categories, a predefined set of maps or domain assignments. Library pins, archive status and sort order are device preferences. Keep titles in the portable document.
