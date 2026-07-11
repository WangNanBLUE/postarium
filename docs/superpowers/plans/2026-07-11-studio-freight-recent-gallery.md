# Studio Freight Recent Gallery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the homepage recent-post list with a full-viewport, randomized Studio Freight-style poster gallery while preserving every other route and interaction.

**Architecture:** Add a dedicated Astro component for semantic server-rendered gallery markup and responsive poster styling. Add a small dependency-free client module that shuffles only tile assignments after load, leaving fixed grid geometry intact. Keep `PostFeed` archive-only and preserve the existing global image fallback.

**Tech Stack:** Astro 7, TypeScript, CSS Grid, Vitest, Playwright

---

### Task 1: Define The Gallery Contract

**Files:**
- Modify: `e2e/routes.spec.ts`
- Modify: `e2e/responsive.spec.ts`
- Modify: `e2e/fallback.spec.ts`

- [ ] **Step 1: Write failing route assertions**

Add assertions that `[data-recent-gallery]` exists, contains 19 links at desktop, includes all eight unique post slugs, exposes the centered `最近更新` heading and `查看全部`, and that `/posts` still contains eight chronological entries.

- [ ] **Step 2: Write failing responsive assertions**

For 1440x900, assert `gridTemplateColumns.split(' ').length === 7`, nineteen visible tiles, and no horizontal overflow. For 390x844, assert two grid columns, fewer than nineteen visible tiles, and no overlap between visible tiles and the centered title block.

- [ ] **Step 3: Write failing fallback assertion**

Abort one local gallery image request, then assert its `[data-gallery-tile]` keeps a non-zero bounding box and receives `data-image-state="fallback"` through the existing fallback script.

- [ ] **Step 4: Verify RED**

Run: `npx playwright test e2e/routes.spec.ts e2e/responsive.spec.ts e2e/fallback.spec.ts --project=chromium`

Expected: FAIL because `[data-recent-gallery]` does not exist.

### Task 2: Build The Server-Rendered Poster

**Files:**
- Create: `src/components/RecentGallery.astro`
- Modify: `src/pages/index.astro`
- Modify: `src/components/PostFeed.astro`

- [ ] **Step 1: Add the focused component API**

Define `RecentGallery.astro` with a `posts` prop containing `slug`, `title`, `date`, `image`, and `imageAlt`. Build a 19-entry tile sequence by cycling the sorted posts, ensuring every post appears once before repetition.

- [ ] **Step 2: Render fixed poster geometry**

Render one `<section data-recent-gallery>` containing a centered heading/action block and an ordered list of nineteen direct article links. Give each tile `data-gallery-tile`, `data-post-slug`, `data-cell`, an article-specific `aria-label`, and stable width/height image attributes.

- [ ] **Step 3: Implement responsive composition**

Use a seven-column, five-row desktop grid with fixed central reserved cells, a four-column tablet composition, and a fixed-height sparse two-column mobile composition. Use square corners, `object-fit: cover`, no metadata overlays, no glass shells, and no nested cards. Hide mobile repetitions with `display: none` so they leave both layout and accessibility traversal.

- [ ] **Step 4: Wire the homepage and simplify PostFeed**

Replace the home `PostFeed` call in `index.astro` with `<RecentGallery posts={recentPosts} />`. Remove the `home` variant and home-only mosaic CSS from `PostFeed.astro`; preserve archive markup, filtering hooks, and styles.

- [ ] **Step 5: Verify GREEN for static behavior**

Run: `npx playwright test e2e/routes.spec.ts e2e/responsive.spec.ts e2e/fallback.spec.ts --project=chromium`

Expected: PASS except the not-yet-implemented shuffle assertion.

### Task 3: Add Stable Randomized Assignment

**Files:**
- Create: `src/scripts/recent-gallery.ts`
- Modify: `src/components/RecentGallery.astro`
- Modify: `e2e/routes.spec.ts`
- Test: `src/lib/recent-gallery.test.ts`
- Create: `src/lib/recent-gallery.ts`

- [ ] **Step 1: Write deterministic shuffle tests**

Test a pure `shuffleAssignments(items, random)` helper with injected random values. Assert it returns all input entries exactly once, changes order for a known random sequence, and does not mutate the input.

- [ ] **Step 2: Verify unit RED**

Run: `npm test -- src/lib/recent-gallery.test.ts`

Expected: FAIL because `shuffleAssignments` is not defined.

- [ ] **Step 3: Implement the pure Fisher-Yates helper**

Create `shuffleAssignments<T>(items: readonly T[], random = Math.random): T[]` using a copied array and an in-place Fisher-Yates pass over the copy. Keep runtime complexity O(n) and add no dependency.

- [ ] **Step 4: Enhance the gallery after load**

In `recent-gallery.ts`, read all tile payloads once, shuffle the payload array, then update each fixed cell's `href`, accessible label, image source/alt, and slug. Set `data-gallery-enhanced="true"` only after all attributes are updated. Do not move DOM nodes or change geometry.

- [ ] **Step 5: Verify reload behavior**

In Playwright, capture cell-to-slug assignments, reload up to three times, and assert at least one assignment differs while the same nineteen cell IDs and bounding-box dimensions remain.

- [ ] **Step 6: Run unit and browser tests**

