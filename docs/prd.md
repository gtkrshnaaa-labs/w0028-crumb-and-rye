# Product Requirements Document: Crumb & Rye Bakery

- Repository: `w0028-crumb-and-rye`
- Concept: Neighborhood sourdough bakery and pastry counter
- Owner: gtkrshnaaa
- Status: Implemented (v1)
- Design direction: Hand-painted bakery sign with butter yellow canvas, tomato red, cream, chunky slab serif, and checker accents

## 1. Product Summary
Crumb & Rye is a design stock neighborhood bakery site with a bake catalogue, bake times, visit details, bakery journal, and bread basket tray.

## 2. Goals
- Present bakes with flour, ferment, weight, and keeping notes.
- Show the daily bake rhythm and collection details.
- Support a bread basket, saved favourites, and quick look.
- Create a warm, hand-painted bakery identity with real appetite.

## 3. Non-Goals
- No user accounts, payments, or backend service in v1.
- No third-party booking, ticketing, or e-commerce API integrations.

## 4. Target Audience
Neighborhood regulars, weekend breakfast hunters, and visitors looking for slow-fermented bread and pastry.

## 5. Brand and Visual Direction
Butter yellow and cream paper, tomato red bands, ink outlines, Fraunces display serif with DM Sans body copy, checker borders, stamp badges, and generous round shapes. This repository ships a bespoke `src/styles/site.css` with no shared stock template stylesheet.

## 6. Routes and Information Architecture
| Route | Purpose |
| --- | --- |
| `index.html` | Home with hero, featured items, story band, journal preview, and visit call to action |
| `pages/bakes.html` | Daily bake list catalog with search, filters, and basket |
| `pages/bakes/<slug>.html` | Eight detail pages with facts, notes, and related items |
| `pages/journal.html` | Journal index |
| `pages/journal/<slug>.html` | Four full journal articles |
| `pages/hours.html` | Bake Times |
| `pages/visit.html` | Visit |

## 7. Content Model
- Catalog item: id, name, category, price, unit, badge, short copy, description, notes, story, four fact pairs (Flour, Ferment, Weight, Best eaten), three detail sections, tint, and Three.js model metadata.

## 8. MVP Features
- Home, catalog, eight detail pages, journal index and four articles, and 2 info pages.
- Live search, category filters, empty state reset, quick look modal with focus trap, favorites, and persistent bread basket drawer.
- Eight procedural Three.js renders screenshotted through headless Chromium and optimized to 720px PNGs.
- Automated Playwright coverage and sealed 100/100 visual verification evidence.

## 9. Interaction and State
- Storage prefix: `crumb-and-rye` for favorites and bread basket state in localStorage.
- Modal and drawer trap focus, close on Escape, and restore focus on close.

## 10. Accessibility and Performance
- Semantic landmarks, skip link, visible focus rings, live status region, and zero automated axe violations.
- Images use intrinsic dimensions, lazy loading below the fold, and compressed optimized PNG renders.

## 11. Technical Constraints
- Static HTML, modular CSS, and classic deferred JavaScript through `window.CrumbRyeApp`.
- Works from `file://` and from an unprivileged nginx container with dynamic 50% host resource caps.
- Pinned dependencies: `@axe-core/playwright` 4.14.1, `@playwright/test` 1.65.2, `three` 0.187.0.

## 12. Implementation Status
All PRD routes, data models, interactions, Three.js item renders, automated checks, and sealed verification evidence are implemented in v1. Verification package: `tests/verifications/tasks/task-002-crumb-and-rye/VERIFICATION.md`.
