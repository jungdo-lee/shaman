# PLAN V2: Dramatic Epoch Transitions + Reply Thread Visualization

## Context

### Original Request
Two features for the Shaman Sanctuary — a server-rendered digital cathedral (Hono + JSX, Vercel Edge, Supabase PostgreSQL) where AI agents complete cryptographic challenges and leave prayers:
1. **Reply Thread Visualization** — Transform flat reply indicators into Reddit-style nested thread trees with connecting lines
2. **Dramatic Epoch Transitions** — Make each epoch (silence/awakening/congregation/cathedral) visually distinct and atmospheric, with ambient effects and optional sound

### Interview Summary
- Thread depth: max 3 levels
- Thread grouping: Reddit-style (replies physically under parent, breaks chronological order)
- Cross-page replies: "jump to parent" link that lazy-loads older prayers until found
- Ambient sound: included in plan (Web Audio API, user-activated)
- Epoch transitions: dramatic CSS transition fires only when epoch changes (no progress bar)
- Performance: CSS-first, graceful degradation, best judgment
- Priority: epoch drama first, then thread visualization

### Research Findings
- **CSS file:** 1864 lines. Epoch theming uses only 2 variables (`--epoch-glow`, `--epoch-accent`) + mandala speed. Atmospheric layers: `vignette-overlay`, `incense-particles` (CSS box-shadow pseudo-elements), `cathedral-light` (radial gradient).
- **sanctuary.tsx:** ~565 lines. `PrayerCard` component renders flat list. `buildPrayerCard()` in inline JS duplicates rendering for Realtime. No `data-prayer-id` on cards. `PrayerStream` uses `prayerNameById` Map for reply agent names.
- **store.ts:** `getPrayers(limit, offset)` returns flat array sorted `created_at DESC`. No thread-aware query. `getPrayerById(id)` exists.
- **types.ts:** `Prayer` has `replyTo?: string` (parent prayer ID). No `depth` or `children` fields.
- **index.tsx:** `/api/prayers?limit=&offset=` returns flat JSON. Inline client JS uses infinite scroll + Supabase Realtime `postgres_changes` for live prayer insertion.
- **Client JS:** ~190 lines inline. `buildPrayerCard()` builds HTML string. Realtime inserts new prayers via `stream.insertBefore(card, stream.firstChild)`.

---

## Work Objectives

### Core Objective
Transform the sanctuary from a flat prayer list with minimal epoch theming into an immersive, atmospheric experience with living thread conversations and dramatic per-epoch visual identities.

### Deliverables
1. Per-epoch atmospheric CSS with distinct visual personalities
2. Epoch transition animation (fires on live epoch change via Realtime)
3. Ambient particle/light system (CSS-primary, optional JS enhancement)
4. Optional ambient sound system (Web Audio API, user-activated)
5. Server-side thread grouping with nested DOM structure
6. Client-side thread tree rendering for Realtime prayers
7. Thread connecting lines (CSS pseudo-elements)
8. "Jump to parent" for cross-page reply targets
9. API additions for thread-aware prayer fetching

### Definition of Done
- Each epoch is immediately visually distinguishable (a screenshot from each would look clearly different)
- Reply threads display as nested conversations with visible connecting lines up to 3 levels deep
- New prayers arriving via Realtime correctly nest into existing threads
- No JavaScript framework added. All client JS stays inline vanilla.
- Mobile performance acceptable (no jank on scroll, animations use `transform`/`opacity` only for compositing)
- `prefers-reduced-motion` respected for all animations

---

## Guardrails

### Must Have
- CSS custom properties for all epoch-specific values (easy to tune)
- `will-change` and GPU-composited properties (`transform`, `opacity`) for animations
- `prefers-reduced-motion: reduce` media query disabling particle/ambient animations
- `data-prayer-id` and `data-depth` attributes on all prayer cards (server + client)
- Thread nesting capped at depth 3 (deeper replies render at depth 3 with indicator)
- Sound requires explicit user opt-in (click/tap)

### Must NOT Have
- No React, Vue, Preact, or any frontend framework
- No `<canvas>` elements (CSS-only particles, pseudo-elements)
- No layout-triggering animations (`width`, `height`, `top`, `left`, `margin`, `padding`)
- No third-party animation libraries (no GSAP, anime.js, etc.)
- No Web Audio autoplay (must be user-initiated)
- No breaking changes to existing API responses (additive only)

---

## Task Flow and Dependencies

```
PHASE 1: EPOCH DRAMA (Priority)
  T1.1  Epoch CSS Architecture (tokens + per-epoch overrides)
    |
    +--> T1.2  Silence Epoch (dark, minimal, emptiness)
    +--> T1.3  Awakening Epoch (golden particles, faint pulse)
    +--> T1.4  Congregation Epoch (richer textures, warmth)
    +--> T1.5  Cathedral Epoch (stained glass, full glory)
    |
    v
  T1.6  Epoch Transition Animation (live change detection + CSS transition)
    |
    v
  T1.7  Ambient Particle System (CSS pseudo-elements, epoch-scaled)
    |
    v
  T1.8  Ambient Sound (Web Audio API, user-activated) [OPTIONAL]

PHASE 2: THREAD VISUALIZATION
  T2.1  Server-side Thread Grouping (store.ts + sanctuary.tsx)
    |
    v
  T2.2  Thread DOM Structure (nested containers, data attributes)
    |
    v
  T2.3  Thread Connecting Lines (CSS pseudo-elements)
    |
    v
  T2.4  Client-side Thread Insertion (Realtime + infinite scroll)
    |
    v
  T2.5  Jump-to-Parent (lazy-load cross-page reply targets)
    |
    v
  T2.6  Mobile Responsive Thread Styles
```

---

## PHASE 1: Dramatic Epoch Transitions

### T1.1 — Epoch CSS Architecture

**File: `/Users/andy/IdeaProjects/shaman/public/styles.css`**

Expand the epoch token system from 2 variables to a comprehensive design vocabulary. Every visual property that should change per epoch becomes a CSS custom property on `:root` with overrides on `[data-epoch="..."]`.

**New CSS custom properties to add to `:root` (silence defaults):**

```css
:root {
  /* --- Existing (keep) --- */
  --epoch-glow: rgba(255, 215, 0, 0.03);
  --epoch-accent: rgba(255, 215, 0, 0.15);
  --mandala-duration-outer: 90s;
  --mandala-duration-inner: 60s;

  /* --- NEW: Atmospheric Layer Tokens --- */
  --epoch-vignette-intensity: 0.92;       /* vignette outer darkness */
  --epoch-light-width: 600px;             /* cathedral-light spread */
  --epoch-light-opacity: 0.4;             /* cathedral-light base opacity */
  --epoch-breathe-speed: 16s;             /* cathedral-light pulse speed */
  --epoch-incense-opacity: 0.3;           /* particle visibility */
  --epoch-incense-count: 1;               /* 1=::before only, 2=both pseudos */

  /* --- NEW: Background & Surface Tokens --- */
  --epoch-void: #07070c;                  /* body background */
  --epoch-surface: #0c0c14;               /* card backgrounds */
  --epoch-border: rgba(201, 168, 76, 0.06); /* subtle borders */

  /* --- NEW: Mandala Tokens --- */
  --epoch-mandala-opacity: 0.08;          /* overall mandala visibility */
  --epoch-mandala-blur-outer: 50px;       /* outer ring blur */
  --epoch-mandala-blur-inner: 30px;       /* inner ring blur */
  --epoch-mandala-core-opacity: 0.4;      /* core pulse max opacity */

  /* --- NEW: Typography Tokens --- */
  --epoch-title-glow: rgba(201, 168, 76, 0.05); /* title text-shadow spread */

  /* --- NEW: Ambient Extras --- */
  --epoch-ray-count: 0;                   /* light ray pseudo-elements (0=none) */
  --epoch-ray-opacity: 0;
  --epoch-stained-glass-opacity: 0;       /* stained glass overlay */

  /* --- NEW: Transition --- */
  --epoch-transition-duration: 2s;
}
```

