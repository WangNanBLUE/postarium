# Custom Blog Admin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. This project explicitly requires inline execution without TDD or delegated subagents. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Decap CMS with a custom BLUE FIELD admin that manages the existing Markdown posts and local images.

**Architecture:** Keep Astro's public output static. A loopback-only Node content server owns validated filesystem access, while `/admin` is a custom Astro page whose browser client consumes that API and renders the A+C workbench/editor interface.

**Tech Stack:** Astro 7, TypeScript, native Node HTTP/filesystem APIs, YAML, marked, DOMPurify, CSS, Vitest, Playwright.

---

## File Map

- Create `scripts/admin-content-server.mjs`: loopback HTTP API, Markdown/frontmatter parsing, validation, atomic writes, media operations.
- Replace `src/pages/admin.astro`: semantic workbench/editor shell with accessible dialogs and status regions.
- Create `src/styles/admin.css`: responsive Liquid Glass admin design.
- Create `src/scripts/admin-api.ts`: typed fetch and upload client.
- Create `src/scripts/admin-preview.ts`: sanitized Markdown preview rendering.
- Create `src/scripts/admin.ts`: state, list rendering, editor binding, commands, dirty-state protection.
- Create `tests/admin-content-server.test.ts`: post/media API helper verification after implementation.
- Create `e2e/admin.spec.ts`: real admin CRUD and responsive flow.
- Modify `package.json`, `package-lock.json`: replace Decap with the custom server dependencies and commands.
- Modify `playwright.config.ts`: launch the API alongside Astro preview for e2e.
- Delete `public/admin/config.yml`: remove obsolete Decap configuration.

### Task 1: Content Server Foundation

**Files:**
- Create: `scripts/admin-content-server.mjs`
- Modify: `package.json`
- Modify: `package-lock.json`

- [ ] Install `yaml`, `marked`, and `dompurify`; remove `decap-server`.
- [ ] Export pure helpers `normalizeSlug`, `parsePostFile`, `serializePost`, `validatePost`, and `resolveInside` from the server module.
- [ ] Parse only the first YAML frontmatter block, preserve the Markdown body, and normalize dates to `YYYY-MM-DD`.
- [ ] Validate required strings, allowed type values, `/images/<basename>` paths, optional integer `featuredOrder` from 1 through 32, and safe lowercase slugs matching `[a-z0-9]+(?:-[a-z0-9]+)*`.
- [ ] Implement JSON responses and `GET /api/health`, binding only to `127.0.0.1:8081`.
- [ ] Verify with `node scripts/admin-content-server.mjs` and `curl http://127.0.0.1:8081/api/health`; expect `{"ok":true}`.

### Task 2: Post And Media API

**Files:**
- Modify: `scripts/admin-content-server.mjs`
- Create: `tests/admin-content-server.test.ts`

- [ ] Implement `GET /api/posts` and `GET /api/posts/:slug` using `src/content/posts` as a fixed root.
- [ ] Implement create/update/delete with conflict responses for existing slugs and duplicate sphere order.
- [ ] Write updates through a sibling temporary file and `rename`, deleting the old slug only after the new file is durable.
- [ ] Implement media list, raw binary upload, and deletion under `public/images`; accept PNG, JPEG, and WebP up to 8 MB and refuse deletion while referenced by a post.
- [ ] Add unit tests for parsing/serialization, traversal rejection, invalid fields, and path containment.
- [ ] Run `npm test`; expect all unit tests to pass.

### Task 3: Admin Shell And Visual System

**Files:**
- Replace: `src/pages/admin.astro`
- Create: `src/styles/admin.css`
- Delete: `public/admin/config.yml`

- [ ] Build the persistent brand header, navigation, article list, editor form, preview surface, media dialog, delete confirmation, and live status region using semantic HTML.
- [ ] Apply existing BLUE FIELD tokens, spatial background image, cyan refraction, compact glass controls, coral destructive treatment, and solid reduced-transparency fallbacks.
- [ ] Keep list/editor/preview columns stable at desktop sizes; hide preview below 980px and convert navigation to a horizontal strip below 680px.
- [ ] Ensure every field has a persistent label and all mobile controls are at least 44px.
- [ ] Run `npm run check`; expect zero errors and warnings.

### Task 4: Typed API And Preview

**Files:**
- Create: `src/scripts/admin-api.ts`
- Create: `src/scripts/admin-preview.ts`

- [ ] Define `PostDraft`, `PostSummary`, `MediaAsset`, and `ApiError` at the API boundary.
- [ ] Implement list/read/create/update/delete and media operations against `http://127.0.0.1:8081/api` with response validation and readable failures.
- [ ] Render Markdown through `marked`, sanitize it through DOMPurify, and update title/date/type/cover/alt text without injecting untrusted HTML.
- [ ] Verify the browser bundle with `npm run build`; expect `/admin/index.html` and no Astro diagnostics.

### Task 5: Workbench And Editor Behavior

**Files:**
- Create: `src/scripts/admin.ts`
- Modify: `src/pages/admin.astro`

- [ ] Load and sort posts, then implement text search, type filters, pinned-only filtering, and selection.
- [ ] Bind all editor fields to a single active draft and render preview changes without network requests.
- [ ] Implement new, save, intentional slug rename, delete confirmation, cover selection/upload, and media deletion.
- [ ] Show dirty, saving, saved, and failed states; retain draft data after failures and warn before abandoning unsaved edits.
- [ ] Refresh list metadata after every successful mutation while preserving the active view.
- [ ] Run `npm run build` and manually verify the eight existing posts load at `http://127.0.0.1:4322/admin`.

### Task 6: End-To-End Verification

**Files:**
- Create: `e2e/admin.spec.ts`
- Modify: `playwright.config.ts`

- [ ] Configure Playwright to start the content server and Astro preview together.
- [ ] Add a serial CRUD flow that creates a uniquely named temporary post, edits title and sphere order, reloads it, deletes it, and confirms its Markdown file is gone.
- [ ] Add media upload/delete coverage using a generated fixture and confirm no fixture remains.
- [ ] Add desktop and 390px checks for visible controls, no horizontal overflow, and preview collapse behavior.
- [ ] Run `npm test`, `npm run build`, and `npx playwright test --project=chromium`; expect all tests to pass with no skipped tests.
- [ ] Run `npm audit --audit-level=high`; expect zero high-severity vulnerabilities.
- [ ] Inspect `git diff --check` and `git status --short`; confirm no test post, test image, Decap artifact, or unrelated generated file remains.

### Task 7: Runtime Handoff

**Files:**
- Modify: `package.json`

- [ ] Set `npm run admin` to the custom Node server and keep `npm run dev:admin` as the single command that runs Astro on `4322` plus the content server.
- [ ] Stop the old Decap process, start `npm run dev:admin`, and verify ports `4322` and `8081` plus `/api/health`.
- [ ] Open `/admin`, complete one final list/edit visual check, and leave the working development services running for the user.
