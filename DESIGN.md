---
name: BLUE FIELD
description: A content-first personal journal shaped as a quiet spatial field.
colors:
  deep-void: "oklch(0.08 0 0)"
  harbor-surface: "oklch(0.135 0.012 225)"
  raised-surface: "oklch(0.18 0.014 225)"
  clear-ink: "oklch(0.96 0.006 225)"
  soft-ink: "oklch(0.79 0.014 225)"
  muted-ink: "oklch(0.66 0.016 225)"
  signal-cyan: "oklch(0.79 0.145 210)"
  coral-marker: "oklch(0.74 0.17 35)"
  quiet-edge: "oklch(0.68 0.03 225 / 0.24)"
  liquid-surface: "oklch(0.20 0.022 225 / 0.46)"
  liquid-surface-strong: "oklch(0.22 0.024 225 / 0.62)"
  liquid-edge: "oklch(0.94 0.012 225 / 0.20)"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, PingFang SC, sans-serif"
    fontSize: "clamp(3rem, 8vw, 6rem)"
    fontWeight: 650
    lineHeight: 1.08
    letterSpacing: "-0.04em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, PingFang SC, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: "0"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, PingFang SC, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 620
    lineHeight: 1
    letterSpacing: "0"
rounded:
  input: "8px"
  card: "12px"
  control: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "32px"
  xl: "72px"
components:
  glass-navigation:
    backgroundColor: "{colors.liquid-surface-strong}"
    textColor: "{colors.clear-ink}"
    rounded: "{rounded.card}"
    padding: "8px 10px 8px 16px"
    height: "68px"
  text-command:
    backgroundColor: "transparent"
    textColor: "{colors.signal-cyan}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "8px 0"
    height: "44px"
  article-plane:
    backgroundColor: "{colors.harbor-surface}"
    textColor: "{colors.clear-ink}"
    rounded: "{rounded.card}"
    padding: "24px"
---

# Design System: BLUE FIELD

## Overview

**Creative North Star: "内容深场"**

BLUE FIELD behaves like a dark viewing room with several clear depths. The first layer gives the reader an immediate article to enter. Images and secondary content recede behind it without becoming decoration. The system is calm at reading distance and spatial at first glance.

The visual language rejects generic SaaS landing pages, decorative glassmorphism, warm editorial templates, and 3D effects that obscure reading order. High variance comes from asymmetry, image scale, and real depth. It does not come from extra ornaments.

**Key Characteristics:**

- Full-bleed imagery with readable content hierarchy.
- Near-black tonal surfaces and one primary cyan signal.
- Coral appears only as a content-type marker.
- System typography for fast, native-feeling Chinese and Latin text.
- Liquid glass forms shared system chrome across navigation, search, filters, spatial copy lenses, and compact reading commands.

## Colors

The palette resembles a dark projection room: neutral black depth, cool harbor surfaces, a cyan focus signal, and a restrained coral taxonomy marker.

### Primary

- **Signal Cyan:** The only interactive emphasis. Use it for focus, current state, links, and the active depth edge.

### Secondary

- **Coral Marker:** Use only for article type labels. It never becomes a button or general accent.

### Neutral

- **Deep Void:** Page and invisible 3D article-sphere background.
- **Harbor Surface:** Static fallback planes and grouped content.
- **Raised Surface:** Code and genuinely elevated reading elements.
- **Clear Ink:** Headings and primary copy.
- **Soft Ink:** Body copy and supporting text.
- **Muted Ink:** Dates and low-priority metadata.
- **Quiet Edge:** Structural separators and glass boundaries.

**The Two-Signal Rule.** Cyan communicates action and focus. Coral communicates content type. Never swap their jobs.

**The Theme Lock Rule.** Every route stays dark. Do not insert a light paper section between dark surfaces.

## Typography

**Display Font:** SF Pro Display with PingFang SC and system sans fallbacks  
**Body Font:** SF Pro Text with PingFang SC and system sans fallbacks

**Character:** Native, precise, and quiet. One family system creates continuity between Apple-adjacent controls and long Chinese reading while avoiding font payload and layout shift.

### Hierarchy

