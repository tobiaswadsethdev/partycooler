# Partycooler Design System

## Design Philosophy

Partycooler looks and feels like a modern SaaS product (think Linear, Vercel, Resend): calm neutral surfaces, one confident brand color, crisp type and generous whitespace. It is built around four core principles:

1. **Clarity First** - Inventory management requires instant comprehension. Every metric, status, and action should be immediately understandable without cognitive load.

2. **Efficiency Over Decoration** - Users interact with this system during busy operations. The interface prioritizes speed and task completion over visual flourish.

3. **Trust Through Consistency** - Reliable data presentation builds user confidence. Consistent patterns, predictable interactions, and stable layouts create a trustworthy experience.

4. **Polish Signals Quality** - Subtle depth (hairline borders, soft shadows, a faint brand glow) and small touches (⌘K palette, segmented controls, status pills) make the product feel premium without adding noise.

---

## Color System

### Philosophy
Cool zinc neutrals carry the interface; a single **indigo/violet brand color** marks actions, focus and active state. Semantic colors carry meaning only (stock in/out, warnings). All tokens are defined in OKLCh in `app/globals.css`.

### Core Palette

| Token | Purpose | Light | Dark |
|-------|---------|-------|------|
| `--primary` | Actions, focus ring, active nav icon, brand | Indigo `oklch(0.55 0.22 275)` | `oklch(0.66 0.19 277)` |
| `--background` | Page canvas | Off-white `oklch(0.985 0.002 264)` | `oklch(0.155 0.012 270)` |
| `--card` | Elevated surfaces | White | `oklch(0.19 0.013 270)` |
| `--sidebar` | App-shell frame around the inset content panel | `oklch(0.975 0.003 264)` | `oklch(0.135 0.011 270)` |
| `--foreground` | Primary text | `oklch(0.21 0.02 265)` | `oklch(0.97 0.004 264)` |
| `--muted-foreground` | Secondary text, labels, metadata | `oklch(0.54 0.02 265)` | `oklch(0.68 0.016 265)` |
| `--border` | Hairlines | `oklch(0.92 0.006 264)` | `white / 8%` |
| `--accent` | Hover surfaces (tinted with brand hue) | `oklch(0.955 0.02 275)` | `oklch(0.27 0.045 277)` |

### Semantic Colors

| Token | Purpose | Usage |
|-------|---------|-------|
| `--success` | Stock in, healthy stock, positive net | Emerald `oklch(0.6 0.15 158)` |
| `--destructive` | Stock out, out of stock, negative net, delete | Red `oklch(0.6 0.21 22)` |
| `--warning` | Low stock, adjustments | Amber `oklch(0.75 0.16 70)` |
| `--brand-glow` | Radial glow behind hero / highlighted cards | primary at 18–22% alpha |
| `--diverge-pos` / `--diverge-neg` | Diverging pair for heat tables (indigo / orange) | see Heat tables |

Use the Tailwind utilities (`text-success`, `bg-destructive/10`, `ring-warning/30`, …) — never `text-[var(--…)]`.

### Chart Palette

`--chart-1`…`--chart-5`: indigo, cyan, magenta, amber, emerald. Transaction charts still use success/destructive; neutral series use `--chart-1` (= primary).

### Dark Mode

Implemented via `next-themes` with the `class` strategy (`defaultTheme="system"`). The `.dark` block in `globals.css` overrides every token. Dark surfaces are slightly blue-tinted rather than pure gray, and borders are translucent white so they read correctly on any surface. Theme can be changed from the header toggle, the user menu (Light / Dark / System) and the ⌘K palette.

### Color Usage Rules

1. **Gradients are allowed, sparingly** — only for: the brand glow (`.bg-glow`), the hero headline (`.text-gradient`, `.text-brand-gradient`), avatar fallbacks, and decorative previews. Never on data, tables or form controls.
2. **Maximum 3 colors visible** in any single component (excluding neutrals)
3. **Success/Destructive for transactions** — green = stock in, red = stock out, amber = adjustment
4. **Tinted backgrounds for status** — `bg-{tone}/10` + `text-{tone}` + `ring-{tone}/20`, never solid fills for passive status
5. **Primary only for actions and active state**
## Typography

### Font Stack

