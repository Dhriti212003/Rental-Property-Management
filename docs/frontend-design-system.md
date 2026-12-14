# Frontend Design System

## Purpose

The frontend design system gives every page the same calm, premium property-management
experience without changing backend behavior. It centralizes the palette, typography,
spacing, components, layout, theme, and page patterns so future modules can reuse them
instead of adding one-off styling.

The system is plain CSS plus React/TypeScript components. There is no UI framework and
no CSS-in-JS runtime.

## Design Direction

- **Midnight Navy & Emerald** - navy carries structure and trust; emerald signals
  action, access, and growth; pale green softens permission-aware surfaces.
- **Calm operations** - generous spacing, quiet borders, clear hierarchy, and a
  restrained number of accent colors.
- **Permission-aware UX** - actions appear only when the user can use them, while the
  server remains the authoritative authorization boundary.
- **Responsive by default** - the same pages work as a desktop workspace and a mobile
  field tool.

## Foundation

### Dependencies

- `@fontsource-variable/manrope` - self-hosted Manrope variable font, imported in
  `client/src/main.tsx`.
- `lucide-react` - consistent line icons. Icons that duplicate visible text are
  decorative and use `aria-hidden="true"`.
- React + TypeScript + Vite, React Router, Axios, and the existing contexts/services.

### Stylesheets

Imported globally in this order from `client/src/main.tsx`:

1. `styles/tokens.css` - design tokens and theme overrides.
2. `styles/base.css` - reset, document defaults, typography, focus, and utilities.
3. `styles/components.css` - reusable UI primitives.
4. `styles/layout.css` - brand, app shell, sidebar, topbar, auth, and route states.
5. `styles/pages.css` - page-specific compositions.

Keep page-specific styling in `pages.css`; do not add inline style objects to active
pages. Raw hex values belong in `tokens.css`, not in pages or components.

### Color Tokens

Brand anchors:

| Token | Light | Role |
|---|---|---|
| `--brand-navy-950` | `#0b1b31` | Deepest sidebar/background |
| `--brand-navy-900` | `#142b4a` | Midnight navy structure |
| `--brand-emerald-600` | `#176b5b` | Primary action |
| `--brand-emerald-500` | `#238a75` | Accent/focus |
| `--brand-emerald-50` | `#eaf2f0` | Pale green surfaces |

Semantic tokens cover background, surface, text, border, primary, success, warning,
danger, info, and sidebar colors. Pages should use semantic tokens such as
`--color-surface`, `--color-text-muted`, `--color-primary`, and
`--color-border` rather than brand tokens directly.

### Typography

`--font-sans` is Manrope Variable with Segoe UI/system fallbacks.

Type scale:

- `--text-xs` 12px
- `--text-sm` 13px
- `--text-base` 15px
- `--text-md` 16px
- `--text-lg` 18px
- `--text-xl` 20px
- `--text-2xl` 24px
- `--text-3xl` 30px
- `--text-4xl` 36px

Weights are 400/500/600/700. Line heights are tight (1.2), snug (1.4), and normal
(1.6). Use `formatEnum` from `utils/format.ts` for enum labels in text and selects; it
preserves acronyms such as `PG`, `SQFT`, `SQM`, and unit labels such as `2BHK`.

### Spacing, Radii, and Elevation

- Spacing uses a 4px-based scale from `--space-1` (4px) through `--space-16` (64px).
- Radii run from 6px (`--radius-xs`) to 24px (`--radius-2xl`), plus pill.
- Shadows are subtle in light mode and deeper/softer in dark mode.
- `--focus-ring` and `--shadow-focus` provide a consistent emerald focus treatment.

## Theme

- Themes are applied with `data-theme="light"` or `data-theme="dark"` on `<html>`.
- `ThemeProvider` follows the system preference until the user makes an explicit
  choice. The explicit choice is persisted in `localStorage` under `rms-theme`.
- `client/index.html` contains a pre-paint script that applies the stored/system theme
  before React renders, preventing a flash of the wrong theme.
- `ThemeToggle` is available in the topbar and on auth screens. The user menu also
  includes a theme section.
- Dark mode is fully tokenized; surfaces, borders, shadows, status colors, sidebar, and
  focus rings have dedicated dark values.

## Reusable UI Primitives

All primitives live in `client/src/components/ui/`.

