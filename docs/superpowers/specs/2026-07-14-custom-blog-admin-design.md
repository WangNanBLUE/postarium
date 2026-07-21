# BLUE FIELD Custom Blog Admin Design

**Date:** 2026-07-14
**Status:** Approved direction, pending implementation

## Goal

Replace the generic Decap CMS interface with a custom local blog administration experience that shares the public site's dark spatial background, cyan light, and Liquid Glass material language.

The admin must support creating, editing, deleting, and ordering posts on the homepage 3D sphere while preserving the current Markdown content model and static public site.

## Scope

### Included

- A custom `/admin` interface.
- Post listing, search, type filtering, and 3D sphere order visibility.
- Create, edit, save, and delete actions.
- Cover upload and selection from the local media directory.
- Markdown editing with a live article preview.
- Responsive desktop and mobile layouts.
- A local content API that reads and writes the existing Markdown and image files.
- Clear pending, success, validation, and failure states.

### Excluded

- User accounts and remote authentication.
- A database or migration away from Markdown.
- Git commits, pushes, or hosted publishing automation.
- Rich-text block editing beyond a Markdown textarea and small formatting helpers.
- Changes to public blog routes, the 3D sphere interaction, or article presentation.

## Design Direction

The selected direction combines two approved concepts:

- **A, Spatial editorial workbench:** persistent glass navigation and an efficient article management list.
- **C, Immersive split editor:** post fields and Markdown editing beside a live article preview.

The admin uses the existing site tokens: near-black spatial backgrounds, cyan primary light, restrained coral for destructive actions, thin refractive borders, and blurred translucent surfaces. It remains a work interface, so controls are compact and predictable rather than decorative.

## Information Architecture

### Article Workbench

The default admin view contains:

- Persistent navigation for all posts, sphere-pinned posts, media, and return to the public site.
- Search by title and description.
- Filters for `essay`, `project`, and `moment`.
- A sortable list showing title, date, type, cover, and `featuredOrder`.
- Commands for creating a post, opening an existing post, and deleting with confirmation.

### Split Editor

The editor contains:

- Title, description, publication date, type, cover, cover alt text, sphere order, and Markdown body.
- Fixed save and delete commands.
- A live preview that approximates the public article typography and image treatment.
- A clear dirty-state indicator and navigation warning when unsaved edits exist.

On viewports below 980px, the preview is hidden by default and can be opened explicitly. On narrow mobile screens, navigation becomes a horizontal command strip and fields use one column.

## Content Architecture

Markdown remains the source of truth:

```text
src/content/posts/<slug>.md
public/images/<filename>
```

The existing frontmatter contract remains unchanged:

```yaml
title: string
description: string
date: YYYY-MM-DD
type: essay | project | moment
image: /images/<filename>
imageAlt: string
featuredOrder: optional integer from 1 to 32
```

The API rejects duplicate slugs, invalid dates, unsupported types, image paths outside `/images/`, and sphere orders outside 1 through 32. A duplicate `featuredOrder` is reported before saving so the user can resolve it deliberately.

## Local Content API

A dedicated Node process binds to `127.0.0.1` and exposes only the operations required by the admin:

- `GET /api/posts`: list post summaries.
- `GET /api/posts/:slug`: read one complete post.
- `POST /api/posts`: create a post.
- `PUT /api/posts/:slug`: update a post, including an intentional slug rename.
- `DELETE /api/posts/:slug`: delete a post after UI confirmation.
- `GET /api/media`: list available images.
- `POST /api/media`: upload an image with type and size validation.
- `DELETE /api/media/:filename`: remove an image that is not referenced by a post.

All filesystem paths are resolved against fixed content and media roots. Slugs and filenames are reduced to safe basename values. Markdown writes use a temporary file followed by rename so an interrupted save does not truncate an existing article.

The API is a local authoring service, not a production write API. The public site remains statically generated.

## Client Behavior

The `/admin` page loads the post list from the local API. The UI keeps a single in-memory draft for the active post and derives preview content from that draft.

Save behavior:

1. Validate required fields in the browser.
2. Send the draft to the local API.
3. Replace the in-memory draft with the normalized server response.
4. Refresh list metadata and display a saved timestamp.

Failed saves do not clear or navigate away from the draft. Deletion requires an explicit confirmation that includes the post title. Image upload errors identify unsupported type, excessive size, or filename conflict.

## Accessibility And Motion

- Every field has a persistent label and validation message.
- Keyboard focus remains visible against glass surfaces.
- Destructive actions use text and icon treatment, not color alone.
- Touch targets are at least 44px on mobile.
- Motion communicates page and save state changes only.
- Reduced-motion and reduced-transparency preferences receive static, solid fallbacks.

## Verification

Implementation verification will cover:

- Building the static site with the new admin page.
- Listing the eight existing posts.
- Creating, editing, renaming, and deleting a temporary post without leaving test content.
- Uploading and removing a temporary image without touching existing media.
- Rejecting invalid slugs, traversal paths, invalid frontmatter, and duplicate sphere order.
- Confirming the public article list and 3D sphere consume a saved post correctly.
- Desktop and mobile visual checks for list and editor layouts.
- Existing unit and Chromium end-to-end suites.

The user explicitly requested direct implementation without TDD. Verification is performed after implementation rather than through a red-green-refactor workflow.

## Success Criteria

- The admin no longer displays Decap branding or default styling.
- Its visual language clearly belongs to the existing BLUE FIELD site.
- All common post operations work from the interface.
- Existing Markdown posts remain readable and unchanged until explicitly edited.
- Saved content passes the existing Astro content schema and appears on the public site after rebuild.
- No database, remote service, or production authentication is introduced.