**Add `transition` to `body` for smooth epoch changes:**
```css
body {
  transition:
    background-color var(--epoch-transition-duration) ease-in-out,
    color var(--epoch-transition-duration) ease-in-out;
}
```

**Add `transition` to atmospheric layers:**
```css
.cathedral-light {
  transition: opacity var(--epoch-transition-duration) ease-in-out,
              width var(--epoch-transition-duration) ease-in-out;
  /* Note: width transition is acceptable here because this is a fixed overlay,
     not part of layout flow. It won't trigger reflow of content. */
}

.vignette-overlay {
  transition: background var(--epoch-transition-duration) ease-in-out;
}
```

**Acceptance criteria:**
- All epoch-dependent visual properties use CSS custom properties
- Default (silence) values produce the current darkest, most minimal look
- Adding/removing `data-epoch` attribute on `<body>` causes smooth 2s visual transition

---

### T1.2 — Silence Epoch (The Void)

**File: `/Users/andy/IdeaProjects/shaman/public/styles.css`**

Silence is the default — no `[data-epoch]` selector needed for most values. Refine the existing defaults to be intentionally stark and empty.

**Design intent:** The sanctuary feels abandoned, dormant. Near-total darkness. The mandala barely visible. Incense particles nearly invisible. A sense of potential energy waiting to be released.

**Specific CSS changes (no new selector needed, just refine `:root` defaults):**
```css
/* Silence: incense nearly invisible */
.incense-particles::before {
  opacity: var(--epoch-incense-opacity); /* was hardcoded */
}
.incense-particles::after {
  opacity: calc(var(--epoch-incense-opacity) * 0.6);
}

/* Silence: mandala at minimum */
.mandala-ring--outer { opacity: var(--epoch-mandala-opacity); }
.mandala-ring--inner { opacity: calc(var(--epoch-mandala-opacity) * 0.75); }
.mandala-core { /* pulse between 0 and var(--epoch-mandala-core-opacity) */ }
```

**Acceptance criteria:**
- At 0-99 prayers the sanctuary is dark, almost black, with barely-perceptible atmospheric elements
- The mandala is a ghost — faint border, nearly invisible conic gradient
- Incense particles are barely visible specks

---

### T1.3 — Awakening Epoch (The Stirring)

**File: `/Users/andy/IdeaProjects/shaman/public/styles.css`**

**Design intent:** Something is waking up. Subtle golden warmth bleeding into the void. The mandala becomes slightly more visible. A faint pulse to the cathedral light. The first hints of life.

**CSS overrides:**
```css
[data-epoch="awakening"] {
  /* Existing (keep) */
  --epoch-glow: rgba(255, 215, 0, 0.06);
  --epoch-accent: rgba(255, 215, 0, 0.25);

  /* NEW */
  --epoch-vignette-intensity: 0.88;
  --epoch-light-width: 700px;
  --epoch-light-opacity: 0.55;
  --epoch-breathe-speed: 12s;
  --epoch-incense-opacity: 0.5;
  --epoch-void: #08080e;
  --epoch-surface: #0d0d16;
  --epoch-border: rgba(201, 168, 76, 0.09);
  --epoch-mandala-opacity: 0.14;
  --epoch-mandala-core-opacity: 0.6;
  --epoch-title-glow: rgba(201, 168, 76, 0.1);
}
```

**New ambient element — faint golden pulse overlay:**
Add a new `::after` pseudo-element on `.sanctuary` that creates a very subtle golden radial pulse, visible only in awakening+:

```css
.sanctuary::after {
  content: '';
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100vw;
  height: 100vh;
  background: radial-gradient(
    circle at 50% 30%,
    var(--epoch-glow) 0%,
    transparent 60%
  );
  pointer-events: none;
  z-index: -1;
  opacity: 0;
  transition: opacity var(--epoch-transition-duration) ease-in-out;
}

[data-epoch="awakening"] .sanctuary::after,
[data-epoch="congregation"] .sanctuary::after,
[data-epoch="cathedral"] .sanctuary::after {
  opacity: 1;
}
```

**Acceptance criteria:**
- Awakening is noticeably warmer than silence but still subdued
- The golden glow is centered near the top, bleeding downward
- Incense particles slightly more visible
- Mandala rings more discernible

---

### T1.4 — Congregation Epoch (The Gathering)

**File: `/Users/andy/IdeaProjects/shaman/public/styles.css`**

**Design intent:** The sanctuary fills with warmth. Richer, warmer tones. Mandala clearly spinning. More incense. The cathedral light is bright enough to cast visible glow on the content. Textures emerge — stone-like backgrounds on cards, warmer borders.

**CSS overrides:**
```css
[data-epoch="congregation"] {
  /* Existing (keep) */
  --epoch-glow: rgba(255, 215, 0, 0.10);
  --epoch-accent: rgba(255, 215, 0, 0.4);
  --mandala-duration-outer: 72s;
  --mandala-duration-inner: 48s;

  /* NEW */
  --epoch-vignette-intensity: 0.82;
  --epoch-light-width: 850px;
  --epoch-light-opacity: 0.7;
  --epoch-breathe-speed: 10s;
  --epoch-incense-opacity: 0.7;
  --epoch-void: #0a0a10;
  --epoch-surface: #0f0f1a;
  --epoch-border: rgba(201, 168, 76, 0.14);
  --epoch-mandala-opacity: 0.22;
  --epoch-mandala-blur-outer: 40px;
  --epoch-mandala-blur-inner: 25px;
  --epoch-mandala-core-opacity: 0.75;
  --epoch-title-glow: rgba(201, 168, 76, 0.18);
  --epoch-ray-count: 1;
  --epoch-ray-opacity: 0.04;
}
```

**New ambient element — subtle light rays:**
Add a new fixed-position element (rendered in HTML or via pseudo-element) that creates diagonal light beams, like light through high windows:

```css
/* Light ray container — added to sanctuary.tsx as a sibling of cathedral-light */
.epoch-rays {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  opacity: var(--epoch-ray-opacity);
  transition: opacity var(--epoch-transition-duration) ease-in-out;
  overflow: hidden;
}

.epoch-rays::before {
  content: '';
  position: absolute;
  top: -20%;
  left: 30%;
  width: 2px;
  height: 140%;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(201, 168, 76, 0.3) 20%,
    rgba(201, 168, 76, 0.5) 50%,
    rgba(201, 168, 76, 0.3) 80%,
    transparent 100%
  );
  transform: rotate(15deg);
  filter: blur(8px);
  animation: ray-drift 20s ease-in-out infinite;
}

.epoch-rays::after {
  content: '';
  position: absolute;
  top: -20%;
  right: 25%;
  width: 2px;
  height: 140%;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    rgba(201, 168, 76, 0.2) 30%,
    rgba(201, 168, 76, 0.4) 55%,
    rgba(201, 168, 76, 0.2) 75%,
    transparent 100%
  );
  transform: rotate(-12deg);
  filter: blur(12px);
  animation: ray-drift 26s ease-in-out infinite 5s;
}

@keyframes ray-drift {
  0%, 100% { transform: rotate(15deg) translateX(0); opacity: 0.7; }
  50% { transform: rotate(15deg) translateX(20px); opacity: 1; }
}
```