| Primitive | Purpose |
|---|---|
| `Button` | Primary, secondary, outline, ghost, danger, and soft actions. Supports icons, loading state, and block layout. |
| `buttonStyles.ts` | `getButtonClassName` for router links styled as buttons. Prefer this over duplicating classes. |
| `Field` | Label, required marker, hint, error, and automatic `aria-describedby` wiring. |
| `inputs.tsx` | `Input`, `Select`, `Textarea`, and `PasswordInput` with shared error styling. |
| `Card` | Rounded surface with optional soft tone, header, and body. |
| `Badge` | Neutral, brand, success, warning, danger, and info pills. |
| `Alert` | Inline status/error/warning/success messaging. |
| `PageHeader` | Eyebrow, title, title metadata, description, breadcrumbs, and action area. |
| `Spinner` / `LoadingState` | Inline spinner and centered loading panel. |
| `EmptyState` | Icon, title, description, and optional action for empty collections. |
| `Avatar` | Initials avatar in small/medium sizes. |
| `Modal` | Portal dialog with overlay, sticky header/footer, Escape handling, focus trap, and body scroll lock. |
| `ConfirmDialog` | Destructive confirmation built on `Modal`. |
| `Pagination` | Page summary, previous/next, and page numbers. |
| `ToastProvider` / `useToast` | Accessible transient success/error notices. |
| `Can` | Permission-aware render helper. UX only; never a security boundary. |

### Field Pattern

Wrap one control in `Field`:

```tsx
<Field htmlFor="property-name" label="Property name" required>
  <Input id="property-name" value={name} onChange={...} />
</Field>
```

`Field` links the label and appends the active hint/error id to the control's
`aria-describedby`. Keep `htmlFor` and the control `id` in sync.

### Destructive Actions

Use `ConfirmDialog` instead of `window.confirm`. Pass a specific title, a consequence
sentence, a confirm label, the active tone, and a loading flag while the request runs.

## Layout Shell

`AppLayout` is the authenticated shell:

- `Sidebar` - desktop navigation and mobile drawer. It shows the active workspace,
  permission-gated Properties and Invitations links, and account context.
- `Topbar` - mobile menu trigger, workspace switcher, theme toggle, and user menu.
- `WorkspaceSwitcher` - current workspace, workspace list, and create-workspace link.
- `UserMenu` - account identity, theme choice, and logout.
- `app-content` - max-width 1280px with responsive padding.
- Footer note - low-emphasis product/security reminder.

The sidebar is fixed on desktop. At 1023px and below it becomes an off-canvas drawer
with an overlay; it is above the topbar so the full sidebar, including the brand, is
visible when open.

`AuthLayout` is the split-screen auth shell:

- Navy emerald-lit brand panel on large screens with feature highlights.
- Centered card for login, registration, and invitation states.
- On narrower screens the brand panel is hidden and the card carries the brand mark.
- The page's single `h1` lives in the card; the brand-panel headline is decorative
  text, not a second heading.

## Page Patterns

### List pages

`PageHeader` → filter toolbar (`ui-toolbar`) → card/table/list → pagination. Include
loading, error, and empty states. Filters apply on submit so typing does not refetch on
every keystroke. Reset returns to the default page, limit, sort, and order.

### Detail pages

`PageHeader` with breadcrumbs and actions → hero/profile surface → stat grid → two-column
detail area → related collection. Destructive controls belong in a clearly separated
Danger Zone.

### Dashboard pages

`PageHeader` → tab strip → tab panel. Workspace tabs are URL-backed
(`?tab=overview|members|invitations`), so links, refreshes, the sidebar, and the back
button agree on the active tab.

### Auth and invitation pages

Use `AuthLayout`. Preserve the invitation token through login/register redirects.
Never render development invitation tokens in the UI.

## Accessibility

- Every form control has a visible label; required fields use a marker plus the native
  `required` attribute where appropriate.
- Hints and errors are connected through `aria-describedby`.
- Focus-visible states use the emerald focus ring; do not remove outlines without a
  replacement.
- Modals use `role="dialog"`, `aria-modal`, labelled title/description, Escape close,
  focus trapping, and initial focus on the close button.
- Toasts use an aria-live region.
- Status and permission feedback is expressed with text, not color alone.
- Icon-only buttons have accessible labels.
- Dark mode preserves readable contrast across text, borders, status colors, and
  actions.

## Responsive Behavior

Breakpoints:

- **1023px and below** - sidebar becomes a drawer; main content loses the sidebar
  margin; auth switches to a single column.
- **767px and below** - topbar compresses, user copy hides, page padding tightens,
  tables use horizontal overflow wrappers, and card grids collapse.
- **479px and below** - auth cards compact, page-header actions stack full width, the
  topbar theme button hides (theme remains available in the user menu), and workspace
  switcher labels truncate.

Tables and long action rows scroll inside `.ui-table-wrapper` rather than forcing the
whole page wider.

## Verification

From `client/`:

```cmd
npm run build
npm run lint
```

Visual checks should cover light/dark mode, desktop/tablet/mobile widths, the mobile
sidebar drawer, modal focus/keyboard behavior, loading/empty/error states, and direct
navigation to workspace pages. The backend remains unchanged by frontend styling work.
