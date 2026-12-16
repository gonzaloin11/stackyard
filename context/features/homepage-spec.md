# Homepage

## Overview

Turn the static mockup in `prototypes/homepage/` (`index.html`, `styles.css`, `script.js`) into the app's real homepage at `/`, replacing the placeholder `<h1>Devstash</h1>` in `src/app/page.tsx`. Same sections, copy, colors and motion as the mockup, rebuilt with the app's stack. The prototype folder stays as the design reference; nothing imports it.

## Requirements

### Structure

- `src/app/page.tsx` stays a thin server component that composes the sections; page `metadata` (title, description) from the mockup's `<head>`
- One component per section in `src/components/home/`: `HomeNav`, `Hero`, `ChaosPanel`, `DashboardPreview`, `Features`, `AiSection`, `Pricing`, `CallToAction`, `HomeFooter`
- Server components by default. Client components only where the mockup has JS:
  - `ChaosPanel` icons: `requestAnimationFrame` drift, wall bounce, tilt and scale pulse, cursor repel; paused off screen (`IntersectionObserver`) and in hidden tabs; static under `prefers-reduced-motion`; listeners, observers and the frame loop cleaned up on unmount
  - `HomeNav` opacity: becomes opaque past 12 px of scroll (passive listener, cleaned up)
  - `BillingToggle` in Pricing: Monthly / Yearly switch, swaps $8 / month for $72 / year ("$6 a month, billed yearly. You save $24."); only the toggle and the Pro price are client, the plan cards stay server
  - `Reveal` wrapper: fades children in once on scroll (`IntersectionObserver`); content stays visible without JS and under reduced motion
- Keep client components small and leaf-level; pass static content in as props or children

### Styling

- Tailwind classes and shadcn `Button` (`buttonVariants` on links, as `Pagination` does) and `Badge`; no port of `styles.css` and no inline `style` except the CSS variables the animation must set per frame
- Type colors from the existing `@theme` tokens and `ITEM_TYPE_META` (`textClass`, `bgClass`, icon, label); the mini dashboard sidebar maps `SYSTEM_TYPE_SLUGS` instead of hard-coding the list
- Blue (`snippet`) as the single brand accent, as in the mockup; type colors only where they label a type
- Keyframes the page needs (arrow pulse, tag pop-in, reveal) go in `globals.css` as `@theme` animations, not a new CSS file
- Geist and Geist Mono already load in `src/app/layout.tsx`; drop the mockup's Google Fonts link
- Icons from `lucide-react` (feature cards reuse the type icons). Chaos tiles keep simple drawn marks, no brand logos

### Content and DRY

- Section data as typed constants in `src/lib/constants/home.ts`: feature cards (title, text, type slug), chaos tools (label, icon), mini dashboard cards, AI checklist, plan features, footer columns. Components map over them
- Pricing numbers (`$8`, `$72`, free limits 50 items and 3 collections) come from one constant; the free limits reuse `FREE_LIMITS` if it exists by then, otherwise live in that file
- Footer year from `new Date().getFullYear()` rendered on the server inside the footer (check it doesn't trip Cache Components' "unstable value" error; if it does, read it in a tiny client component)

### Links

| Element | Target |
| ------- | ------ |
| Logo (nav, footer) | `/` (top of page) |
| Features, Pricing (nav, footer) | `#features`, `#pricing` with smooth scroll and `scroll-mt` for the fixed nav |
| Sign in | `/sign-in` |
| Get started, Start your stash free, Start free, Create your stash, Create account | `/register` |
| Go Pro | `/register` until Stripe Checkout exists (roadmap step 15) |
| See what it stores | `#features` |
| Reset password (footer) | `/forgot-password` |
| Privacy, Terms | removed: no pages exist |

- Use `next/link` for routes, plain `<a>` for in-page anchors
- Signed-in visitors: the nav shows "Open dashboard" (`/dashboard`) instead of Sign in / Get started. Read the session with `getSession()` inside `<Suspense>` (fallback: the signed-out buttons' size, empty), so the rest of the page stays static

### Accessibility and responsive

- Skip link to `#main`, one `h1`, section headings tied with `aria-labelledby`, decorative mockups `aria-hidden`
- Billing toggle buttons use `aria-pressed`; the Pro price region is `aria-live="polite"`
- The AI demo's Accept all / Dismiss are decorative (`tabIndex={-1}` or plain spans), not working buttons
- Mobile: hero panels stack, arrow rotates to point down, grids go to one column, nav hides the anchor links; no horizontal overflow at 390 px

## Out of scope

- Real Stripe checkout, AI features, legal pages
- Redirecting signed-in users away from `/`
- Unit tests: no new action, utility with logic or route handler (constants only). If a helper with logic appears (e.g. a price formatter), it gets a test

## Verify

- `npm run build`, lint and types clean; `/` stays static or partial prerender
- Playwright: every link and button reaches the table's target, anchors scroll under the nav, billing toggle swaps prices, icons move and dodge the cursor, reduced motion stops them, nav turns opaque, 390 px iframe has no overflow, no console errors
- Signed in, the nav shows "Open dashboard"