```css
--font-sans: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;  /* Geist */
--font-mono: var(--font-geist-mono), ui-monospace, monospace;               /* Geist Mono */
```

Fonts are loaded with `next/font/google` in `app/layout.tsx` and exposed as CSS variables on `<html>`. Headings (`h1`–`h3`) get `tracking-tight` globally.

### Type Scale

| Element | Size | Weight | Line Height | Usage |
|---------|------|--------|-------------|-------|
| Hero (landing) | 3.75rem (60px) | 600, `tracking-tighter` | 1.05 | Marketing headline only |
| Page Title | 1.75rem (28px) | 600 | 1.2 | `PageHeader` title |
| Eyebrow | 0.75rem (12px) | 600, uppercase, `tracking-wider`, `text-primary` | 1.4 | Above page titles |
| Section Header | 1rem (16px) | 600 | 1.4 | `Panel` and chart-card titles use 14px; settings row titles 16px |
| Table header | 0.6875rem (11px) | 500, uppercase, `tracking-wider` | 1.4 | `headRowClass` column labels |
| KPI value | 1.875rem (30px) | 600, `tabular-nums` | 1.1 | `StatCard` values |
| Body | 1rem (16px) | 400 | 1.5 | Primary content, descriptions |
| Small | 0.875rem (14px) | 400 | 1.5 | Table cells, secondary info |
| Caption | 0.75rem (12px) | 500 | 1.4 | Labels, timestamps, metadata |

### Typography Rules

1. **Maximum 2 font families** - Geist for UI, Geist Mono for code, URLs and step numbers only
2. **Use `text-balance`** on headings for optimal line breaks
3. **Use `text-pretty`** on body text to prevent orphans
4. **Numbers in tables** use tabular-nums for alignment
5. **Never use font sizes below 14px** for interactive elements

---

## Layout System

### Layout Method Priority

1. **Flexbox** - Default for all layouts (nav, cards, forms, lists)
2. **CSS Grid** - Only for dashboard widgets and complex 2D layouts
3. **Absolute positioning** - Reserved for overlays, tooltips, badges only

### Spacing Scale

Use Tailwind's spacing scale consistently:

| Token | Value | Usage |
|-------|-------|-------|
| `gap-1` / `p-1` | 4px | Tight groupings (icon + text) |
| `gap-2` / `p-2` | 8px | Related elements, button padding |
| `gap-3` / `p-3` | 12px | Form field spacing |
| `gap-4` / `p-4` | 16px | Card padding, section gaps |
| `gap-6` / `p-6` | 24px | Major section divisions |
| `gap-8` / `p-8` | 32px | Page-level spacing |

### Container Widths

```
App pages:   max-w-7xl (1280px), px-4 / sm:px-6 / lg:px-8, py-6
Landing:     max-w-6xl (1152px), px-6
Auth form:   max-w-sm (384px) in the left half of a 2-column split
Settings:    260px description column + max-w-xl card
```

### App Shell

The protected layout uses the shadcn sidebar in **`variant="inset"`**: the sidebar sits on the `--sidebar` canvas and page content lives in a rounded, shadowed panel (`SidebarInset`). The header is sticky, translucent (`bg-background/80 backdrop-blur-md`) and contains: sidebar trigger · breadcrumb · ⌘K search · theme toggle · **Record** CTA (opens the global dialog).

### Grid Patterns

**Dashboard Grid:**
```
Mobile:   1 column
Tablet:   2 columns  
Desktop:  4 columns (stats) / 2 columns (charts)
```

**Data Tables:**
```
Mobile:   Card-based list view (stacked)
Tablet+:  Traditional table with horizontal scroll if needed
```

---

## Component Patterns

Shared building blocks live in `components/shared/`. Prefer them over ad-hoc markup.

### PageHeader (`shared/PageHeader.tsx`)

```
HOME                                   <- eyebrow: text-xs uppercase text-primary
Grab a drink, log it in seconds        <- title: text-2xl/28px semibold
Record what goes in and out…           <- description: text-sm muted
                                [Actions →]  (right-aligned on sm+)
```

### Cards & Surfaces

```
Styling:
- Background: bg-card
- Border: 1px hairline (border)
- Radius: rounded-xl (12px); hero/feature panels rounded-2xl
- Shadow: shadow-xs at rest, shadow-md on hover for interactive cards
- Chart cards: header separated by border-b, title text-base
```

