# TicketPilot — Design System (Phases 1 & 2)

Classic, refined, professional look. Deep navy, warm ivory, sans headings for small labels, serif for display text, brass accent.

## Colour tokens

| Token | Value | Use |
|-------|-------|-----|
| `brand-navy` | `#1E2A44` | Primary (buttons, active nav, headings) |
| `brand-navy-hover` | `#16203A` | Primary hover |
| `brand-brass` | `#B08D57` | Accent — lines, borders, focus rings only, never small text |
| `ivory` | `#FAF8F4` | Page background |
| `surface` | `#FFFFFF` | Card/surface background |
| `border` | `#E7E2D9` | Hairline borders |
| `ink` | `#1F2430` | Primary text |
| `muted-ink` | `#6E6A62` | Secondary/muted text |
| `success` | `#2F6B4F` | Success tint/text |
| `warning` | `#9A6B14` | Warning tint/border; text `#8F620F` |
| `danger` | `#9B2C2C` | Danger tint/text |
| `danger-dark` | `#7F2323` | Danger button hover |
| `info` | `#2F4F7F` | Info tint/text |

Status colours are soft tinted backgrounds with a `1px` border of the status colour at about 35% opacity and darker text. Every text colour meets WCAG AA contrast on its background.

Brass (`#B08D57`) is for lines, borders and accents — never for small text on a light background. Where brass is used as a background tint, pair it with navy text (AA pass) rather than brass text (AA fail).

## Fonts

- Page titles, card titles and large statistics: **Playfair Display** (weight 600), fallback Georgia. Serif display face.
- Body, UI text and small uppercase labels: **Inter**.
- Fonts are self-hosted via `@fontsource` packages (see `package.json`), imported in `src/main.jsx`. Google Fonts links removed from `index.html`.

## Shape & depth

- Border radius: `8px`–`12px` (not pill shapes).
- `1px` borders only.
- Very soft shadows on cards and modals only.

## Motion

- `150ms` transitions on hover and focus.
- Respect `prefers-reduced-motion` (no flashy animation).

## label-caps utility

Small uppercase labels (table headers, stat-card labels, section labels) use `label-caps` (Inter, 12px, 600, uppercase, 0.06em tracking, muted ink) — never a serif display face. Add `label-caps` to any `h1`–`h6` (or equivalent small label element) styled with `uppercase` or `tracking-wider`.

## Component rules

- `Button`: primary = navy fill, white text; secondary = white fill, navy border/text; outline = border only; ghost = text only; danger = dark red fill, darker red hover (`#7F2323`), brass focus ring.
- `Input`/`Select`: white fill, `#E7E2D9` border, brass focus ring.
- `Card`: white surface, `#E7E2D9` hairline border, `12px` radius, soft shadow.
- `Badge`: small badge, `8px` radius, soft status-colour border (35% opacity), tinted background, darker text of the status hue. Adds `whitespace-nowrap` so multi-word labels like "In progress" never wrap.
- `Modal`: white surface, soft shadow, navy title text, brass focus ring.
- `Toast`: white surface, soft status-colour border (35% opacity), tinted background, soft shadow, status text colours.
- `Skeleton`: warm grey tint, `8px` radius.
- `EmptyState`: navy title, muted description text.
- `MessageBubble`: navy fill for own messages, white with hairline border for others; avatar initials navy on pale brass tint.
- `Select`: same height, border and brass focus ring as `Input`; `appearance-none` native arrow replaced with a custom chevron icon.
- `table`: header and cell alignment match (right-aligned columns stay right-aligned in both header and body). `View` actions render as navy text links with underline on hover.

## Do's and don'ts

- **Do** use named tokens (`brand-navy`, `brand-brass`, `ivory`, `ink`, `muted-ink`, `border`, `surface`) instead of hard-coded colours.
- **Do** keep a visible keyboard focus state (brass or navy ring) on every interactive element.
- **Do** keep radii in the `8px`–`12px` range — no large pill shapes.
- **Don't** introduce a new UI framework; plain JavaScript and Tailwind only.
- **Don't** change component props or behaviour when restyling.
- **Don't** load fonts from Google; use the self-hosted `@fontsource` packages.
- **Don't** use brass for small text on a light background — it fails WCAG AA.

## Dashboard stat cards

- Do not force cards to equal heights when content differs (`self-start`, not `stretch`).
- Put section buttons directly under their heading text (no `justify-between` that pushes them to the card bottom).
- Use a small coloured dot for status on stat cards rather than a duplicate status badge beside the label.

## Layout / grids

- Staff Tickets filter bar: one row of five controls at 1280px+ (`xl:grid-cols-5`), two columns on tablet (`md:grid-cols-2`), one on mobile (`grid-cols-1`).

## Server-side rules

- Mongoose `aggregate()` `$match` does not cast string ids to `ObjectId`. Wrap every user id used in an aggregate `$match` with `new mongoose.Types.ObjectId(req.user.id)`.

## Legacy token remap

`brand.primary`, `brand.secondary`, `brand.bg`, `brand.card`, `brand.text`, `indigo.*`, and `slate.*` still exist in `tailwind.config.js` and now resolve to the new palette values, so existing pages keep rendering unchanged.

## Location

`docs/DESIGN.md` at the repository root.