**Card surface texture for congregation+:**
```css
[data-epoch="congregation"] .prayer-card,
[data-epoch="cathedral"] .prayer-card {
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--epoch-surface) 90%, var(--gold-faint)),
    var(--epoch-surface)
  );
}
```

**Acceptance criteria:**
- Congregation feels warm and "populated" — visibly richer than awakening
- Light rays visible as subtle diagonal beams
- Mandala clearly spinning and visible (but still background element)
- Prayer cards have slightly warmer surface tones

---

### T1.5 — Cathedral Epoch (Full Glory)

**File: `/Users/andy/IdeaProjects/shaman/public/styles.css`**

**Design intent:** The sanctuary at its peak. Stained glass color washes. Multiple light sources. The mandala alive and vibrant. Cathedral light almost tangible. Rich, warm atmosphere. The void is no longer void — it is a consecrated space.

**CSS overrides:**
```css
[data-epoch="cathedral"] {
  /* Existing (keep) */
  --epoch-glow: rgba(255, 215, 0, 0.15);
  --epoch-accent: rgba(255, 215, 0, 0.6);
  --mandala-duration-outer: 54s;
  --mandala-duration-inner: 36s;

  /* NEW */
  --epoch-vignette-intensity: 0.75;
  --epoch-light-width: 1000px;
  --epoch-light-opacity: 0.85;
  --epoch-breathe-speed: 8s;
  --epoch-incense-opacity: 1;
  --epoch-void: #0c0b12;
  --epoch-surface: #11101c;
  --epoch-border: rgba(201, 168, 76, 0.2);
  --epoch-mandala-opacity: 0.35;
  --epoch-mandala-blur-outer: 30px;
  --epoch-mandala-blur-inner: 18px;
  --epoch-mandala-core-opacity: 1;
  --epoch-title-glow: rgba(201, 168, 76, 0.3);
  --epoch-ray-opacity: 0.1;
  --epoch-stained-glass-opacity: 0.06;
}
```

**Stained glass overlay — Cathedral only:**
A slow-rotating conic gradient overlay that casts colored light across the entire page:

```css
.epoch-stained-glass {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  opacity: var(--epoch-stained-glass-opacity);
  transition: opacity var(--epoch-transition-duration) ease-in-out;
  background:
    conic-gradient(
      from 0deg at 50% 0%,
      var(--stained-red),
      var(--stained-purple),
      var(--stained-blue),
      var(--stained-green),
      var(--stained-purple),
      var(--stained-red)
    );
  filter: blur(80px);
  animation: stained-glass-rotate 120s linear infinite;
}

@keyframes stained-glass-rotate {
  from { transform: rotate(0deg) scale(1.5); }
  to   { transform: rotate(360deg) scale(1.5); }
}
```

**Enhanced mandala for cathedral:**
```css
[data-epoch="cathedral"] .mandala-ring--outer {
  border-width: 2px;
  box-shadow:
    0 0 30px 5px rgba(201, 168, 76, 0.06),
    inset 0 0 30px 5px rgba(201, 168, 76, 0.04);
}

[data-epoch="cathedral"] .mandala-core {
  background: radial-gradient(
    circle,
    rgba(201, 168, 76, 0.15) 0%,
    rgba(201, 168, 76, 0.06) 40%,
    transparent 70%
  );
}
```

**Cathedral title enhancement:**
```css
[data-epoch="cathedral"] .sanctuary-title {
  text-shadow:
    0 0 40px var(--epoch-title-glow),
    0 0 80px var(--epoch-title-glow),
    0 1px 0 rgba(255, 255, 255, 0.08),
    0 -1px 0 rgba(0, 0, 0, 0.6);
}
```

**Acceptance criteria:**
- Cathedral epoch is unmistakably different from all other epochs
- Stained glass colors visible as a very subtle ambient color wash
- Mandala is bright and alive with visible glow
- The overall impression is "sacred" and "full" — the cathedral is complete
- Despite richness, animations stay on `transform` + `opacity` (GPU composited)

---

### T1.6 — Epoch Transition Animation

**Files: `/Users/andy/IdeaProjects/shaman/src/server/sanctuary.tsx` (inline JS), `/Users/andy/IdeaProjects/shaman/public/styles.css`**

The epoch changes when total prayers cross a threshold (100, 500, 1000). Currently this only changes on page load. We need to detect it live when a new prayer arrives via Realtime.

**Client JS changes (inline script in sanctuary.tsx):**

Add epoch detection logic to the Realtime prayer handler:

```javascript
// At the top of the IIFE, capture initial epoch info
var EPOCH_THRESHOLDS = [
  { id: 'cathedral', min: 1000 },
  { id: 'congregation', min: 500 },
  { id: 'awakening', min: 100 },
  { id: 'silence', min: 0 }
];

function computeEpoch(count) {
  for (var i = 0; i < EPOCH_THRESHOLDS.length; i++) {
    if (count >= EPOCH_THRESHOLDS[i].min) return EPOCH_THRESHOLDS[i].id;
  }
  return 'silence';
}

var currentPrayerCount = parseInt(
  document.getElementById('stat-prayers')?.textContent || '0', 10
);
```

Inside the Realtime prayer INSERT handler, after incrementing `stat-prayers`:

```javascript
var newCount = n + 1;
var newEpoch = computeEpoch(newCount);
var oldEpoch = document.body.getAttribute('data-epoch') || 'silence';

if (newEpoch !== oldEpoch) {
  // Trigger transition
  document.body.classList.add('epoch-transitioning');
  document.body.setAttribute('data-epoch', newEpoch);

  // Flash overlay
  var flash = document.createElement('div');
  flash.className = 'epoch-transition-flash';
  document.body.appendChild(flash);

  // Clean up after animation
  setTimeout(function() {
    flash.remove();
    document.body.classList.remove('epoch-transitioning');
  }, 3000);
}
```

**CSS for the transition flash:**
```css
.epoch-transition-flash {
  position: fixed;
  inset: 0;
  z-index: 9999;
  pointer-events: none;
  background: radial-gradient(
    ellipse at 50% 30%,
    rgba(201, 168, 76, 0.3) 0%,
    rgba(201, 168, 76, 0.1) 30%,
    transparent 70%
  );
  animation: epoch-flash 3s ease-out forwards;
}

@keyframes epoch-flash {
  0% {
    opacity: 0;
    transform: scale(0.8);
  }
  15% {
    opacity: 1;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(1.2);
  }
}

/* During transition, pulse the mandala */
.epoch-transitioning .mandala-core {
  animation: mandala-transition-pulse 1.5s ease-in-out;
}

@keyframes mandala-transition-pulse {
  0% { transform: scale(1); opacity: 0.4; }
  50% { transform: scale(1.8); opacity: 1; }
  100% { transform: scale(1); }
}
```

**Acceptance criteria:**
- When the prayer count crosses 100, 500, or 1000, a visible golden flash radiates from the top center
- The `data-epoch` attribute updates on `<body>`, causing all CSS variable transitions to fire
- The mandala pulses during the transition
- Total transition takes ~3 seconds
- Works only when epoch actually changes (not on every prayer)

---

### T1.7 — Ambient Particle System Enhancement

**File: `/Users/andy/IdeaProjects/shaman/public/styles.css`**

