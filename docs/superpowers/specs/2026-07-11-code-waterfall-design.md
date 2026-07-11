# TypeScript Code Waterfall Design

## Scope

Replace only the decorative character stream behind the homepage 3D article sphere. Preserve the sphere geometry, article cards, particles, rotation, focus ripple, controls, and recent-post gallery.

## Content

The stream uses short TypeScript and JavaScript lexical fragments instead of isolated punctuation. Its deterministic token pool includes keywords (`const`, `async`, `await`, `return`), functions (`map()`, `filter()`, `render()`), values (`null`, `true`, numeric literals), strings, comments, properties, brackets, and operators.

Each column contains coherent-looking fragments but does not attempt to form executable source code. This keeps the layer decorative and prevents long readable lines from competing with article titles.

## Composition

Desktop uses approximately twenty independently animated columns with eighteen fragments each. Columns vary in horizontal position, width, duration, delay, and opacity. Token lines use compact monospaced typography and enough vertical spacing to remain recognizable as code.

Mobile hides alternating columns, leaving approximately ten streams. The character layer stays behind WebGL particles and semantic article cards and remains non-interactive and hidden from assistive technology.

## Syntax Color

Use restrained syntax highlighting derived from the existing palette:

- Cyan for functions and properties.
- Soft green for keywords and values.
- Coral for strings and numeric literals.
- Muted gray for comments and operators.

Colors remain faint enough to preserve card contrast and must not merge into the particle colors as solid bright lines.

## Motion And Performance

Reuse the existing transform-only downward animation with per-column durations and negative delays. Render fewer DOM nodes than a character-per-cell implementation by using roughly 360 token spans instead of more than 1,200 individual glyph spans. No runtime generation, scroll listener, or additional dependency is introduced.

Under `prefers-reduced-motion`, columns stop moving and remain as a static code texture.

## Verification

- The stream contains recognizable TypeScript keywords, function fragments, values, strings, and comments.
- The old punctuation-only alphabet is removed.
- Desktop renders twenty columns and mobile visibly reduces the column count.
- At least four syntax token classes have distinct computed colors.
- The stream remains behind WebGL and CSS3D layers.
- Reduced motion disables the falling animation.
- Build, unit tests, and browser tests pass.

