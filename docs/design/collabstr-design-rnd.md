# Marketplace landing page: component anatomy and motion rules

> Provenance: the original R&D note was referenced by the landing-page brief but was not
> available in the repository or as an attachment when work started (2026-12-15). This
> file records the rules the brief itself specifies so that components and reviews have one
> place to point at. Replace it with the original note if it turns up. Aurevia uses its own
> tokens (indigo/violet accent, pastel tints, dark surface); no third-party colours, logos,
> mascots, images or copy are used anywhere.

## Layout

- Content container 1200 px (`max-w-300`), page gutters 16 px on phones, 32 px from `lg`.
- Full-bleed dark sections sit inside the container with 32 px radius on desktop and no
  radius on phones (the block bleeds to the edges).
- Vertical rhythm: 96 px between sections on desktop, 64 px on phones.
- Everything stacks in the same order on phones; horizontal rows become scroll-snap carousels.

## Component anatomy

| Component         | Shape                                                                                                                                                                                                                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header            | 64 px (72 px from `lg`). Transparent over the hero, `bg-card/80 backdrop-blur` after 8 px of scroll. Login = outline pill, Start free = dark pill.                                                                                                                                      |
| Hero              | Dark surface, eyebrow pill, display H1 with the key phrase in the brand gradient, one-line subtitle at 80 % white, 72 px white search pill (platform select · input · accent "Search" pill), chips row, four 4:5 media cards. Soft drifting gradient blobs and a faint dot grid behind. |
| Media card        | 4:5 image, glass pill (followers) top-left, name + ★ rating, starting ₹ price, city. Hover lifts 4 px.                                                                                                                                                                                  |
| Marquee           | One row of chips, duplicated once, sliding by one copy; pauses on hover; static under reduced motion.                                                                                                                                                                                   |
| Counters          | Four numbers that count up on first view (rAF, 1.2 s, expo ease), with a reserved width so digits do not reflow.                                                                                                                                                                        |
| Step bar          | Dark pill holding five steps; the active step is a white pill with the accent number. Arrow keys move, `aria-selected` on the active tab, auto-advance every 6 s paused on hover/focus. Each step swaps a pastel panel: text on the left, a live product mock on the right.             |
| Pastel panel      | Lavender / mint / peach / sky / rose in turn, 32 px radius, `panel-in` (fade + 12 px rise + scale from 0.98).                                                                                                                                                                           |
| Split blocks      | Two tint blocks, 32 px radius: H2, three icon bullet rows, outline pill CTA, a mini mock that tilts 2° and lifts on hover.                                                                                                                                                              |
| Stat tiles        | Neutral tiles, 32 px radius, 56 px numbers; one holds two round photo thumbs, one a stack of four tilted review cards (−8° … +6°).                                                                                                                                                      |
| Industry card     | Pastel card, CSS-shape icon, one-line value, "See creators" link. Hover lift + icon wiggle.                                                                                                                                                                                             |
| Dark panel        | `surface-dark`, 32 px radius: a white inner card with a mini timeline whose ticks draw in (`ring-draw` stroke animation) and a "3 weeks → 3 days" headline.                                                                                                                             |
| Testimonial card  | Avatar, name, business, city, two-line quote, stars. Grid on desktop, scroll-snap carousel on phones.                                                                                                                                                                                   |
| Pricing mini-card | Plan name, ₹ range, three bullets; "Most popular" tab on the recommended plan.                                                                                                                                                                                                          |
| FAQ               | Accordion, one open at a time, chevron rotates.                                                                                                                                                                                                                                         |
| CTA band          | Dark, 32 px radius: H2 with the key phrase in gradient italic, subtitle, accent pill + outline pill.                                                                                                                                                                                    |
| Footer            | Four link columns and a bottom bar with © and legal links.                                                                                                                                                                                                                              |

## Motion rules

- Library: `motion` through `LazyMotion` + `m.*` only. Presets live in `lib/motion.ts`:
  `fadeUp` (opacity 0→1, y 16→0, 400 ms expo), `scaleInUp` (adds scale 0.96→1),
  `stagger(0.07)`, `panelIn`, `hoverLift` (y −4, shadow), `hoverScale` (1.02).
- Reveal on scroll once (`whileInView`, `viewport={{ once: true, margin: "-10%" }}`).
- Hero entry: title `scaleInUp` → subtitle `fadeUp` +120 ms → search +200 ms → chips stagger
  60 ms → cards stagger 80 ms.
- CSS keyframes for continuous effects: `blob-drift` (40–60 s), `marquee`, `shimmer`,
  `ring-draw`. Count-up through `requestAnimationFrame`.
- Easing `--ease-expo: cubic-bezier(0.16, 1, 0.3, 1)`; durations 150 / 250 / 400 ms.
- `prefers-reduced-motion`: fade only, no transforms, blobs and marquee static, counters
  show the final number.
- Only `opacity` and `transform` are animated; nothing animates layout. API-driven rows
  reserve their height so the page never shifts.

## Tokens

- `accent-25 … accent-900`: indigo/violet scale; `coral-500` warm secondary (`#FF7A59`).
- `tint-lavender / mint / peach / sky / rose`: ~25 % saturation in light, ~12 % in dark.
- `surface-dark` `#1C1F2A`; dark-mode cards `#171A22`.
- Brand gradient: `linear-gradient(90deg, accent-400, accent-600, coral-500)`.
- Radii 8 / 12 / 16 / 24 / 32 / pill. Shadows `card`, `card-hover`, `float`.
