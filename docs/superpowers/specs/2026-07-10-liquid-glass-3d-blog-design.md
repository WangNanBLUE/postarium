# Liquid Glass 3D Personal Blog Design

## Goal

Build a content-first personal blog that mixes technical writing, projects, and life notes. The home page uses the approved A+B direction: a readable foreground article inside a real 3D content corridor, with additional posts placed along the Z axis. Liquid glass is reserved for navigation, search, and camera controls.

## Scope

- Static, production-ready blog frontend with replaceable sample content.
- Home page with the approved Three.js depth effect.
- Archive with filters for essays, projects, and moments.
- Static article pages with comfortable long-form typography.
- About page and functional search overlay.
- Responsive behavior, keyboard support, reduced-motion behavior, and WebGL fallback.

No CMS, authentication, comments, database, analytics, or deployment integration is included in this version.

## Information Architecture

- `/`: 3D featured-post corridor followed by a recent-content feed.
- `/posts`: searchable and filterable archive.
- `/posts/[slug]`: static article detail pages.
- `/about`: short profile, focus areas, and contact links.

Content types share one chronological collection. A `type` field distinguishes essays, projects, and moments without splitting the reading experience into separate products.

## Technical Architecture

Use Astro for static generation and Markdown content collections. This gives article pages real URLs, minimal client JavaScript, and strong SEO. Only the home-page spatial scene and search overlay hydrate in the browser.

The 3D home scene uses Three.js with a WebGL layer for the corridor, fog, and depth guides, plus `CSS3DRenderer` for semantic HTML article planes. The renderer caps device pixel ratio, pauses when the document is hidden, and keeps the active article data in ordinary DOM markup.

## Visual System

- Near-black neutral background with cyan and coral accents; imagery carries the wider palette.
- Full-bleed 3D scene rather than a framed preview card.
- Moderate 8-12px radii for article planes and glass controls; pills only for compact commands or filters.
- Real photographs reveal article subject matter.
- Liquid glass uses restrained translucency, edge highlights, blur, and saturation. It does not become the default surface for every section.
- Article pages switch to a quiet, high-contrast reading surface with a 65-72 character line length.

## 3D Interaction

The initial view shows one large foreground article, one partially occluded middle article, and smaller distant planes. A floor grid and repeated corridor frames converge on a visible vanishing point.

- Pointer movement adds a small lateral camera offset.
- Arrow buttons, keyboard arrows, card clicks, and touch swipes move the camera to the previous or next depth plane.
- Camera movement uses exponential easing with no bounce.
- Reduced-motion mode removes pointer parallax and uses an immediate focus change.
- Small screens retain depth and camera navigation but use tighter framing and fewer simultaneous planes.

## Content And Search

Markdown frontmatter contains title, description, date, type, image, image alt text, reading time, and featured order. Build-time validation rejects incomplete entries.

Search runs locally over a compact JSON index containing only titles, descriptions, types, dates, and URLs. Filtering and ranking are deterministic; no model or remote service is involved.

## Failure Handling

- If WebGL or module loading fails, the home page displays the same featured posts as a layered static editorial layout.
- Images reserve space and use a local visual fallback so failed requests do not collapse the layout.
- Search returns an explicit empty state and never hides the archive itself.
- Interactive controls remain real buttons and links when JavaScript is unavailable.

## Verification

- Content schema, sorting, filtering, and search ranking tests encode the chronological mixed-content intent.
- Browser tests cover keyboard navigation, search, archive filters, article routing, reduced motion, and mobile layout.
- Desktop and mobile screenshots verify no overlap or overflow.
- Canvas pixel sampling verifies the WebGL scene is nonblank, while DOM checks verify every article remains accessible.
- `astro check` and a production build must pass with no skipped tests.

## Success Criteria

1. The first viewport clearly prioritizes a readable featured article while showing unmistakable Z-axis depth.
2. Moving between posts visibly advances the camera through the content corridor.
3. All primary content remains usable without WebGL animation.
4. Archive, search, article, and about flows work on desktop and mobile.
5. The production build passes automated checks and visual verification without hidden failures.