Highlighted panels (e.g. "Record transaction", sidebar MCP promo) add a `.bg-glow` layer at the top.

### StatCard (`shared/StatCard.tsx`)

```
┌──────────────────────────┐
│ Label           [■ icon] │  <- icon chip: size-8 rounded-lg, tinted by tone
│ 247                      │  <- text-3xl semibold tabular-nums
│ in the last 7 days       │  <- hint, text-xs muted
│ (optional children)      │  <- e.g. in/out/net footer with border-t
└──────────────────────────┘
tone: default | success | destructive | warning
```

### StatusPill (`shared/StatusPill.tsx`)

Rounded-full label with tinted background and inset ring. Use `dot` for stock state (In stock / Low stock / Out of stock) and `icon` for transaction type. Transaction-type metadata (label, tone, icon, sign) comes from `shared/TransactionType.tsx` — `ingress`/`stock_in`, `egress`/`stock_out`, `adjustment`/`stock_adjustment`.

### Attribution (Pant)

Pant-paid restocks are credited to **Pant**, not the recorder. In transaction tables show the type pill followed by a primary-tone `Pant` pill (Recycle icon), and in the "By" column show `Pant` with a muted "recorded by …" line. In the team matrix, contributors render with distinct avatars: initials (people), a green Recycle chip (Pant), a muted UserX chip (former members). Always use `attributedTo()` from `lib/attribution.ts` rather than reading `recorder` directly.

### Heat tables (team matrix)

`components/activity/UserProductMatrix.tsx` is the reference. Rules:

- **Metric toggle** (segmented, same style as Inventory filters): Net balance · Taken · Stocked in.
- **Net is diverging:** `--diverge-pos` (indigo) = stocked in more than taken, `--diverge-neg` (orange) = took more, zero = plain card surface. **Taken / Stocked in are sequential** in the matching single hue. Never red/green here — those are the reserved stock-in/out status colors and fail colorblind readers as a diverging pair.
- **Four equal tint steps per arm** (`color-mix(in oklch, <hue> 14/26/40/55%, var(--card))`) on a square-root scale so one outlier doesn't flatten the rest.
- **Values are always printed in text ink**, never in the tint color; the tint only encodes magnitude. No activity renders as a muted `·`.
- Cells are inset pills (`p-[3px]` → 2px surface gap between fills), focusable, with a hover ring and a tooltip that leads with the value (`−6 net`), then `Contributor · Product`, then `Stocked in · Took`.
- A scale legend sits in the toolbar. Rows: people sorted by the selected metric, then a heavier divider, then Pant and Former member. Columns: most active product first. Total column and footer are neutral (no tint).

Validated with the dataviz validator (both modes): poles pass lightness band, chroma, CVD separation (ΔE ≥ 28 protan/tritan) and contrast ≥ 3:1; text on the strongest tint is ≥ 7:1.

| Token | Light | Dark |
|-------|-------|------|
| `--diverge-pos` | `oklch(0.55 0.22 275)` | `oklch(0.64 0.19 277)` |
| `--diverge-neg` | `oklch(0.66 0.18 40)` | `oklch(0.66 0.16 45)` |

### Data tables (`shared/DataTable.tsx`)

```
DataCard       rounded-xl border bg-card shadow-xs overflow-hidden
headRowClass   bg-muted/40, 11px uppercase tracking-wider muted labels
bodyRowClass   py-3, pl-4/pr-4 on first/last cells
EmptyRow       centered "No … match your search." row
```

Desktop renders a `<Table>`; mobile renders a `divide-y` list **inside the same `DataCard`**. "Show more" pagination (`shared/ShowMore.tsx`) sits in the card footer. Search inputs use `shared/SearchInput.tsx`.

### Forms

- Use shadcn `Form` + `FormField` + `FormItem` + `FormLabel` + `FormMessage`
- Auth inputs are `h-10`; primary submit buttons are `size="lg"` and full width
- Checkbox options render as bordered rows with a `FormDescription` explaining the option
- Server errors use `FormError` (`components/auth/AuthHeader.tsx`): bordered, tinted destructive box with `role="alert"`
- With zod 4, forms using `z.coerce` must type `useForm<z.input<S>, unknown, z.output<S>>`