Run: `npm test && npx playwright test e2e/routes.spec.ts e2e/responsive.spec.ts e2e/fallback.spec.ts --project=chromium`

Expected: all tests PASS.

### Task 4: Visual Verification And Delivery

**Files:**
- Modify: `docs/superpowers/specs/2026-07-10-liquid-glass-3d-blog-design.md`
- Generated: `outputs/blog-preview/**`

- [ ] **Step 1: Capture visual checks**

Capture the full recent section at 1440x900, 1024x768, 390x844, and 360x800. Confirm the desktop reads as a seven-by-five poster with central negative space and the mobile layout remains intentionally sparse.

- [ ] **Step 2: Run the frontend pre-flight**

Verify no text overlap, no horizontal overflow, visible keyboard focus, square image corners, one stable accent color, reduced-motion behavior, local images, and no additional card/glass treatment inside the gallery.

- [ ] **Step 3: Run full verification**

Run: `npm run build && npm test && npx playwright test --project=chromium`

Expected: Astro check/build passes, 22 or more unit tests pass, and all browser tests pass. The known Three.js chunk-size warning may remain.

- [ ] **Step 4: Sync the static deliverable**

Run: `rsync -a --delete dist/ outputs/blog-preview/`

Run: `diff -qr dist outputs/blog-preview`

Expected: no differences.

- [ ] **Step 5: Reload the local preview**

Restart the Astro dev server on `127.0.0.1:4322` only if its compiled scope is stale, then reload the homepage and verify `[data-recent-gallery]` is visible.

### Task 5: Active Article Title Interaction

**Files:**
- Modify: `e2e/routes.spec.ts`
- Modify: `src/components/RecentGallery.astro`
- Modify: `src/scripts/recent-gallery.ts`

- [ ] **Step 1: Write failing hover and focus tests**

At desktop width, hover a unique gallery tile and assert `[data-recent-title]` equals its `data-post-title`; move the pointer outside the gallery tiles and assert the text restores to `最近更新`. Focus the same tile with the keyboard and assert the same title change, then blur it and assert restoration.

- [ ] **Step 2: Verify RED**

Run: `npx playwright test e2e/routes.spec.ts --project=chromium -g "gallery title"`

Expected: FAIL because tiles do not expose `data-post-title` and the center heading is static.

- [ ] **Step 3: Implement stable title state**

Add `data-recent-title` to the heading and `data-post-title` to each tile. In `recent-gallery.ts`, update the heading on `pointerenter` and `focus`, restore it on `pointerleave` and `blur`, and include the title whenever shuffled payloads are reassigned. Do not modify cell placement or DOM order.

- [ ] **Step 4: Add the restrained transition**

Give the heading a stable minimum block size and a short opacity transition. Disable that transition under `prefers-reduced-motion`.

- [ ] **Step 5: Verify interaction and regressions**

Run: `npm run build && npm test && npx playwright test --project=chromium`

Expected: build passes, at least 24 unit tests pass, and all browser tests pass.

### Task 6: Top-Left Archive Action

**Files:**
- Modify: `e2e/routes.spec.ts`
- Modify: `src/components/RecentGallery.astro`

- [ ] **Step 1: Write a failing placement test**

Assert `[data-gallery-action]` contains `查看全部`, sits left of the centered `[data-recent-title]`, and has a top coordinate above the heading at desktop and mobile widths.

- [ ] **Step 2: Verify RED**

Run: `npx playwright test e2e/routes.spec.ts --project=chromium -g "gallery archive action"`

Expected: FAIL because `[data-gallery-action]` does not exist.

- [ ] **Step 3: Separate the action from the title block**

Keep the heading in the central grid area and move `/posts` into an independently positioned top-left action container. Align it to the gallery content inset, keep it below the fixed navigation, and preserve a 44px minimum touch height.

- [ ] **Step 4: Verify all behavior**

Run: `npm run build && npm test && npx playwright test --project=chromium`

Expected: build passes, at least 24 unit tests pass, and all browser tests pass.

### Task 7: Active Article Background

**Files:**
- Modify: `e2e/routes.spec.ts`
- Modify: `src/components/RecentGallery.astro`
- Modify: `src/scripts/recent-gallery.ts`

- [ ] **Step 1: Write a failing background-state test**

Hover and focus a gallery tile, then assert `[data-recent-gallery]` exposes that tile's image URL as its active background and `data-background-active="true"`. Move outside or blur and assert the active state is removed.

- [ ] **Step 2: Verify RED**

Run: `npx playwright test e2e/routes.spec.ts --project=chromium -g "gallery background"`

Expected: FAIL because the gallery does not expose an active background state.

- [ ] **Step 3: Implement the background layers**

Add two non-interactive background layers and a dark contrast veil behind the grid content. Include image source in each shuffled tile payload. When active state changes, update the inactive layer, crossfade it into view, and publish the active source on the gallery dataset without changing grid geometry.

- [ ] **Step 4: Restore and reduce motion**

When no tile is hovered or focused, fade both image layers out to the solid poster color. Under `prefers-reduced-motion`, switch opacity immediately.

- [ ] **Step 5: Verify all behavior**

Run: `npm run build && npm test && npx playwright test --project=chromium`

Expected: build passes, at least 24 unit tests pass, and all browser tests pass.