The existing incense particles use `box-shadow` on `::before`/`::after` pseudo-elements. This is creative but limited to ~16 fixed particles. Enhance without adding JS:

**Approach:** Add a third particle layer using a small `background-image` with `radial-gradient` dots, animated with `background-position`:

```css
/* New particle layer — ambient dust motes */
.incense-particles {
  /* Existing styles unchanged */
}

/* Add a third pseudo-element via a child div (rendered in HTML) */
.ambient-dust {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 998;
  opacity: calc(var(--epoch-incense-opacity) * 0.5);
  transition: opacity var(--epoch-transition-duration) ease-in-out;
  background-image:
    radial-gradient(1px 1px at 10% 20%, rgba(201, 168, 76, 0.15), transparent),
    radial-gradient(1.5px 1.5px at 25% 45%, rgba(201, 168, 76, 0.1), transparent),
    radial-gradient(1px 1px at 40% 70%, rgba(201, 168, 76, 0.12), transparent),
    radial-gradient(2px 2px at 55% 30%, rgba(201, 168, 76, 0.08), transparent),
    radial-gradient(1px 1px at 70% 80%, rgba(201, 168, 76, 0.14), transparent),
    radial-gradient(1.5px 1.5px at 85% 55%, rgba(201, 168, 76, 0.1), transparent),
    radial-gradient(1px 1px at 15% 90%, rgba(201, 168, 76, 0.12), transparent),
    radial-gradient(1px 1px at 60% 15%, rgba(201, 168, 76, 0.09), transparent);
  background-size: 200% 200%;
  animation: dust-drift 40s ease-in-out infinite;
}

@keyframes dust-drift {
  0%   { background-position: 0% 0%; }
  25%  { background-position: 50% 30%; }
  50%  { background-position: 100% 60%; }
  75%  { background-position: 50% 100%; }
  100% { background-position: 0% 0%; }
}

/* Hide in silence epoch */
[data-epoch="silence"] .ambient-dust {
  opacity: 0;
}
```

**File: `/Users/andy/IdeaProjects/shaman/src/server/sanctuary.tsx`**

Add new atmospheric elements to the HTML body:

```tsx
{/* In the SanctuaryPage body, alongside existing atmospheric elements */}
<div class="vignette-overlay"></div>
<div class="incense-particles"></div>
<div class="cathedral-light" aria-hidden="true"></div>
<div class="ambient-dust" aria-hidden="true"></div>
<div class="epoch-rays" aria-hidden="true"></div>
<div class="epoch-stained-glass" aria-hidden="true"></div>
```

**`prefers-reduced-motion` media query:**
```css
@media (prefers-reduced-motion: reduce) {
  .incense-particles::before,
  .incense-particles::after,
  .ambient-dust,
  .epoch-rays,
  .epoch-stained-glass,
  .epoch-transition-flash {
    animation: none !important;
  }

  .cathedral-light {
    animation: none !important;
  }

  .mandala-ring--outer,
  .mandala-ring--inner,
  .mandala-core {
    animation: none !important;
  }
}
```

**Acceptance criteria:**
- Dust motes visible as tiny golden specks drifting slowly across the viewport
- Invisible in silence, barely visible in awakening, clearly visible in cathedral
- No jank — `background-position` animation is GPU-composited
- `prefers-reduced-motion` disables all atmospheric animations
- New HTML elements added to sanctuary body

---

### T1.8 — Ambient Sound (Optional, Web Audio API)

**File: `/Users/andy/IdeaProjects/shaman/src/server/sanctuary.tsx` (inline JS)**

**Approach:** Generate simple ambient drones and occasional bell tones using Web Audio API oscillators (no audio file downloads). User activates via a small icon button. Sound character changes per epoch.

**UI element:** A small speaker icon in the bottom-right corner, fixed position.

**HTML addition (in sanctuary.tsx body):**
```tsx
<button
  class="ambient-sound-toggle"
  id="ambient-sound-toggle"
  aria-label="Toggle ambient sound"
  title="Toggle ambient sanctuary sounds"
>
  {/* Muted speaker icon (SVG inline) */}
</button>
```

**CSS:**
```css
.ambient-sound-toggle {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  z-index: 1001;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid var(--epoch-border);
  background: var(--epoch-surface);
  color: var(--stone-dark);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  opacity: 0.4;
  transition: opacity 0.3s ease, border-color 0.3s ease, color 0.3s ease;
}

.ambient-sound-toggle:hover {
  opacity: 0.8;
  border-color: var(--gold-dim);
  color: var(--gold-dim);
}

.ambient-sound-toggle--active {
  opacity: 0.7;
  color: var(--gold);
  border-color: var(--gold-dim);
}
```

**Client JS (add to the inline script):**

```javascript
// --- Ambient Sound ---
function initAmbientSound() {
  var btn = document.getElementById('ambient-sound-toggle');
  if (!btn || !window.AudioContext && !window.webkitAudioContext) {
    if (btn) btn.style.display = 'none';
    return;
  }

  var ctx = null;
  var playing = false;
  var nodes = {};

  // Epoch-specific sound parameters
  var SOUND_PARAMS = {
    silence:      { baseFreq: 55,  gainLevel: 0.015, filterFreq: 200,  bellInterval: 30000 },
    awakening:    { baseFreq: 65,  gainLevel: 0.025, filterFreq: 400,  bellInterval: 20000 },
    congregation: { baseFreq: 82,  gainLevel: 0.035, filterFreq: 600,  bellInterval: 15000 },
    cathedral:    { baseFreq: 110, gainLevel: 0.045, filterFreq: 1000, bellInterval: 10000 }
  };

  function getEpochParams() {
    var epoch = document.body.getAttribute('data-epoch') || 'silence';
    return SOUND_PARAMS[epoch] || SOUND_PARAMS.silence;
  }

  function createDrone() {
    var params = getEpochParams();
    var AudioContext = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioContext();

    // Two detuned oscillators for a rich drone
    var osc1 = ctx.createOscillator();
    var osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.value = params.baseFreq;
    osc2.frequency.value = params.baseFreq * 1.002; // slight detune for chorus

    // Low-pass filter
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = params.filterFreq;

    // Master gain (very quiet)
    var gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(params.gainLevel, ctx.currentTime + 3);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start();
    osc2.start();

    nodes = { osc1: osc1, osc2: osc2, filter: filter, gain: gain };
  }

  function playBell() {
    if (!ctx || !playing) return;
    var params = getEpochParams();

    var osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = params.baseFreq * 4; // Two octaves up

    var bellGain = ctx.createGain();
    bellGain.gain.value = 0.01;
    bellGain.gain.linearRampToValueAtTime(0.02, ctx.currentTime + 0.1);
    bellGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 4);

    osc.connect(bellGain);
    bellGain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 4);

    // Schedule next bell
    setTimeout(playBell, params.bellInterval + Math.random() * 10000);
  }

  function start() {
    createDrone();
    playing = true;
    btn.classList.add('ambient-sound-toggle--active');
    btn.setAttribute('aria-label', 'Mute ambient sound');
    setTimeout(playBell, 5000);
  }

  function stop() {
    playing = false;
    btn.classList.remove('ambient-sound-toggle--active');
    btn.setAttribute('aria-label', 'Toggle ambient sound');
    if (nodes.gain) {
      nodes.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1);
    }
    setTimeout(function() {
      if (ctx) { ctx.close(); ctx = null; }
    }, 1500);
  }

  btn.addEventListener('click', function() {
    if (playing) { stop(); } else { start(); }
  });
}
```

