# Binary Code Waterfall Design

## Scope

Replace only the decorative character stream behind the homepage 3D article sphere. Preserve the sphere geometry, article cards, particles, rotation, focus ripple, controls, and recent-post gallery.

## Content

The stream uses only binary digits. Its deterministic token pool contains varied groups such as `0`, `1`, `01`, `1010`, `001101`, and longer byte-like sequences. No letters, punctuation, comments, or non-binary numerals appear in the visible stream.

Different group lengths preserve a structured data-flow rhythm without returning to the original single-character punctuation rain.

## Composition

Desktop uses approximately twenty independently animated columns with eighteen fragments each. Columns vary in horizontal position, width, duration, delay, and opacity. Token lines use compact monospaced typography and enough vertical spacing to remain recognizable as code.

Mobile hides alternating columns, leaving approximately ten streams. The character layer stays behind WebGL particles and semantic article cards and remains non-interactive and hidden from assistive technology.

## Syntax Color

Use restrained cyan and soft-green variations across binary groups. Brightness differs subtly by token group and column, but the stream does not imply syntax categories. Colors remain faint enough to preserve card contrast and must not merge into the particle colors as solid bright lines.

## Motion And Performance

Reuse the existing transform-only downward animation with per-column durations and negative delays. Render fewer DOM nodes than a character-per-cell implementation by using roughly 360 token spans instead of more than 1,200 individual glyph spans. No runtime generation, scroll listener, or additional dependency is introduced.

Under `prefers-reduced-motion`, columns stop moving and remain as a static code texture.

## Verification

- Every visible token matches the binary-only pattern `^[01]+$`.
- The stream contains multiple binary group lengths and no punctuation or letters.
- Desktop renders twenty columns and mobile visibly reduces the column count.
- At least two binary tone classes have distinct computed colors.
- The stream remains behind WebGL and CSS3D layers.
- Reduced motion disables the falling animation.
- Build, unit tests, and browser tests pass.
