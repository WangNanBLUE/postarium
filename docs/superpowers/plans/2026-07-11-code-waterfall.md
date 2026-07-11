# TypeScript Code Waterfall Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the punctuation-only 3D scene stream with a performant, syntax-highlighted TypeScript code waterfall.

**Architecture:** Generate deterministic token columns in `DepthScene.astro` from a typed token pool and render each fragment as a semantic-free syntax span. Reuse the existing CSS transform animation and responsive visibility rules, changing no Three.js runtime behavior.

**Tech Stack:** Astro 7, TypeScript, CSS animations, Playwright

---

### Task 1: Define The Code Stream Contract

**Files:**
- Modify: `e2e/depth.spec.ts`
- Modify: `e2e/responsive.spec.ts`

- [ ] **Step 1: Write failing content assertions**

Assert the stream renders twenty `[data-code-column]` elements, contains representative fragments `const`, `await`, `map()`, `null`, and `// state`, and no longer uses punctuation-only column text.

- [ ] **Step 2: Write failing syntax assertions**

Assert keyword, function, literal, and comment token classes all exist and expose at least four distinct computed colors.

- [ ] **Step 3: Write failing responsive assertions**

At 390px, assert exactly ten code columns remain visible. Under reduced motion, assert the computed animation name is `none`.

- [ ] **Step 4: Verify RED**

Run: `npx playwright test e2e/depth.spec.ts e2e/responsive.spec.ts --project=chromium -g "code waterfall"`

Expected: FAIL because code-column and syntax-token contracts do not exist.

### Task 2: Render Deterministic TypeScript Tokens

**Files:**
- Modify: `src/components/DepthScene.astro`

- [ ] **Step 1: Define the typed token pool**

Create token objects with `text` and `kind` fields covering keywords, functions, properties, literals, strings, comments, and operators. Keep fragments short enough for narrow vertical columns.

- [ ] **Step 2: Build twenty deterministic columns**

Generate twenty columns with eighteen tokens each using index arithmetic over the token pool. Preserve deterministic horizontal position, duration, negative delay, and opacity variation.

- [ ] **Step 3: Render syntax spans**

Replace newline-joined glyph text with block token spans carrying `data-code-token` and `data-token-kind`. Keep the stream `aria-hidden` and non-interactive.

- [ ] **Step 4: Verify content tests**

Run: `npx playwright test e2e/depth.spec.ts --project=chromium -g "code waterfall"`

Expected: content and DOM contract assertions pass.

### Task 3: Style And Verify The Waterfall

**Files:**
- Modify: `src/styles/depth-scene.css`
- Modify: `docs/superpowers/specs/2026-07-10-liquid-glass-3d-blog-design.md`

- [ ] **Step 1: Update column geometry**

Give columns content-driven widths, compact monospaced type, and token line spacing. Retain transform-only animation, mask, and z-index placement.

- [ ] **Step 2: Add restrained syntax colors**

Map keyword/value, function/property, literal/string, and comment/operator groups to distinct low-luminance palette colors while preserving readable article cards.

- [ ] **Step 3: Implement responsive and reduced-motion behavior**

Hide every even desktop column below 768px, leaving ten visible. Set animation to `none` under `prefers-reduced-motion`.

- [ ] **Step 4: Run visual checks**

Capture the 3D scene at 1440x900 and 390x844. Confirm fragments read as code, columns do not form a solid wall, and article cards remain dominant.

- [ ] **Step 5: Run full verification and sync output**

Run: `npm run build && npm test && npx playwright test --project=chromium`

Run: `rsync -a --delete dist/ outputs/blog-preview/ && diff -qr dist outputs/blog-preview/`

Expected: build passes, at least 24 unit tests pass, all browser tests pass, and static output matches `dist`.

### Task 4: Convert The Stream To Binary-Only Data

**Files:**
- Modify: `e2e/depth.spec.ts`
- Modify: `src/components/DepthScene.astro`
- Modify: `src/styles/depth-scene.css`

- [ ] **Step 1: Replace the content contract**

Assert every `[data-code-token]` text matches `^[01]+$`, at least four different token lengths are present, and no former TypeScript keyword remains.

- [ ] **Step 2: Verify RED**

Run: `npx playwright test e2e/depth.spec.ts --project=chromium -g "binary waterfall"`

Expected: FAIL because the current stream contains TypeScript words and punctuation.

- [ ] **Step 3: Implement deterministic binary groups**

Replace the lexical token pool with varied binary groups from one to sixteen digits. Keep twenty columns, eighteen groups per column, current timing, negative delays, positions, and mobile visibility behavior.

- [ ] **Step 4: Simplify color classes**

Replace syntax kinds with two alternating binary tones using restrained cyan and green. Preserve existing column opacity and reduced-motion rules.

- [ ] **Step 5: Verify all behavior**

Run: `npm run build && npm test && npx playwright test --project=chromium`

Expected: build passes, at least 24 unit tests pass, and all browser tests pass.

### Task 5: Make Every Binary Stream Strictly Vertical

**Files:**
- Modify: `e2e/depth.spec.ts`
- Modify: `src/components/DepthScene.astro`
- Modify: `src/styles/depth-scene.css`

- [ ] **Step 1: Tighten the binary contract**

Assert every token matches `^[01]$`, every column contains forty-four tokens, and every computed column width is no more than 16px.

- [ ] **Step 2: Verify RED**

Run: `npx playwright test e2e/depth.spec.ts --project=chromium -g "binary waterfall"`

Expected: FAIL because the current pool includes horizontal multi-bit groups.

- [ ] **Step 3: Generate vertical bit sequences**

Generate forty-four deterministic single-bit tokens per column. Set one alternating tone on each column and remove token-level binary group classes.

- [ ] **Step 4: Enforce one-character geometry**

Set stream width to `1ch`, center each bit, and retain the full-viewport downward animation, twenty desktop columns, ten mobile columns, and reduced-motion behavior.

- [ ] **Step 5: Verify all behavior**

Run: `npm run build && npm test && npx playwright test --project=chromium`

Expected: build passes, at least 24 unit tests pass, and all browser tests pass.
