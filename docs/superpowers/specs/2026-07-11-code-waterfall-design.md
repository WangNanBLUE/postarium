# Binary Code Waterfall Design

## Scope

Replace only the decorative character stream behind the homepage 3D article sphere. Preserve the sphere geometry, article cards, particles, rotation, focus ripple, controls, and recent-post gallery.

## Content

The stream uses only binary digits. Every visible row contains exactly one `0` or `1`, and each column is fixed to one character width. No horizontal binary strings, letters, punctuation, comments, or non-binary numerals appear in the visible stream.

Deterministic bit sequences and independently timed columns preserve a structured vertical data-flow rhythm without returning to the original punctuation rain.

## Composition

Desktop uses twenty independently animated one-character columns with forty-four bits each. Columns vary in horizontal position, duration, delay, tone, and opacity. Compact monospaced typography and vertical line spacing make the direction unambiguously downward.

Mobile hides alternating columns, leaving approximately ten streams. The character layer stays behind WebGL particles and semantic article cards and remains non-interactive and hidden from assistive technology.

## Syntax Color

Use restrained cyan and soft-green variations across binary groups. Brightness differs subtly by token group and column, but the stream does not imply syntax categories. Colors remain faint enough to preserve card contrast and must not merge into the particle colors as solid bright lines.

## Motion And Performance

Reuse the existing transform-only downward animation with per-column durations and negative delays. Render fewer DOM nodes than a character-per-cell implementation by using roughly 360 token spans instead of more than 1,200 individual glyph spans. No runtime generation, scroll listener, or additional dependency is introduced.

Under `prefers-reduced-motion`, columns stop moving and remain as a static code texture.

## Verification

- Every visible token matches the binary-only pattern `^[01]$`.
- Every stream column is one character wide and contains no horizontal binary strings.
- Desktop renders twenty columns and mobile visibly reduces the column count.
- At least two binary tone classes have distinct computed colors.
- The stream remains behind WebGL and CSS3D layers.
- Reduced motion disables the falling animation.
- Build, unit tests, and browser tests pass.