**Transaction form:** a segmented control (`bg-muted p-1`, active segment `bg-card shadow-sm`) toggles Stock out / Stock in; quantity uses − / + stepper buttons around a centered numeric input.

### Dialogs

Product dialogs put Cancel / Submit in a muted footer bar (`border-t bg-muted/40`) bleeding to the dialog edges.

### Buttons

**Hierarchy:**
1. `default` - Primary actions (Save, Add, Record). Add `shadow-sm` for page-level CTAs
2. `secondary` - Secondary actions; also the CTA on the solid-primary landing band
3. `outline` - Tertiary actions (Back, Sign in on landing, stepper buttons)
4. `ghost` - Icon-only and table row actions (`size="icon"`, `size-7`/`size-8`, muted until hover; delete hovers to `bg-destructive/10 text-destructive`)
5. `destructive` - Stock out submit and delete confirmation

**Sizing:**
- `sm` - Header CTA, landing nav
- `default` - Standard forms and dialogs
- `lg` - Auth submit, transaction submit, landing CTAs (`h-11 px-6`)

### ThemeToggle

`components/layout/ThemeToggle.tsx` — ghost `icon-sm` button in the header. Uses `resolvedTheme` so it works when the preference is "system". Renders a same-size placeholder until mounted to avoid hydration mismatch and layout shift.

### Panel (`shared/Panel.tsx`)

Dashboard widget: `rounded-xl border bg-card shadow-xs`, header row (`border-b px-5 py-4`, `text-sm` title, `text-xs` description, optional right-aligned action such as "View all →"), body is usually a `divide-y` list with `px-5 py-3` rows. Chart cards use the same header proportions.

### Underline tabs (`shared/UnderlineTabs.tsx`)

Page-level tabs: full-width `border-b` list, triggers with a 2px `border-primary` underline when active and a `TabCount` pill. Use the default pill `Tabs` only for small in-card toggles.

### Record transaction dialog

`components/record/RecordTransactionProvider.tsx` mounts one dialog for the whole app. Open it with `useRecordTransaction().openRecord({ productId?, type? })` or the `RecordButton` component. Header has a glow and a Zap icon chip; the body is `TransactionForm`. On success it closes and calls `router.refresh()`.

### Command menu

`components/layout/CommandMenu.tsx` — ⌘K / Ctrl+K opens a `CommandDialog` with: Record transaction, per-product quick log ("Take a Pepsi Max", disabled when out of stock; "Restock …" appears once you type), navigation (from `layout/nav.ts`) and theme commands. The header shows a search-style trigger on md+ and an icon button on mobile.

### User menu

`components/layout/UserMenu.tsx` — sidebar footer dropdown with gradient initials avatar, Settings link, Theme submenu and Sign out.
## Navigation Structure

All nav items are defined once in `components/layout/nav.ts` (`mainNav`, `settingsNav`) and consumed by the sidebar, mobile nav, breadcrumb and command menu.

### Sidebar (Desktop, `variant="inset"`)

```
┌──────────────────────┐
│ [❄] Partycooler BETA │
│                      │
│ WORKSPACE            │
│ ▦ Overview           │  <- Active: bg-sidebar-accent + ring + shadow-xs, icon text-primary
│ ◫ Inventory      (2) │  <- red badge = products at/below reorder level
│ ∿ Activity           │
│ ACCOUNT              │
│ ⚙ Settings           │
│                      │
│ ┌ New: MCP server ┐  │  <- promo card with brand glow
│ └─────────────────┘  │  <- links to Settings → Integrations
│ (TW) Tobias  ⇅       │  <- UserMenu dropdown
└──────────────────────┘
```

### Bottom Nav (Mobile)

```
╭─────────────────────────────────╮
│  ▦       ◫      [ + ]    ∿     ⚙   │   floating, inset-x-3 bottom-3, rounded-2xl,
│ Overv  Invent (Record) Activ  Sett │   bg-background/85 backdrop-blur-xl
╰─────────────────────────────────╯
```

- The centered primary "+" opens the global Record transaction dialog
- Active state: `text-primary`
- Page content reserves `pb-28` on mobile so nothing hides under the bar

### Page anatomy

