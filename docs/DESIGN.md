# TicketPilot — Design System (Phase 2)

Classic, refined, professional look. Deep navy, warm ivory, serif headings, brass accent.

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
| `success-tint` | `#E7F2EC` | Success background tint |
| `success-border` | `rgba(47, 107, 79, 0.35)` | Success soft border |
| `warning` | `#9A6B14` | Warning tint/text |
| `warning-tint` | `#FBF3E4` | Warning background tint |
| `warning-border` | `rgba(154, 107, 20, 0.35)` | Warning soft border |
| `warning-text` | `#8F620F` | Warning text on tinted backgrounds |
| `danger` | `#9B2C2C` | Danger tint/text |
| `danger-dark` | `#7F2323` | Danger button hover |
| `danger-tint` | `#FBEDED` | Danger background tint |
| `danger-border` | `rgba(155, 44, 44, 0.35)` | Danger soft border |
| `info` | `#2F4F7F` | Info tint/text |
| `info-tint` | `#E8EEF7` | Info background tint |
| `info-border` | `rgba(47, 79, 127, 0.35)` | Info soft border |

Status colours are soft tinted backgrounds with a `1px` border of the status colour at about 35% opacity and darker text. Every text colour meets WCAG AA contrast on its background.

Brass (`#B08D57`) is for lines, borders and accents — never for small text on a light background. Where brass is used as a background tint, pair it with navy text (AA pass) rather than brass text (AA fail).

## Fonts

- Serif (Playfair Display, weight 600, Georgia fallback): app wordmark, page titles, card titles and large statistics. Add `font-serif` class where needed.
- Sans (Inter): body, UI text and small uppercase labels. Never use serif for small uppercase labels.
- Large statistics use `.stat-number`: Playfair Display with `font-variant-numeric: lining-nums tabular-nums` and `font-feature-settings: "lnum" 1, "tnum" 1` for lining (tabular) figures.

## label-caps utility

Small uppercase labels use `label-caps` (Inter, 12px, 600, uppercase, 0.06em tracking, muted ink) alone — do not add `text-sm` or `font-medium` to it, they override it. Never a serif display face. Every form label that is not label-caps yet must use `label-caps` with `mb-1.5`.

## Component rules

- `Button`: primary = navy fill, white text; secondary = white fill, navy border/text; outline = border only; ghost = text only; danger = dark red fill, darker red hover (`#7F2323`), brass focus ring. Outline-style buttons on navy (e.g. Sign out) use ivory text, white/20 border, white/5 hover.
- `Input`/`Select`: white fill, `#E7E2D9` border, brass focus ring.
- `Card`: white surface, `#E7E2D9` hairline border, `12px` radius, soft shadow.
- `Badge`: small badge, `8px` radius, soft status-colour border (35% opacity), tinted background, darker text of the status hue. Adds `whitespace-nowrap`.
- `Select`: same height, border and brass focus ring as `Input`; `appearance-none` native arrow replaced with a custom chevron icon.
- `Modal`: white surface, soft shadow, navy title text, brass focus ring.
- `Toast`: white surface, soft status-colour border (35% opacity), tinted background, soft shadow, status text colours.
- `Skeleton`: warm grey tint, `8px` radius.
- `EmptyState`: navy title, muted description text.
- `MessageBubble`: navy fill for own messages, white with hairline border for others; avatar initials navy on pale brass tint.
- `table`: header and cell alignment match (right-aligned columns stay right-aligned in both header and body). `View` actions render as navy text links with underline on hover.

## Do's and don'ts

- **Do** use named tokens (`brand-navy`, `brand-brass`, `ivory`, `ink`, `muted-ink`, `border`, `surface`) instead of hard-coded colours.
- **Do** keep a visible keyboard focus state (brass or navy ring) on every interactive element.
- **Do** keep radii in the `8px`–`12px` range — no large pill shapes.
- **Don't** introduce a new UI framework; plain JavaScript and Tailwind only.
- **Don't** change component props or behaviour when restyling.
- **Don't** load fonts from Google; use the self-hosted `@fontsource` packages.
- **Don't** use brass for small text on a light background — it fails WCAG AA.

## Layout

- Sidebar: deep navy flex column with `border-white/10` dividers (never navy on navy), ivory text, serif wordmark with icon, active item `bg-white/10` with white text and a 3px brass left bar rendered as an absolute span (not `border-l-3`), inactive items `text-ivory/70` with `hover:bg-white/5 hover:text-white`, icons `text-ivory/60`, nav buttons `relative flex w-full items-center text-left`, user block pinned to the bottom with initials avatar (`h-9 w-9`, `bg-white/10`, `text-ivory`), mobile close button hover `bg-white/10`. Keeps mobile sidebar behaviour.
- Top bar: white with hairline bottom border, page-level search box on the left (no page title rendered there), page title only as h2 in the page itself plus a visually hidden h1/sr-only page name for accessibility, user block on the right with gap-4 between items and `px-6` header padding, thin vertical divider (`border-l border-border pl-6`) before the user block. Keeps aria-labels and mobile menu button.

## Login / Register

