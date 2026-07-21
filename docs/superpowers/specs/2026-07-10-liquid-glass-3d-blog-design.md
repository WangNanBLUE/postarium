# Liquid Glass 3D Personal Blog Design

## Goal

Build a content-first personal blog that mixes technical writing, projects, and life notes. The home page uses the approved A+B direction: articles distributed over an invisible, freely rotatable 3D sphere. Liquid glass forms shared system chrome across navigation, search, filters, spatial copy lenses, and compact reading commands while prose remains matte.

The sphere remains invisible: its depth is communicated by article orientation, scale, opacity, overlap, a dark floor grid, cyan edge light, and restrained glass controls. Wider viewports expand the sphere rather than flattening it into a card row.

## Scope

- Static, production-ready blog frontend using the `BLUE•FIELD` demo identity and replaceable Chinese sample content.
- Home page with the approved Three.js depth effect.
- Archive with filters for essays, projects, and moments.
- Static article pages with comfortable long-form typography.
- About page and functional search overlay.
- Responsive behavior, keyboard support, reduced-motion behavior, and WebGL fallback.

No CMS, authentication, comments, database, analytics, or deployment integration is included in this version.

The demo ships with eight complete sample articles, an about profile, and non-personal example links. Identity, copy, links, and content are centralized so they can be replaced without changing page components. Images are downloaded into the project from sources that permit reuse, credited in the repository, and never depend on runtime hotlinking.

## Information Architecture

- `/`: 3D featured-post sphere followed by a recent-content feed.
- `/posts`: searchable and filterable archive.
- `/posts/[slug]`: static article detail pages.
- `/about`: short profile, focus areas, and contact links.

Content types share one chronological collection. A `type` field distinguishes essays, projects, and moments without splitting the reading experience into separate products.

## Technical Architecture

Use Astro for static generation and Markdown content collections. This gives article pages real URLs, minimal client JavaScript, and static title, description, canonical, and Open Graph metadata. Only the home-page spatial scene and search overlay hydrate in the browser.

The 3D home scene uses Three.js with a WebGL layer for fog and depth guides, plus `CSS3DRenderer` for semantic HTML article planes. The same featured-post markup is server-rendered first and then enhanced in place. The renderer caps device pixel ratio at 1.5, runs continuously only while the sphere is auto-rotating, stops when focused or when the document is hidden, and keeps article data in ordinary DOM markup.

## Visual System

- Near-black neutral background with cyan and coral accents; imagery carries the wider palette.
- Full-bleed 3D scene rather than a framed preview card.
- Moderate 8-12px radii for article planes and glass controls; pills only for compact commands or filters.
- Real photographs reveal article subject matter.
- Liquid glass uses layered translucency, directional edge highlights, blur, saturation, and pressed control states across every route. Feed entries and long-form prose remain unboxed; photography receives only a refractive rim.
- Article pages switch to a quiet, high-contrast reading surface with a 65-72 character line length.

## 3D Interaction

The initial view places eight articles at the normalized vertices of a sphere-inscribed cube, giving every article the same nearest-neighbor angular distance. The sphere radius is 550 spatial units on desktop and 300 on mobile. Sphere-mode cards scale to 0.64 front and 0.42 back on desktop, and 0.62 front and 0.32 back on mobile; focus-mode cards retain their larger reading sizes. All eight remain visible through the transparent sphere: four front cards carry the primary contrast, while four back cards face the viewer through the sphere at reduced scale and opacity and do not accept pointer input until they rotate forward. A 640-point golden-angle particle shell traces the otherwise invisible sphere with muted warm-white, pale-gold, coral, rose, lilac, and mint radial glows. Each source uses a compact bright core plus a larger low-opacity halo, both sharing the same geometry and color data. This palette separates the stars from the cyan character stream. The sphere auto-rotates around the Y axis at 0.10 radians per second. Pressing within the scene pauses auto-rotation, and releasing resumes it. Dragging adds direct rotation. A first article click centers and flattens that article while the remaining seven spread into a staggered radial ring; the particle shell dims and auto-rotation pauses so the focused content remains dominant. Clicking a ring article retargets the focus. Clicking the selected article again opens its detail page, while clicking outside the articles restores the sphere and auto-rotation.