| Page | Layout |
|------|--------|
| Overview | `PageHeader` (greeting + Record CTA) → 4 KPI `StatCard`s → `lg:grid-cols-3`: trend chart (span 2) + Needs restock `Panel` → Recent activity `Panel` (span 2) + Top drinks `Panel` |
| Inventory | `PageHeader` (+ Add product) → 4 `StatCard`s → `InventoryTable` (`DataCard` with toolbar: status segmented filter with counts, category select, search) |
| Activity | `PageHeader` → period `StatCard`s → 30-day chart → `UnderlineTabs` (All activity · My transactions · My summary · Team) |
| Settings | Two-column rows: description left, card right (Profile, Password, Integrations) |

Page sections stack with `space-y-6`; widget grids use `gap-6`, KPI grids `gap-4`.

### Public pages

- `/` (signed out): marketing landing — sticky translucent nav, grid + glow hero, `ProductPreview` mock, feature grid, how-it-works, MCP section, CTA band, footer
- `/auth/*`: split screen — form column left (logo, `AuthHeader`, form, `AuthFooter`), brand panel right (grid + glow, value props, `ProductPreview`); brand panel hidden below `lg`
- `/oauth/consent`: centered card on grid + glow background, showing client ⇄ Partycooler marks
## Responsive Breakpoints

| Breakpoint | Width | Target |
|------------|-------|--------|
| `sm` | 640px | Large phones, landscape |
| `md` | 768px | Tablets |
| `lg` | 1024px | Small laptops |
| `xl` | 1280px | Desktops |

### Mobile-First Approach

1. **Design for mobile first** - Base styles target phones
2. **Enhance progressively** - Add complexity at larger breakpoints
3. **Touch-friendly defaults** - 44px minimum touch targets
4. **Thumb-zone awareness** - Primary actions in bottom half on mobile

---

## Data Visualization

### Chart Philosophy

Charts should answer questions at a glance, not require analysis.

### Chart Types by Use Case

| Data Type | Chart | Why |
|-----------|-------|-----|
| Stock levels over time | Area/Line | Shows trends and patterns |
| Current inventory by product | Horizontal Bar | Easy comparison, readable labels |
| Transaction distribution | Donut | Part-to-whole relationship |
| Daily activity | Vertical Bar | Discrete time periods |

### Chart Styling

```
Colors:
- Ingress (stock in): Success green
- Egress (stock out): Destructive red  
- Neutral data: Primary indigo (`--chart-1`)
- Grid lines: `var(--border)`, dashed 4 4
- Bars: rounded top corners (4–6px), 0.9 opacity

Labels:
- Axis labels: text-sm, text-muted-foreground
- Values: text-sm, font-medium
- Tooltips: Card-styled with shadow

Sizing:
- Minimum height: 200px
- Aspect ratio: 16:9 for line/area, flexible for bars
- Desktop cap: 280px fixed height on md+ breakpoints (overrides aspect-video to prevent full-viewport charts)
```

---

## Micro-interactions

### Transitions

```css
/* Default transition for interactive elements */
transition: all 150ms ease-in-out;

/* Slower for layout changes */
transition: all 300ms ease-in-out;
```

### Feedback States

| Action | Feedback |
|--------|----------|
| Button click | Scale down slightly (0.98), then release |
| Form submit | Button shows loading spinner |
| Transaction added | Row slides in, brief highlight |
| Item deleted | Row fades out |
| Error | Shake animation on invalid field |

### Loading States

1. **Skeleton screens** for initial page loads
2. **Spinner** for button actions (use shadcn `<Spinner />`)
3. **Progress bar** for multi-step processes
4. **Optimistic updates** for quick actions (revert on error)

---

## Accessibility

### Requirements

1. **Color contrast** - Minimum 4.5:1 for text, 3:1 for UI elements
2. **Focus indicators** - Visible focus rings on all interactive elements
3. **Screen reader text** - Use `sr-only` class for icon-only buttons
4. **ARIA labels** - All interactive elements must be labeled
5. **Keyboard navigation** - Full functionality without mouse

### Implementation

```tsx
// Icon-only button example
<Button variant="ghost" size="icon">
  <Trash2 className="h-4 w-4" />
  <span className="sr-only">Delete product</span>
</Button>

// Form field with error
<Field>
  <FieldLabel htmlFor="quantity">Quantity</FieldLabel>
  <Input 
    id="quantity" 
    aria-describedby="quantity-error"
    aria-invalid={!!error}
  />
  {error && (
    <p id="quantity-error" className="text-sm text-destructive">
      {error}
    </p>
  )}
</Field>
```

