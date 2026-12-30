# Folio and paper

The installed Folio 1.0.1 (14) has bundle ID `local.folio.memory`, matching the nearby iMemory project. I inspected its Info.plist, main.swift, Resources/style.css and journal.css and the public wiki stylesheet. No personal journal or database was used. [Comparison](../screenshots/folio-comparison.png) shows a local CSS specimen beside the running 64 Chambers browser view. The specimen uses demonstration text. It is not a screenshot of a populated Folio window.

| Observed | Mobile adaptation |
| --- | --- |
| #f8f6ef paper, #171714 ink, #d6381e accent, #65635e secondary and #d3d0c7 rules | Same paper and rules. Darker #b22e18 for red text. Active underline, small red end mark and a folded bookmark at the center. |
| Tight bold Helvetica Neue masthead, thin navigation rules, square controls, compact outline icons. Charter and Georgia for long reading in the public wiki. | System sans headings and serif goal and writing fields. Each response rests on a 30px ruled baseline. Native fallback fonts vary. |
| Flat panes and quiet desk shadows. Journal art is isolated from text. Portrait transition uses perspective and a short Y-axis turn with a reduced-motion guard. | Soft 5px card corners, subtle stacked paper shadows, square cropped pictures with ink captions. Only the selected card turns. The 450ms sequence uses viewport measurements and two inert faces, with no animated path in list or reduced motion mode. |
| The inspected desktop root specifies light paper. | The dark paper, accent tints, cover drawing, mobile footer, editing screens and motion timings are original extensions. |

Tokens and component rules live in mobile/src/paper.css. Motion reads its duration and easing from that file. The native safe area also uses the canvas colors in mobile/App.tsx. The illustration is local SVG. No Folio source files, portraits or fonts are embedded in the app.