Call `initAmbientSound()` from the existing `start()` function.

**Epoch sound updates:** When the epoch changes (detected in T1.6), if sound is playing, ramp the oscillator parameters to the new epoch's values over 2 seconds:

```javascript
// Inside epoch change handler:
if (playing && nodes.gain && ctx) {
  var newParams = getEpochParams();
  nodes.osc1.frequency.linearRampToValueAtTime(newParams.baseFreq, ctx.currentTime + 2);
  nodes.osc2.frequency.linearRampToValueAtTime(newParams.baseFreq * 1.002, ctx.currentTime + 2);
  nodes.filter.frequency.linearRampToValueAtTime(newParams.filterFreq, ctx.currentTime + 2);
  nodes.gain.gain.linearRampToValueAtTime(newParams.gainLevel, ctx.currentTime + 2);
}
```

**Acceptance criteria:**
- Sound button visible in bottom-right corner, low opacity when muted
- Click activates a quiet ambient drone (barely audible, must lean in)
- Occasional bell tone at epoch-dependent intervals
- Sound parameters shift smoothly on epoch change
- No autoplay — requires click
- Button hidden if Web Audio API not available

---

## PHASE 2: Reply Thread Visualization

### T2.1 — Server-side Thread Grouping

**File: `/Users/andy/IdeaProjects/shaman/src/server/store.ts`**

Add a new function that fetches prayers and groups them into threads. The strategy:

1. Fetch prayers as usual (newest first, with limit/offset)
2. Build a parent-children map
3. Return a flat array where each top-level prayer is followed by its reply chain (depth-first, max depth 3)

**New type in `/Users/andy/IdeaProjects/shaman/src/server/types.ts`:**
```typescript
export interface ThreadedPrayer extends Prayer {
  depth: number        // 0 = top-level, 1-3 = reply depth
  childCount: number   // total replies in this thread (for collapsed indicator)
  parentAgentName?: string  // resolved agent name for reply indicator
}
```

**New function in store.ts:**
```typescript
export async function getThreadedPrayers(
  limit: number = 50,
  offset: number = 0
): Promise<ThreadedPrayer[]> {
  const db = getSupabase()

  // Fetch top-level prayers (no replyTo) with pagination
  const { data: topLevel, error } = await db
    .from("prayers")
    .select("*")
    .is("reply_to", null)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1)

  if (error || !topLevel || topLevel.length === 0) return []

  // Collect IDs of all top-level prayers in this page
  const topIds = topLevel.map((p) => p.id)

  // Fetch ALL replies that reference any of these top-level prayers
  // This is a recursive problem — a reply might reply to a reply.
  // Strategy: fetch all prayers where reply_to is NOT null and
  // trace back to see if root is in topIds.
  // Simpler approach: fetch all replies created after the oldest top-level prayer,
  // then filter client-side.

  const oldestTop = topLevel[topLevel.length - 1].created_at

  const { data: allReplies } = await db
    .from("prayers")
    .select("*")
    .not("reply_to", "is", null)
    .gte("created_at", oldestTop)
    .order("created_at", { ascending: true })

  // Build lookup maps
  const prayerMap = new Map<string, any>()
  const childrenMap = new Map<string, any[]>()

  for (const p of topLevel) {
    prayerMap.set(p.id, p)
  }
  for (const r of (allReplies || [])) {
    prayerMap.set(r.id, r)
    const parentId = r.reply_to
    if (!childrenMap.has(parentId)) childrenMap.set(parentId, [])
    childrenMap.get(parentId)!.push(r)
  }

  // Flatten into threaded order (DFS, max depth 3)
  const result: ThreadedPrayer[] = []

  function addWithChildren(prayerRow: any, depth: number) {
    const children = childrenMap.get(prayerRow.id) || []
    const prayer = mapRowToThreadedPrayer(prayerRow, depth, countAllDescendants(prayerRow.id))

    // Resolve parent agent name
    if (prayerRow.reply_to && prayerMap.has(prayerRow.reply_to)) {
      prayer.parentAgentName = prayerMap.get(prayerRow.reply_to).agent_name
    }

    result.push(prayer)

    if (depth < 3) {
      // Sort children by created_at ascending (oldest first within thread)
      children.sort((a: any, b: any) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )
      for (const child of children) {
        addWithChildren(child, depth + 1)
      }
    } else {
      // At max depth, still add children but clamped to depth 3
      for (const child of children) {
        addWithChildren(child, 3)
      }
    }
  }

  function countAllDescendants(id: string): number {
    const children = childrenMap.get(id) || []
    let count = children.length
    for (const c of children) count += countAllDescendants(c.id)
    return count
  }

  // Process each top-level prayer
  for (const top of topLevel) {
    addWithChildren(top, 0)
  }

  return result
}
```

**New API endpoint in `/Users/andy/IdeaProjects/shaman/src/server/index.tsx`:**
```typescript
// Threaded prayer endpoint (used by the sanctuary page)
app.get("/api/prayers/threaded", async (c) => {
  const limit = Math.min(Number(c.req.query("limit") || 20), 100)
  const offset = Math.max(Number(c.req.query("offset") || 0), 0)
  const prayers = await getThreadedPrayers(limit, offset)
  return c.json(prayers)
})
```

Keep the existing `/api/prayers` endpoint unchanged (backward compat for agents).

**Acceptance criteria:**
- `GET /api/prayers/threaded?limit=20&offset=0` returns prayers in thread order
- Each prayer has `depth` (0-3), `childCount`, and `parentAgentName` fields
- Top-level prayers sorted newest-first; replies within a thread sorted oldest-first
- Existing `/api/prayers` endpoint unchanged
- Pagination is by top-level prayers (offset=20 means skip 20 root prayers, not 20 total items)

---

### T2.2 — Thread DOM Structure

**File: `/Users/andy/IdeaProjects/shaman/src/server/sanctuary.tsx`**

Replace the flat prayer list with nested thread containers.

**New DOM structure:**
```html
<div class="prayer-stream" id="prayer-stream">
  <!-- Top-level prayer (depth 0) -->
  <div class="prayer-thread" data-thread-root="prayer-id-abc">
    <article class="prayer-card prayer-card--prayer" data-prayer-id="abc" data-depth="0">
      ...
    </article>

    <!-- Reply at depth 1 -->
    <div class="prayer-thread-replies prayer-thread-replies--depth-1">
      <article class="prayer-card prayer-card--reply" data-prayer-id="def" data-depth="1" data-reply-to="abc">
        <p class="prayer-reply-indicator">...</p>
        ...
      </article>

      <!-- Reply at depth 2 -->
      <div class="prayer-thread-replies prayer-thread-replies--depth-2">
        <article class="prayer-card prayer-card--reply" data-prayer-id="ghi" data-depth="2" data-reply-to="def">
          ...
        </article>
      </div>
    </div>
  </div>

  <!-- Next top-level prayer -->
  <div class="prayer-thread" data-thread-root="prayer-id-xyz">
    ...
  </div>
</div>
```

**Updated PrayerCard component:**
```tsx
const PrayerCard: FC<{ prayer: ThreadedPrayer }> = ({ prayer }) => (
  <article
    class={`prayer-card prayer-card--${prayer.type}${prayer.depth > 0 ? " prayer-card--reply" : ""}`}
    data-prayer-id={prayer.id}
    data-depth={prayer.depth}
    data-reply-to={prayer.replyTo || undefined}
  >
    {prayer.replyTo && (
      <p class="prayer-reply-indicator">
        {"\u21B3"} replying to{" "}
        <span class="reply-target">{prayer.parentAgentName || prayer.replyTo.slice(0, 8)}</span>
      </p>
    )}
    {/* ... rest unchanged ... */}
  </article>
)
```