---

## Iconography

### Icon Library

Use Lucide React icons consistently throughout the application.

### Icon Sizing

| Context | Size | Class |
|---------|------|-------|
| Inline with text | 16px | `h-4 w-4` |
| Button icons | 16-20px | `h-4 w-4` or `h-5 w-5` |
| Navigation | 20px | `h-5 w-5` |
| Empty states | 48px | `h-12 w-12` |
| Feature icons | 24px | `h-6 w-6` |

### Semantic Icons

| Concept | Icon | Usage |
|---------|------|-------|
| Stock In | `PackagePlus` or `ArrowDownToLine` | Ingress transactions |
| Stock Out | `PackageMinus` or `ArrowUpFromLine` | Egress transactions |
| Product | `Package` | Product listings |
| Alert | `AlertTriangle` | Low stock warnings |
| Dashboard | `LayoutDashboard` | Navigation |
| Settings | `Settings` | Configuration |
| Light mode | `Sun` | ThemeToggle (switch to light) |
| Dark mode | `Moon` | ThemeToggle (switch to dark) |
| Add | `Plus` | Create actions |
| Edit | `Pencil` | Modify actions |
| Delete | `Trash2` | Remove actions |
| Search | `Search` | Filter/search inputs |

---

## Empty States

Every list and data view needs an empty state.

### Structure

```
┌─────────────────────────────┐
│                             │
│         [Icon 48px]         │
│                             │
│     No products yet         │  <- Title
│                             │
│   Add your first product    │  <- Description
│   to start tracking         │
│   inventory.                │
│                             │
│      [+ Add Product]        │  <- CTA Button
│                             │
└─────────────────────────────┘
```

### Use the `<Empty>` component:

```tsx
<Empty>
  <EmptyIcon>
    <Package className="h-12 w-12" />
  </EmptyIcon>
  <EmptyTitle>No products yet</EmptyTitle>
  <EmptyDescription>
    Add your first product to start tracking inventory.
  </EmptyDescription>
  <Button>
    <Plus className="h-4 w-4 mr-2" />
    Add Product
  </Button>
</Empty>
```

---

## Design Tokens Summary

See `app/globals.css` for the source of truth. Key values (light mode):

```css
:root {
  --radius: 0.75rem;                       /* rounded-lg = 12px, rounded-xl = 16px */
  --background: oklch(0.985 0.002 264);
  --foreground: oklch(0.21 0.02 265);
  --card: oklch(1 0 0);
  --primary: oklch(0.55 0.22 275);         /* indigo */
  --muted-foreground: oklch(0.54 0.02 265);
  --border: oklch(0.92 0.006 264);
  --success: oklch(0.6 0.15 158);
  --destructive: oklch(0.6 0.21 22);
  --warning: oklch(0.75 0.16 70);
  --brand-glow: oklch(0.55 0.22 275 / 0.18);
}
```

### Utility classes (`@layer utilities`)

| Class | Effect |
|-------|--------|
| `.bg-grid` | 44px hairline grid using `--border` |
| `.bg-glow` | Radial brand glow anchored to the top of the element |
| `.mask-fade-b` | Fades an element out towards the bottom (use with `.bg-grid`) |
| `.text-gradient` | Foreground → transparent vertical text gradient for headlines |
| `.text-brand-gradient` | Primary → magenta horizontal text gradient (hero accent only) |
## Quick Reference Checklist

Before shipping any component, verify:

- [ ] Uses shared primitives (`PageHeader`, `Panel`, `StatCard`, `StatusPill`, `DataCard`) where applicable
- [ ] Looks right in both light and dark mode
- [ ] Gradients only where the Color Usage Rules allow
- [ ] Maximum 2 font families
- [ ] Flexbox used (not floats/absolute unless necessary)
- [ ] Responsive at all breakpoints
- [ ] Touch targets minimum 44px on mobile
- [ ] Focus states visible
- [ ] Loading states defined
- [ ] Empty states designed
- [ ] Error states handled
- [ ] ARIA labels on icons/buttons
- [ ] Text contrast meets WCAG AA