The backdrop stream uses thirty-six deterministic one-character binary columns with restrained cyan and green tones. Eighteen columns remain on mobile. Columns traverse the full viewport with transform-only motion and become a static binary texture when reduced motion is requested.

- Pointer movement adds a small lateral camera offset.
- Arrow buttons, keyboard arrows, and touch swipes move the camera to the previous or next depth plane. Clicking an inactive plane focuses it; the active plane exposes a normal `Read article` link that opens its static article URL.
- Camera and article-plane transforms use frame-rate-independent exponential damping with no bounce. A second command during motion retargets the current intermediate state instead of snapping or restarting.
- Reduced-motion mode removes pointer parallax and uses an immediate focus change.
- Small screens retain depth and camera navigation but use tighter framing and fewer simultaneous planes.

Arrow-key navigation is disabled while an input, textarea, select, or dialog owns focus. A horizontal swipe must exceed 48px before changing planes. The search dialog traps focus, closes on Escape, and restores focus to the search button.

## Content And Search

Markdown frontmatter contains title, description, date, type, image, and image alt text. `featuredOrder` is optional; positive values make an entry eligible for the 3D home scene and sort ascending. The archive sorts by date descending, then slug ascending. Reading time is derived at build time. Build-time validation rejects incomplete entries.

Search runs locally over a compact JSON index containing only titles, descriptions, types, dates, and URLs. Queries are Unicode-normalized and case-folded. Exact title matches rank first, then title prefixes, title substrings, and description substrings; ties sort by date descending and slug ascending. Type filters apply before ranking. No model or remote service is involved.

## Failure Handling

- If WebGL or module loading fails, the already server-rendered featured posts remain visible as a layered static editorial layout.
- Images reserve space and use a local visual fallback so failed requests do not collapse the layout.
- Search returns an explicit empty state and never hides the archive itself. Without JavaScript, the search control is hidden and its adjacent archive link remains available.
- Interactive controls remain real buttons and links when JavaScript is unavailable.

## Performance Boundaries

- Render no more than eight simultaneous article planes and cap DPR at 1.5.
- Run `requestAnimationFrame` only while auto-rotation or a layout transition is active; stop it in focus mode once settled and whenever the tab is hidden.
- Keep the initial compressed image payload below 1.5MB; each featured image stays below 280KB with fixed dimensions.
- Support the current and previous major Safari and Chromium releases. If a device cannot sustain the scene, reduce DPR to 1 and disable pointer parallax before falling back to the static layout.

## Verification

- Content schema, sorting, filtering, and search ranking tests encode the chronological mixed-content intent.
- Browser tests cover inactive-card focus versus active-card navigation, keyboard navigation outside form controls, 48px touch swipe, search focus management, archive filters, article routing, and reduced motion.
- Browser tests force WebGL/module failure, failed images, and hidden-tab state to verify the static fallback and renderer pause contract.
- Screenshots at 1440x900, 1024x768, 390x844, and 360x800 verify no overlap or overflow and preserve at least two visible depth planes on small screens.
- Canvas pixel sampling verifies the WebGL scene is nonblank; camera-position assertions verify depth navigation, while DOM checks verify every article remains accessible.
- `astro check` and a production build must pass with no skipped tests.

## Success Criteria

1. The first viewport clearly prioritizes a readable featured article while showing unmistakable Z-axis depth.
2. Dragging rotates the article sphere, and focus changes spread surrounding cards with a ripple-like transition.
3. All primary content remains usable without WebGL animation.
4. Archive, search, article, and about flows work on desktop and mobile.
5. The production build passes automated checks and visual verification without hidden failures.
## Recent posts poster gallery

The home-only recent section closely adapts Studio Freight's full-screen poster composition. Nineteen square-cornered image links occupy fixed cells in a seven-by-five desktop grid around a centered title and deliberate negative space. Article assignments shuffle after load without moving cells or changing geometry. Tablet and mobile layouts reduce the visible repetitions, with mobile using a sparse two-column poster. The archive remains the complete readable chronological index.