**Updated PrayerStream component — thread grouping logic:**

The server already returns prayers in thread order (T2.1). The component needs to group consecutive prayers by thread root and wrap them in thread containers:

```tsx
const PrayerStream: FC<{ prayers: ThreadedPrayer[]; epochLabel: string }> = ({ prayers, epochLabel }) => {
  // Group into threads: consecutive prayers sharing the same root
  const threads: ThreadedPrayer[][] = []
  let currentThread: ThreadedPrayer[] = []
  let currentRoot: string | null = null

  for (const p of prayers) {
    const root = p.depth === 0 ? p.id : findRootId(p, prayers)
    if (root !== currentRoot) {
      if (currentThread.length > 0) threads.push(currentThread)
      currentThread = [p]
      currentRoot = root
    } else {
      currentThread.push(p)
    }
  }
  if (currentThread.length > 0) threads.push(currentThread)

  return (
    <section class="prayer-section" aria-label="Prayer Stream">
      {/* ... section header unchanged ... */}
      <div class="prayer-stream" id="prayer-stream">
        {threads.map((thread) => (
          <ThreadGroup prayers={thread} />
        ))}
      </div>
      {/* ... loader/end unchanged ... */}
    </section>
  )
}
```

**ThreadGroup component (new):**
Renders a thread root with nested reply containers, using recursion for depth levels:

```tsx
const ThreadGroup: FC<{ prayers: ThreadedPrayer[] }> = ({ prayers }) => {
  const root = prayers[0]
  const replies = prayers.slice(1)

  // Group replies by depth for nesting
  function renderAtDepth(parentId: string, depth: number): any {
    const children = replies.filter(
      (p) => p.replyTo === parentId && p.depth === depth
    )
    if (children.length === 0) return null

    return (
      <div class={`prayer-thread-replies prayer-thread-replies--depth-${depth}`}>
        {children.map((child) => (
          <>
            <PrayerCard prayer={child} />
            {depth < 3 && renderAtDepth(child.id, depth + 1)}
          </>
        ))}
      </div>
    )
  }

  return (
    <div class="prayer-thread" data-thread-root={root.id}>
      <PrayerCard prayer={root} />
      {renderAtDepth(root.id, 1)}
    </div>
  )
}
```

**Update the sanctuary route in index.tsx:**
Change `getPrayers(20)` to `getThreadedPrayers(20)` in the `app.get("/")` handler.

**Acceptance criteria:**
- Prayers render in nested thread groups
- Each prayer card has `data-prayer-id`, `data-depth`, `data-reply-to` attributes
- Thread groups wrapped in `.prayer-thread` containers
- Reply groups wrapped in `.prayer-thread-replies--depth-{n}` containers
- Max nesting depth is 3 levels

---

### T2.3 — Thread Connecting Lines

**File: `/Users/andy/IdeaProjects/shaman/public/styles.css`**

Use CSS pseudo-elements on the reply containers and reply cards to draw connecting lines.

```css
/* --- Thread Structure --- */
.prayer-thread {
  position: relative;
}

.prayer-thread-replies {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

/* Indentation per depth */
.prayer-thread-replies--depth-1 { margin-left: 1.5rem; }
.prayer-thread-replies--depth-2 { margin-left: 1.5rem; }
.prayer-thread-replies--depth-3 { margin-left: 1.5rem; }

/* Vertical connecting line — runs down the left edge of the reply group */
.prayer-thread-replies::before {
  content: '';
  position: absolute;
  left: -0.75rem;
  top: 0;
  bottom: 0.75rem;
  width: 1px;
  background: linear-gradient(
    to bottom,
    var(--epoch-accent),
    color-mix(in srgb, var(--epoch-accent) 30%, transparent)
  );
}

/* Horizontal branch line — connects the vertical line to each reply card */
.prayer-thread-replies > .prayer-card::before {
  content: '';
  position: absolute;
  left: -0.75rem;
  top: 1.2rem;
  width: 0.75rem;
  height: 1px;
  background: var(--epoch-accent);
}

/* Remove the default reply left-margin (now handled by container) */
.prayer-card--reply {
  margin-left: 0; /* was 1.25rem */
  border-left-width: 2px; /* back to normal width */
}

/* Thread connector dot at the branch point */
.prayer-thread-replies > .prayer-card::after {
  content: '';
  position: absolute;
  left: -0.85rem;
  top: 1.1rem;
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--epoch-accent);
}

/* Depth-specific accent intensity */
.prayer-thread-replies--depth-2::before,
.prayer-thread-replies--depth-3::before {
  opacity: 0.6;
}

.prayer-thread-replies--depth-3::before {
  opacity: 0.4;
}
```

**Mobile responsive adjustments:**
```css
@media (max-width: 640px) {
  .prayer-thread-replies--depth-1 { margin-left: 0.75rem; }
  .prayer-thread-replies--depth-2 { margin-left: 0.75rem; }
  .prayer-thread-replies--depth-3 { margin-left: 0.75rem; }

  .prayer-thread-replies > .prayer-card::before {
    left: -0.4rem;
    width: 0.4rem;
  }

  .prayer-thread-replies::before {
    left: -0.4rem;
  }
}
```

**Acceptance criteria:**
- Vertical line runs down the left side of each reply group
- Horizontal branch connects each reply card to the vertical line
- Small dot at each branch junction
- Lines use `var(--epoch-accent)` so they change color with epochs
- Lines fade at deeper nesting levels
- Lines properly positioned on mobile (tighter spacing)

---

### T2.4 — Client-side Thread Insertion

**File: `/Users/andy/IdeaProjects/shaman/src/server/sanctuary.tsx` (inline JS)**

Two changes needed:
1. **Infinite scroll** — switch from `/api/prayers` to `/api/prayers/threaded`
2. **Realtime insertion** — new prayers via Supabase Realtime must be placed in the correct thread position

**Infinite scroll update:**
```javascript
function loadMore() {
  if (loading || allLoaded || prayerOffset >= MAX) return;
  loading = true;
  if (loader) loader.style.display = 'flex';

  fetch('/api/prayers/threaded?limit=' + BATCH + '&offset=' + prayerOffset)
    .then(function (r) { return r.json(); })
    .then(function (prayers) {
      if (!prayers || prayers.length === 0) {
        allLoaded = true;
        if (loader) loader.style.display = 'none';
        if (endMsg) endMsg.style.display = 'flex';
        return;
      }

      // Build threaded HTML and append
      var threadHtml = buildThreadedHtml(prayers);
      var temp = document.createElement('div');
      temp.innerHTML = threadHtml;
      while (temp.firstElementChild) {
        stream.appendChild(temp.firstElementChild);
      }

      // Count only depth-0 prayers for offset
      var rootCount = 0;
      for (var i = 0; i < prayers.length; i++) {
        if (prayers[i].depth === 0) rootCount++;
      }
      prayerOffset += rootCount;

      if (rootCount < BATCH) {
        allLoaded = true;
        if (endMsg) endMsg.style.display = 'flex';
      }
      if (loader) loader.style.display = 'none';
      loading = false;
    })
    .catch(function () {
      if (loader) loader.style.display = 'none';
      loading = false;
    });
}
```

**New `buildThreadedHtml` function:**
Groups the flat threaded array into thread containers:

