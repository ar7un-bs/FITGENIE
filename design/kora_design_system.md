---
name: "Kora — Feel-Good Wellness Design System"
description: "An approachable, inclusive, light-first mobile design system for Kora, an AI-powered personalized fitness and nutrition companion."
---

## Overview

Kora is a general-wellness mobile application designed for everyday adults of all fitness levels. Rather than feeling like a cold clinical tracker or an intense gym-bro dashboard, Kora feels warm, encouraging, and effortlessly readable. It pairs a **Crisp Bento** layout—flat tonal surfaces with clean 1px hairline borders—with vibrant **Cobalt** primary actions and **Warm Honey** highlights to make daily meal logging, workouts, and habit check-ins feel rewarding.

## Colors

The palette pairs a confident **Cobalt** primary (`#003EA5` / `#2356C7`) with a sunlit **Warm Honey** secondary (`#815600` / `#FCB339`) on soft, airy light surfaces (`#FAF8FF` / `#FFFFFF`). Semantic status colors (`success`, `warning`, `error`) are reserved strictly for state feedback, never decoration.

- **Primary (Cobalt):** Drives primary calls to action, active navigation states, and key progress indicators.
- **Secondary (Warm Honey):** Highlights streaks, weekly review nudges, and celebratory moments.
- **Tertiary (Terracotta):** Supports macro differentiation and secondary wellness accents.

```yaml
colors:
  accent: "#FCB339"
  success: "#1B6E42"
  on-success: "#FFFFFF"
  success-container: "#D3F4DF"
  on-success-container: "#0B4627"
  warning: "#945200"
  on-warning: "#FFFFFF"
  warning-container: "#FFE8CC"
  on-warning-container: "#5C3200"
  light:
    primary: "#003EA5"
    on-primary: "#FFFFFF"
    primary-container: "#2356C7"
    on-primary-container: "#CCD7FF"
    secondary: "#815600"
    on-secondary: "#FFFFFF"
    secondary-container: "#FCB339"
    on-secondary-container: "#6C4700"
    tertiary: "#7B2E00"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#A13F00"
    on-tertiary-container: "#FFCDB8"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF8FF"
    on-background: "#191B22"
    surface: "#FAF8FF"
    surface-dim: "#D9D9E3"
    surface-bright: "#FAF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3FD"
    surface-container: "#EDEDF7"
    surface-container-high: "#E8E7F1"
    surface-container-highest: "#E2E2EC"
    on-surface: "#191B22"
    surface-variant: "#E0E2F2"
    on-surface-variant: "#434653"
    outline: "#737685"
    outline-variant: "#C3C6D6"
    inverse-surface: "#2E3038"
    inverse-on-surface: "#F0F0FA"
    inverse-primary: "#B3C5FF"
  dark:
    primary: "#B3C5FF"
    on-primary: "#002A77"
    primary-container: "#2356C7"
    on-primary-container: "#CCD7FF"
    secondary: "#FFBA4B"
    on-secondary: "#442B00"
    secondary-container: "#CB8901"
    on-secondary-container: "#422A00"
    tertiary: "#FFB695"
    on-tertiary: "#571F00"
    tertiary-container: "#A13F00"
    on-tertiary-container: "#FFCDB8"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#11131A"
    on-background: "#E2E2EC"
    surface: "#11131A"
    surface-dim: "#11131A"
    surface-bright: "#373941"
    surface-container-lowest: "#0C0E15"
    surface-container-low: "#191B22"
    surface-container: "#1E1F26"
    surface-container-high: "#282A31"
    surface-container-highest: "#33343C"
    on-surface: "#E2E2EC"
    surface-variant: "#434653"
    on-surface-variant: "#C3C6D6"
    outline: "#8D909F"
    outline-variant: "#434653"
    inverse-surface: "#E2E2EC"
    inverse-on-surface: "#2E3038"
    inverse-primary: "#2456C7"
```

## Typography

Kora uses **Outfit** for display and headline levels—its friendly geometric proportions feel optimistic without being childish—paired with **Commissioner** for body text and UI labels, delivering crisp legibility at small mobile sizes. **Red Hat Mono** is available for structured timestamps or technical codes. All numeric metrics, calorie counts, and timestamps use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Outfit"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Outfit"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Outfit"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Outfit"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.25px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Kora is a mobile-first application targeting a `390px` viewport with a **Fluid Grid** layout (`16px` page margins, `12px`–`16px` card gutters). On larger viewports (`768px` and `1280px`), content centers within a `max-w-lg` or multi-column bento container. All spacing follows an `8px` base step with a `4px` half-step for compact inner padding.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Kora uses **Crisp Bento** layering: hierarchy comes from tonal surface contrast (`surface` → `surface-container-low` → `surface-container-lowest`) paired with clean `1px` hairline borders (`outline-variant`). Avoid heavy drop shadows; reserve subtle elevation only for the sticky bottom navigation bar and floating action sheets.

## Shapes

Cards use a crisp `14px` corner radius (`rounded-lg`), buttons and interactive inputs use `10px` (`rounded-md`), and status badges, filter chips, and quick-add pills use `9999px` (`rounded-full`). Nested elements inside padded cards step down to `10px` or `8px`.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 10px
  lg: 14px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, light, and responsive. Button taps and chip toggles settle in `120ms`, while cards or bottom sheets enter with a smooth `220ms` deceleration curve. Only `transform`, `opacity`, and color properties animate, and `prefers-reduced-motion` is respected.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Encouraging, plain-spoken, and non-judgmental. Celebrate small wins ("2 of 3 check-ins done today") and never shame missed days.
- **Capitalisation:** Sentence case for all headings, card titles, buttons, and navigation labels.
- **Button and action labels:** Verb-first and specific (`Log meal`, `Start workout`, `Add 250 ml`, `Review plan`), never generic (`OK`, `Submit`).
- **Missing data & units:** Always display explicit units (`kcal`, `g`, `ml`, `hrs`, `kg`). Show `"Not logged"` for unrecorded items rather than `0`.
- **AI transparency:** Clearly label AI-estimated values as estimates and invite user confirmation.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