- Split screen: left deep navy panel with faint CSS-only diagonal pattern (no image files), serif wordmark with icon above a real headline (`font-serif text-3xl xl:text-4xl font-bold text-white leading-tight`, left aligned) under the wordmark ("Support, handled with care." on Login / "Get help without the wait." on Register), feature titles in white, descriptions in `text-ivory/80`, never brass for text, icons 16px inside 32px circles with `bg-white/10` and a brass icon. Register icons: Ticket, MessageSquare, BookOpen.
- Right panel: form inside a white card (`bg-surface`, hairline border, `rounded-2xl`, `shadow-soft`, `p-8`), clear `label-caps` labels, inline errors, clear primary button.
- Mobile (left panel hidden): show the serif wordmark with its icon above the white card, `text-ink` (not white, since the background is ivory there), `w-full max-w-md` wrapper div. Do not repeat the same title twice.
- Stacks gracefully on mobile. Verify at 375px and 1280px.

## Dashboards

- Stat cards: big number in serif (`.stat-number`), `label-caps` label alone (no `text-sm`/`font-medium`), thin brass accent line via `stat-card` class (`border-top: 3px solid brand-brass`), `self-start` (no forced equal heights when content differs). Admin grid: `grid-cols-1 sm:grid-cols-2 xl:grid-cols-5` so the five cards sit in one row at 1280px and wider. No extra small brass bars inside stat cards.
- Section buttons sit directly under their heading text (no `justify-between`).
- Agent cards: remove leftover small brass bar (`w-1 h-4 bg-brand-brass`) next to each label; keep the 3px top border. "My tickets" rows quieter: label muted (`text-xs text-muted-ink`), count badge consistent.
- Charts recoloured to the palette (navy, brass, slate, green/red for sentiment) with light gridlines and clean tooltips: white background, 1px `#E7E2D9` border (`border-border`), `rounded-lg`, `shadow-soft`, `text-xs`, ink text. Tooltip shows the item name and the value, with the series colour (`entry.color` or `entry.payload.fill`) for the small dot. `CustomTooltip` lives at module level; all four charts use `<Tooltip content={<CustomTooltip />} />` (line chart uses `cursor={{ stroke: "#E7E2D9" }}`).
- Range selector as a segmented control: container `overflow-hidden p-0.5 rounded-xl border border-border bg-surface`, buttons `rounded-lg`; active = navy with white text; inactive = transparent with `text-muted-ink` and `hover:bg-ivory`; focus-visible rings preserved.
- Replace `text-sm font-medium label-caps` combinations with `label-caps` alone.

## NotFound / Error boundary

- Same treatment as the rest: serif headings, palette colours, primary outline buttons.
- `ErrorBoundary`: large brass `AlertTriangle`, `min-h-[60vh]` (renders inside Layout), no spinning animation.
- `NotFound`: no arrow beside 404, `h-screen` (renders outside Layout via the `*` route in `App.jsx`).

## Layout / grids

- Staff Tickets filter bar: compact controls, consistent heights, label-caps labels above each control, `grid-cols-1 md:grid-cols-2 xl:grid-cols-5` at 1280px+. Quiet "Clear filters" ghost text button when filters are active.
- Customer Tickets filter bar: single search input with `label-caps` label above it.
- Tickets table rows: comfortable padding (`px-6 py-4`), subtle hover (`hover:bg-ivory`), subject as navy link, status/priority badges in palette.
- Tickets pagination: "Showing x to y of z" in `label-caps` style, Previous and Next buttons with text labels (not only chevrons).

## Legacy token remap

`brand.primary`, `brand.secondary`, `brand.bg`, `brand.card`, `brand.text`, `indigo.*`, and `slate.*` still exist in `tailwind.config.js` and now resolve to the new palette values, so existing pages keep rendering unchanged.

## Phase 3 additions

### Users table

- Staff Users table uses the same table style as Tickets: hairline row dividers (`border-b border-border`), subtle hover (`hover:bg-ivory`), comfortable padding (`px-6 py-4`), role and status badges in the palette.
- Row actions (Deactivate/Reactivate) render as `variant="ghost"` icon-text buttons.
- Pagination uses text labels ("Previous", "Next") instead of only chevron icons, with "Showing x to y of z" in `label-caps` style.
- Filter bar uses `label-caps` labels above each control, `grid-cols-1 md:grid-cols-4 gap-3 items-end` at 1280px+.
- Add agent modal and status confirmation modal follow the standard `Modal` treatment: white surface, hairline border, navy title text, `label-caps` labels, inline errors in `text-danger`, ghost Cancel and primary/danger confirm buttons.

### NewTicket

- Clear white card (`Card`, `p-6`), `label-caps` labels above each field.
- Helper text below each field in `text-xs text-muted-ink`.
- Inline errors in `text-xs text-danger` directly under the field.
- Primary navy submit button (`variant="primary"`).

### Chat composer

- Textarea and Send button side by side: `flex items-end gap-2` on the wrapper div.
- Textarea takes remaining width (`w-full`) with a fixed height (`style={{ height: "100px" }}`).
- Send button is a 44px square navy button (`h-11 w-11 p-0`, `variant="primary"`) on the right with `aria-label="Send message"`.
- The "Enter to send · Shift+Enter for a new line" hint sits on its own line below the row in normal flow: `text-xs text-muted-ink mt-1`, not absolutely positioned.

### Article reading width

- ArticleDetail page title in serif (`font-serif`), navy text (`text-brand-navy`), comfortable line height (`leading-relaxed`).
- Article body uses `max-w-prose` (35rem) for a readable line length with `text-ink leading-relaxed`.
- Category and tag badges use `variant="default"` (neutral).
- Back link ("Back to help center") rendered as an outline button above the card.

## Location

`docs/DESIGN.md` at the repository root.
