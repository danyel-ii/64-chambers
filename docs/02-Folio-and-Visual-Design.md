# Folio-congruent visual design

## Reference and scope

The user wants the **outer aesthetic** to be congruent with the aesthetic of the Folio app. The exact Folio project or product has not yet been identified. Do not assume a particular app named Folio or claim to have reproduced its visual language. Before finalizing design tokens:
1. Inspect authorized Folio project files, supplied screenshots, or an exact product reference in reference/.
2. Record the observed typography, surface colors, border/shadow treatment, corner radii, visual hierarchy, image treatment, navigation conventions, animation behavior, and light/dark theme.
3. If this is the user's own design or they have permission, reuse authorized design tokens and components where appropriate. Otherwise, draw on broad aesthetic characteristics and create a distinct interface, not an exact replica. Reuse no protected external assets without authorization.
4. Keep a centralized theme module that can be tuned after the reference is supplied. Until then, the palette in the primary specification is a provisional fallback, not an inferred Folio design.
5. Produce comparison screenshots showing the visual decisions against the authorized reference, or explicitly report the missing reference.

## Image-led, semantically open cards

The user defines all eight domains from scratch. No stock taxonomy or required icon category. The nine faces of the mobile overview should be treated as personal, contemplative visual cards, not uniform task buttons.

Each of the nine overview cards offers:
- Select image from local phone gallery/files or capture using camera. Request permissions only when needed.
- Crop and reposition in a square preview; preview actual text overlay.
- Replace/remove; on cancel, keep prior selection. Use an optional user-selected fallback icon or a plain themed background.
- Optional image description for accessibility; card always has the complete semantic text label. Images are never the sole carrier of meaning.
- Per-domain color selected from the theme or by the user. Theme and contrast must not break when personal images have diverse colors.

For the focal panel, the cover image belongs to the focal aspiration. For an outer panel, the cover image belongs to its domain-specific aspiration, but appears on the corresponding outer card. Preserve the domain label on the card and keep the preview legible via a subtle bottom gradient or solid translucent caption treatment. No default external photo fetching or AI image selection. Optional icon suggestions may use local bilingual keywords; manual selection is always available. Images on other cells are optional, but the 64 action cells remain text-first. The domain image may appear as a subtle accent in the expanded panel header, never as a noisy backdrop behind dense text.

## Navigation sketches (not final Folio aesthetic)

Overview, mobile portrait:
```text
 [ Atlas title                       EN | DE ]
 ┌──────────┬──────────┬──────────┐
 │ Domain   │ Domain   │ Domain   │
 │ picture  │ picture  │ picture  │
 ├──────────┼──────────┼──────────┤
 │ Domain   │  FOCAL   │ Domain   │
 │ picture  │  picture │ picture  │
 ├──────────┼──────────┼──────────┤
 │ Domain   │ Domain   │ Domain   │
 │ picture  │ picture  │ picture  │
 └──────────┴──────────┴──────────┘
  Actions formulated: 24 / 64
```

Nested outer panel, mobile portrait:
```text
 [←  User-defined domain          EN | DE ]
 [        Full desired state, accessible     ]
 ┌──────────┬──────────┬──────────┐
 │ Action   │ Action   │    +     │
 ├──────────┼──────────┼──────────┤
 │ Action   │ Desired  │    +     │
 │          │ state    │          │
 ├──────────┼──────────┼──────────┤
 │    +     │    +     │ Action   │
 └──────────┴──────────┴──────────┘
```

Keep full statement separately readable. Selecting an action opens the manual SMART composer. The central panel instead contains focal aspiration and eight domain labels. Both remain exactly 3×3.

## Motion, imagery and performance

Apply the zoom-and-flip behavior in the main specification to the actual selected card, including its uploaded image. Decode optimized thumbnails before animation, not full-resolution photos. At the 90-degree midpoint swap front/back without mirroring or showing another interface through the card. On reverse navigation animate back into the original position, preserving image crop, focus and identity. Support no-motion alternatives, interrupted transitions, slow storage, large text, screen readers and light/dark theme.

Implement color, typography, radius, spacing, surface, overlay, shadow, easing and motion-duration tokens centrally. No Folio-specific graphics or exact proprietary screen copy unless authorized. The nested geometry remains Clarity Atlas's original distinguishing interaction.