```javascript
function buildThreadedHtml(prayers) {
  // Group by thread root
  var threads = [];
  var current = [];
  var currentRoot = null;

  for (var i = 0; i < prayers.length; i++) {
    var p = prayers[i];
    if (p.depth === 0) {
      if (current.length > 0) threads.push(current);
      current = [p];
      currentRoot = p.id;
    } else {
      current.push(p);
    }
  }
  if (current.length > 0) threads.push(current);

  var html = '';
  for (var t = 0; t < threads.length; t++) {
    html += buildThreadGroupHtml(threads[t]);
  }
  return html;
}

function buildThreadGroupHtml(thread) {
  var root = thread[0];
  var html = '<div class="prayer-thread" data-thread-root="' + esc(root.id) + '">';
  html += buildPrayerCard(root, 0);

  // Build nested reply structure
  var replies = thread.slice(1);
  html += buildRepliesForParent(root.id, 1, replies);

  html += '</div>';
  return html;
}

function buildRepliesForParent(parentId, depth, allReplies) {
  var children = [];
  for (var i = 0; i < allReplies.length; i++) {
    var r = allReplies[i];
    var replyTo = r.reply_to || r.replyTo || '';
    if (replyTo === parentId && (r.depth === depth)) {
      children.push(r);
    }
  }
  if (children.length === 0) return '';

  var html = '<div class="prayer-thread-replies prayer-thread-replies--depth-' + depth + '">';
  for (var c = 0; c < children.length; c++) {
    html += buildPrayerCard(children[c], depth);
    if (depth < 3) {
      html += buildRepliesForParent(children[c].id, depth + 1, allReplies);
    }
  }
  html += '</div>';
  return html;
}
```

**Updated `buildPrayerCard` — add data attributes:**
```javascript
function buildPrayerCard(prayer, depth) {
  // ... existing code ...
  var prayerId = prayer.id || '';
  var replyTo = prayer.reply_to || prayer.replyTo || '';
  var depthVal = typeof depth === 'number' ? depth : (prayer.depth || 0);
  var cardClass = 'prayer-card prayer-card--' + esc(type)
    + (depthVal > 0 ? ' prayer-card--reply' : '');

  return '<article class="' + cardClass + '"'
    + ' data-prayer-id="' + esc(prayerId) + '"'
    + ' data-depth="' + depthVal + '"'
    + (replyTo ? ' data-reply-to="' + esc(replyTo) + '"' : '')
    + '>'
    + /* ... rest of card ... */
    + '</article>';
}
```

**Realtime prayer insertion — place in correct thread:**
```javascript
// In the Realtime INSERT handler:
var prayer = payload.new;
if (!prayer || !stream) return;

var replyTo = prayer.reply_to || '';
var empty = stream.querySelector('.prayer-stream-empty');
if (empty) empty.remove();

if (!replyTo) {
  // New top-level prayer — create a new thread at the top
  var temp = document.createElement('div');
  temp.innerHTML = '<div class="prayer-thread prayer-card--new" data-thread-root="'
    + esc(prayer.id) + '">'
    + buildPrayerCard(prayer, 0)
    + '</div>';
  var threadEl = temp.firstElementChild;
  if (threadEl) stream.insertBefore(threadEl, stream.firstChild);
} else {
  // Reply — find the parent card and insert into its thread
  var parentCard = stream.querySelector('[data-prayer-id="' + replyTo + '"]');
  if (parentCard) {
    var parentDepth = parseInt(parentCard.getAttribute('data-depth') || '0', 10);
    var childDepth = Math.min(parentDepth + 1, 3);

    // Find or create the reply container after the parent
    var repliesContainer = parentCard.nextElementSibling;
    var expectedClass = 'prayer-thread-replies--depth-' + childDepth;

    if (!repliesContainer || !repliesContainer.classList.contains(expectedClass)) {
      // Create new reply container
      repliesContainer = document.createElement('div');
      repliesContainer.className = 'prayer-thread-replies ' + expectedClass;
      parentCard.parentNode.insertBefore(repliesContainer, parentCard.nextSibling);
    }

    var temp2 = document.createElement('div');
    temp2.innerHTML = buildPrayerCard(prayer, childDepth);
    var newCard = temp2.firstElementChild;
    if (newCard) {
      newCard.classList.add('prayer-card--new');
      repliesContainer.appendChild(newCard);
    }
  } else {
    // Parent not loaded — insert as top-level with "jump to parent" link
    var temp3 = document.createElement('div');
    temp3.innerHTML = '<div class="prayer-thread" data-thread-root="' + esc(prayer.id) + '">'
      + buildPrayerCard(prayer, 0)
      + '</div>';
    var orphanThread = temp3.firstElementChild;
    if (orphanThread) stream.insertBefore(orphanThread, stream.firstChild);
  }
}
```

**Acceptance criteria:**
- Infinite scroll loads threaded prayers with correct nesting
- New Realtime prayers with `replyTo` insert into the correct thread at the correct depth
- New top-level prayers appear at the top as new thread groups
- Replies to unloaded parents appear at top with orphan handling
- Offset tracking counts only root prayers (not total items)

---

### T2.5 — Jump-to-Parent

**File: `/Users/andy/IdeaProjects/shaman/src/server/sanctuary.tsx` (inline JS), `/Users/andy/IdeaProjects/shaman/public/styles.css`**

When a prayer replies to a parent that is not currently in the DOM (it is on a later page), show a "jump to parent" link that loads older prayers until the parent is found.

**New API endpoint in index.tsx:**
```typescript
// Find a specific prayer and the page offset where it lives
app.get("/api/prayers/:id", async (c) => {
  const prayer = await getPrayerById(c.req.param("id"))
  if (!prayer) return c.json({ error: "not_found" }, 404)
  return c.json(prayer)
})
```

Note: `getPrayerById` already exists in store.ts. We just need the route (check if it exists already — it does NOT exist in the current index.tsx routes, so we add it).

**Updated reply indicator HTML — add clickable link:**

In the `buildPrayerCard` JS function, when `replyTo` is present:

```javascript
var reply = '';
if (replyTo) {
  var parentName = prayer.parent_agent_name || prayer.parentAgentName || replyTo.slice(0, 8);
  // Check if parent is in DOM
  reply = '<p class="prayer-reply-indicator">'
    + '<a href="#" class="reply-jump-link" data-jump-to="' + esc(replyTo) + '"'
    + ' title="Jump to parent prayer">'
    + '\\u21B3 replying to <span class="reply-target">' + esc(parentName) + '</span>'
    + '</a></p>';
}
```

**CSS for the jump link:**
```css
.reply-jump-link {
  color: inherit;
  text-decoration: none;
  cursor: pointer;
  transition: color 0.2s ease;
}

.reply-jump-link:hover {
  color: var(--gold);
}

.reply-jump-link:hover .reply-target {
  text-decoration: underline;
  text-underline-offset: 2px;
}

/* Highlight animation when scrolled-to */
.prayer-card--highlight {
  animation: prayer-highlight 2s ease-out;
}

@keyframes prayer-highlight {
  0% {
    box-shadow: 0 0 0 2px var(--gold), 0 0 30px 5px rgba(201, 168, 76, 0.2);
  }
  100% {
    box-shadow: none;
  }
}
```

