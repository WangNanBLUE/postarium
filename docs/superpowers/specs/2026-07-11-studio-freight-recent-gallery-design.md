# Studio Freight Recent Gallery Design

## Scope

Replace only the homepage `最近更新` section with a full-screen editorial poster gallery inspired by Studio Freight. Preserve the existing 3D article sphere, Liquid Glass navigation, archive, article pages, URLs, and content model.

## Visual Structure

The section occupies one desktop viewport and behaves as a self-contained poster canvas. A seven-column by five-row grid uses equal image cells and a 12px-equivalent responsive gap. Nineteen image tiles occupy deliberate cells around a large central negative-space area. The center contains only the dynamic `最近更新` heading. A restrained `查看全部` link sits at the gallery's top-left content inset, below the fixed site navigation.

Tiles have square corners, no glass shell, no metadata overlay, and no card treatment. Existing local article images fill each cell with `object-fit: cover`. Eight articles repeat across the nineteen cells with varied crop positions so repeated sources do not look identical.

## Placement And Randomization

The available cells and central reserved area are fixed. On each page load, client-side code shuffles the article-to-cell assignment while preserving the composition's negative space. Every tile remains a direct link to its article. The server-rendered order is complete and usable before JavaScript; enhancement changes placement only.

Randomization must not change element dimensions or create layout shift. The grid is fully sized before images load. Failed images retain their cell dimensions and use the existing image fallback behavior.

## Interaction

Hover and keyboard focus apply a restrained image scale and contrast change. While a tile is hovered or focused, the center heading changes from `最近更新` to that tile's article title. Moving directly to another tile replaces the heading with the new article title. Leaving the tiles or removing keyboard focus restores `最近更新`.

The gallery background changes to the active tile's article image at the same time. It uses `cover` sizing beneath a dark contrast veil, preserving title and archive-action legibility. Moving to another tile crossfades to its image. Leaving all tiles or removing keyboard focus restores the solid dark poster background.

The heading occupies stable dimensions so title changes never move the grid. Text and background use short opacity transitions; reduced-motion users receive immediate replacements. Every repeated tile carries an article-specific accessible name. Keyboard focus is visible, and touch targets use the full image cell.

Reduced-motion users receive no scaling or animated rearrangement. The gallery does not introduce scroll listeners, drag behavior, or additional runtime dependencies.

## Responsive Behavior

At desktop widths, the section uses the complete seven-by-five poster. At tablet widths, it uses a four-column composition with fewer visible repetitions while retaining central negative space.

At mobile widths, the section becomes a sparse fixed-height two-column poster. It shows only a small subset of tiles around a centered title, matching Studio Freight's mobile restraint rather than shrinking the desktop layout. Hidden repetitions are removed from layout and accessibility traversal. The section must not overflow horizontally.

The `查看全部` action remains at the gallery's top-left inset on mobile and keeps a minimum 44px touch height without occupying a poster grid cell.

## Content And Navigation

The gallery represents all eight current posts, with the newest posts receiving more repetitions. `查看全部` links to `/posts`. The archive remains the canonical readable chronological index and continues to show every post once.

## Verification

- Homepage renders one poster gallery and nineteen desktop tiles.
- The desktop layout reserves a central title area and uses seven columns.
- Each of the eight articles appears at least once among the tile links.
- Reloading changes tile-to-cell assignment without changing the grid geometry.
- Hover and keyboard focus show the active article title; leaving restores `最近更新`.
- Hover and keyboard focus show the active article image behind the poster; leaving restores the dark background.
- Mobile shows the sparse two-column version with no overflow or overlap.
- Archive still renders all eight posts in chronological order.
- Reduced motion disables gallery transitions.
- Build, unit tests, and Chromium browser tests pass.