- **Display** (650, fluid 48-96px, 1.08): Featured article and route title only, with no more than two lines in the first viewport.
- **Headline** (650, fluid 34-61px, 1.08): Section anchors and high-priority feed entries.
- **Title** (650, fluid 26-48px, 1.08): Feed and related-content titles.
- **Body** (400, 16-18px, 1.7-1.95): Prose stays within 65-72 characters.
- **Label** (620-720, 12-13px, 1): Dates, content type, and navigation. Keep letter spacing at zero.

**The Native Weight Rule.** Create hierarchy through size, weight, image scale, and position. Do not introduce a decorative serif or monospace costume.

## Elevation

Depth is structural rather than shadow-led. Static pages use tonal layers, image overlap, and sparse borders. The 3D scene uses actual perspective, occlusion, scale reduction, and fog. Liquid glass is a cross-route system material for persistent chrome and compact commands; broad ambient card shadows are prohibited.

### Shadow Vocabulary

- **Image Legibility:** A local 0-8px dark text shadow may be used only when copy sits directly over photography.
- **Glass Refraction:** Use a 1px edge and backdrop blur. Do not pair it with a wide decorative drop shadow.

**The System Chrome Rule.** Glass appears where the reader navigates, filters, searches, focuses a spatial article, or issues a compact command. Feed entries and long-form prose remain matte and unboxed. Media may receive a refractive rim without becoming a glass container.

**The Real Depth Rule.** If a surface needs to feel farther away, move it in the spatial hierarchy. Do not fake distance with a larger shadow.

## Components

### Buttons

- **Shape:** Compact commands use a full pill. Square icon controls use an 8px radius.
- **Primary:** Signal Cyan on Deep Void, at least 44px high, with short one-line labels.
- **Hover / Focus:** Color or inner-edge change with an exponential ease. Focus always keeps a visible 2px cyan outline.
- **Text command:** Transparent, underlined, and cyan. Use for reading and archive navigation.

### Cards / Containers

- **Corner Style:** Gently curved article surfaces (12px).
- **Background:** Harbor Surface for static fallback; real photography remains visible and decisive.
- **Shadow Strategy:** Flat by default. Perspective and overlap provide hierarchy.
- **Border:** One quiet edge at most.
- **Internal Padding:** 24px for a reading plane; feed entries rely on spacing rather than a box.

### Navigation

- **Style:** One-line liquid surface floating above route content, maximum 80px high, with a compact wordmark and three primary routes.
- **State:** Current route uses a restrained cyan tint. Hover changes text color without movement.
- **Mobile:** Keep the same information architecture and 44px targets; reduce internal padding rather than wrapping.

### Article Feed

- **Style:** An asymmetric sequence of real images and text. Width and image side vary across entries.
- **Mobile:** Collapse to a strict single column with 4:3 imagery and no reordered reading flow.

### Spatial Article Plane

- **Style:** Semantic article markup enhanced into a 3D plane. Each article keeps a deterministic spatial signature, giving inactive planes varied height, offset, depth, pitch, yaw, and roll while the active plane remains close to the reading center. A compact liquid information lens keeps copy readable over imagery.
- **Motion:** Camera and plane transforms use frame-rate-independent damping. New input retargets the current in-flight positions rather than restarting or snapping; reduced-motion mode places every target immediately.
- **Fallback:** The same markup remains a readable static composition without WebGL or JavaScript.

## Do's and Don'ts

### Do:

- **Do** let one featured article dominate the first viewport.
- **Do** preserve 65-72 character reading lines and high text contrast.
- **Do** use local, credited images with fixed dimensions.
- **Do** use cyan for action and focus, and coral only for content type.
- **Do** keep every core route usable before 3D enhancement.
- **Do** provide reduced-motion and reduced-transparency behavior.
- **Do** repeat the same refractive edge, directional highlight, and pressed control language on every route.

### Don't:

- **Don't** build a generic SaaS landing page with metrics, feature cards, and conversion copy.
- **Don't** use decorative glassmorphism on every content surface.
- **Don't** let 3D motion obscure text or break reading order.
- **Don't** introduce warm beige editorial templates, purple-blue gradients, glowing blobs, or gradient text.
- **Don't** use cards inside cards, radii above 12px for content planes, or wide ghost-card shadows.
- **Don't** add section-number labels, repeated uppercase eyebrows, scroll cues, weather strips, or decorative status dots.
- **Don't** split technical work and life observations into unrelated visual identities.