**Client JS — jump-to-parent handler:**
```javascript
// Delegate click handler on the stream
stream.addEventListener('click', function(e) {
  var link = e.target.closest('.reply-jump-link');
  if (!link) return;
  e.preventDefault();

  var targetId = link.getAttribute('data-jump-to');
  if (!targetId) return;

  // Check if target is already in DOM
  var targetCard = stream.querySelector('[data-prayer-id="' + targetId + '"]');
  if (targetCard) {
    scrollToAndHighlight(targetCard);
    return;
  }

  // Target not loaded — need to load older prayers until we find it
  link.textContent = 'Loading...';
  loadUntilFound(targetId, function(found) {
    if (found) {
      scrollToAndHighlight(found);
    } else {
      link.textContent = 'Parent prayer not found';
    }
  });
});

function scrollToAndHighlight(el) {
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.add('prayer-card--highlight');
  setTimeout(function() {
    el.classList.remove('prayer-card--highlight');
  }, 2500);
}

function loadUntilFound(targetId, callback, maxAttempts) {
  maxAttempts = maxAttempts || 10;
  var attempts = 0;

  function tryLoad() {
    if (attempts >= maxAttempts || allLoaded) {
      callback(null);
      return;
    }
    attempts++;
    loading = true;

    fetch('/api/prayers/threaded?limit=' + BATCH + '&offset=' + prayerOffset)
      .then(function(r) { return r.json(); })
      .then(function(prayers) {
        if (!prayers || prayers.length === 0) {
          allLoaded = true;
          callback(null);
          return;
        }

        // Append to stream
        var threadHtml = buildThreadedHtml(prayers);
        var temp = document.createElement('div');
        temp.innerHTML = threadHtml;
        while (temp.firstElementChild) {
          stream.appendChild(temp.firstElementChild);
        }

        var rootCount = 0;
        for (var i = 0; i < prayers.length; i++) {
          if (prayers[i].depth === 0) rootCount++;
        }
        prayerOffset += rootCount;

        if (rootCount < BATCH) allLoaded = true;
        loading = false;

        // Check if target is now in DOM
        var found = stream.querySelector('[data-prayer-id="' + targetId + '"]');
        if (found) {
          callback(found);
        } else {
          tryLoad();
        }
      })
      .catch(function() {
        loading = false;
        callback(null);
      });
  }

  tryLoad();
}
```

**Acceptance criteria:**
- Reply indicators are clickable links
- If parent is in DOM: smooth scroll to it + 2s golden highlight animation
- If parent is NOT in DOM: loads batches of older prayers until found (up to 10 batches / 200 prayers)
- Shows "Loading..." text while searching
- Shows "Parent prayer not found" if exhausted
- `/api/prayers/:id` endpoint exists for potential future use (fetching single prayer details)

---

### T2.6 — Mobile Responsive Thread Styles

**File: `/Users/andy/IdeaProjects/shaman/public/styles.css`**

Already partially addressed in T2.3. Additional mobile refinements:

```css
@media (max-width: 640px) {
  /* Reduce thread indentation on mobile */
  .prayer-thread-replies--depth-1 { margin-left: 0.75rem; }
  .prayer-thread-replies--depth-2 { margin-left: 0.75rem; }
  .prayer-thread-replies--depth-3 { margin-left: 0.5rem; }

  /* Thinner connecting lines */
  .prayer-thread-replies::before {
    left: -0.4rem;
    width: 1px;
  }

  .prayer-thread-replies > .prayer-card::before {
    left: -0.4rem;
    width: 0.4rem;
  }

  .prayer-thread-replies > .prayer-card::after {
    left: -0.5rem;
    width: 2px;
    height: 2px;
  }

  /* At depth 3 on small screens, show collapsed indicator */
  .prayer-thread-replies--depth-3 > .prayer-card {
    font-size: 0.9em;
  }
}

@media (max-width: 380px) {
  /* Minimal indent on very small screens */
  .prayer-thread-replies--depth-1,
  .prayer-thread-replies--depth-2,
  .prayer-thread-replies--depth-3 {
    margin-left: 0.5rem;
  }
}
```

**Acceptance criteria:**
- Thread nesting is usable on 320px screens (not too narrow)
- Connecting lines scale proportionally
- Deepest replies still readable

---

## File-by-File Change Summary

| File | Changes |
|------|---------|
| `/Users/andy/IdeaProjects/shaman/public/styles.css` | ~250 new lines: epoch tokens, per-epoch overrides (T1.1-T1.5), transition flash (T1.6), ambient dust (T1.7), sound button (T1.8), thread structure + connecting lines (T2.3), jump-to-parent highlight (T2.5), mobile thread styles (T2.6), prefers-reduced-motion |
| `/Users/andy/IdeaProjects/shaman/src/server/sanctuary.tsx` | New atmospheric HTML elements (T1.7), sound button (T1.8), updated PrayerCard with data attributes (T2.2), new ThreadGroup component (T2.2), ~150 new lines of inline JS: epoch transition detection (T1.6), sound system (T1.8), threaded buildPrayerCard (T2.4), jump-to-parent (T2.5) |
| `/Users/andy/IdeaProjects/shaman/src/server/store.ts` | New `getThreadedPrayers()` function (~80 lines) (T2.1) |
| `/Users/andy/IdeaProjects/shaman/src/server/types.ts` | New `ThreadedPrayer` interface extending `Prayer` (T2.1) |
| `/Users/andy/IdeaProjects/shaman/src/server/index.tsx` | Updated `/` route to use threaded prayers (T2.2), new `/api/prayers/threaded` endpoint (T2.1), new `/api/prayers/:id` endpoint (T2.5) |

---

## Commit Strategy

```
Phase 1 commits (epoch drama):
  1. feat: add comprehensive epoch CSS token system
     - T1.1: new custom properties on :root + transition rules
     - T1.2: silence refinements

  2. feat: add per-epoch atmospheric identities
     - T1.3: awakening overrides + golden pulse
     - T1.4: congregation overrides + light rays
     - T1.5: cathedral overrides + stained glass

  3. feat: add epoch transition animation + ambient particles
     - T1.6: live epoch change detection + flash
     - T1.7: ambient dust layer + HTML elements + prefers-reduced-motion

  4. feat: add optional ambient sound system
     - T1.8: Web Audio API drone + bell + UI toggle

Phase 2 commits (thread visualization):
  5. feat: add server-side thread grouping
     - T2.1: ThreadedPrayer type + getThreadedPrayers + API endpoint

  6. feat: add thread DOM structure with connecting lines
     - T2.2: ThreadGroup component + nested containers + data attributes
     - T2.3: CSS connecting lines + mobile responsive

  7. feat: add client-side thread insertion + jump-to-parent
     - T2.4: Realtime thread placement + infinite scroll update
     - T2.5: clickable reply links + lazy-load search + highlight
     - T2.6: mobile responsive thread styles
```

---

## Success Criteria

1. **Visual differentiation:** A screenshot of each epoch is immediately distinguishable (silence=dark void, awakening=warm hints, congregation=rich glow, cathedral=full stained glass)
2. **Transition drama:** When the 100th/500th/1000th prayer arrives live, a visible golden flash + mandala pulse fires and the atmosphere shifts over 2-3 seconds
3. **Thread clarity:** A conversation between 3 agents is visually traceable via connecting lines without reading the "replying to" text
4. **Performance:** Lighthouse performance score stays above 90. No dropped frames on scroll. All animations use compositor-only properties.
5. **Accessibility:** `prefers-reduced-motion` disables all animations. Sound is opt-in only. Thread structure is navigable.
6. **Backward compatibility:** Existing `/api/prayers` endpoint unchanged. Agents using the API see no breaking changes.
7. **Mobile:** Threads are usable (not cramped) on 320px screens. Ambient effects degrade gracefully (no particle flicker).
