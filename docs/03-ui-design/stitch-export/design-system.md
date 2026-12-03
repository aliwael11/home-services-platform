---
name: "AL TAMAYOZ Design System"
description: "Modern, trustworthy Arabic RTL mobile design system for AL TAMAYOZ home services in Asir, Saudi Arabia."
---

## Overview

**AL TAMAYOZ** is a premium home services mobile application serving households across the Asir region of Saudi Arabia (Abha, Khamis Mushait, and surrounding cities) with professional cleaning, pest control, and pigeon-repellent installation.

The visual direction is **Corporate / Modern Minimalism**: crisp white surfaces floating over a soft cool-neutral canvas, anchored by a deep, trustworthy emerald teal and accented sparingly with warm gold exclusively for promotional offers and star ratings. Generous whitespace, simple line icons, and clear Arabic typography convey reliability, cleanliness, and calm professionalism.

## Colors

The palette pairs a deep emerald teal primary (`#0B7A63`) and lighter gradient companion (`#10957A`) with a soft teal tint (`#E2F3EE`) for active chips, icon badges, and subtle highlights. Warm gold (`#B9862A`) is reserved strictly for promotional banners, offer badges, and customer ratings.

- **Primary & Soft Teal:** Used for primary CTAs, active navigation states, brand headers, and icon containers.
- **Gold Accent:** Used exclusively for offers, discounts, and star ratings. Never used for standard buttons or body copy.
- **Neutrals:** Pure white (`#FFFFFF`) elevated cards sit on a `#F6F8F7` background, separated by `#E1E7E4` borders, with `#13201B` primary ink and `#5D6D67` muted secondary text.

```yaml
colors:
  primary: "#0B7A63"
  on-primary: "#FFFFFF"
  primary-light: "#10957A"
  on-primary-light: "#002018"
  primary-soft: "#E2F3EE"
  on-primary-soft: "#0B7A63"
  accent: "#B9862A"
  on-accent: "#13201B"
  accent-soft: "#FDF6E9"
  on-accent-soft: "#7A5512"
  background: "#F6F8F7"
  on-background: "#13201B"
  surface: "#FFFFFF"
  on-surface: "#13201B"
  surface-variant: "#EEF2EE"
  on-surface-variant: "#5D6D67"
  muted: "#5D6D67"
  outline: "#E1E7E4"
  outline-strong: "#BDC9C3"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  success: "#0B7A63"
  on-success: "#FFFFFF"
  status-new-soft: "#EFF6FF"
  on-status-new-soft: "#1E40AF"
  status-confirmed-soft: "#F5F3FF"
  on-status-confirmed-soft: "#5B21B6"
  status-onway-soft: "#FEF3C7"
  on-status-onway-soft: "#92400E"
  status-progress-soft: "#FDF6E9"
  on-status-progress-soft: "#7A5512"
  status-completed-soft: "#E2F3EE"
  on-status-completed-soft: "#0B7A63"
  status-cancelled-soft: "#FFF7ED"
  on-status-cancelled-soft: "#9A3412"
```

## Typography

All Arabic and Latin interface copy uses **IBM Plex Sans Arabic**, chosen for its clean geometric proportions, crisp Arabic diacritic rendering, and harmonious pairing with Latin brand lettering ("AL TAMAYOZ") and tabular numerals for prices and countdowns.

- **Directionality:** Full Right-to-Left (`dir="rtl"`) on `<html>`, with `lang="ar"`. The brand name `AL TAMAYOZ` always remains in English Latin uppercase letters.
- **Icons:** Simple, uniform line icons using Material Symbols Outlined (`24px` standard, `20px` in compact chips/headers).

```yaml
typography:
  display-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: 0px
  display-md-mobile:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: 0px
  headline-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-sm:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  label-md:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Designed mobile-first for a `390px` iPhone viewport with generous outer margins (`20px`–`24px`) and clean vertical breathing room between sections. Multi-card service catalogs use a balanced `2-column` CSS Grid (`grid-cols-2`) with `12px`–`16px` gutters and equal-height cards.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 24px
  page-margin: 20px
```

## Elevation & Depth

Cards and floating controls rely on **subtle ambient shadows** (`0 4px 16px rgba(19, 32, 27, 0.05)`) paired with crisp `1px` `#E1E7E4` borders on white surfaces (`#FFFFFF`) against the `#F6F8F7` page canvas. Never use heavy drop shadows or glassmorphic blurs.

## Shapes

Consistent, approachable geometry: `16px` rounded corners on service cards and promotional banners, `12px` rounded corners on buttons, phone inputs, and OTP digit boxes, and `9999px` pill rounding on category chips and location badges.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel calm, immediate, and reassuring. Button presses and chip selections respond within `120ms`, while screen and banner transitions decelerate smoothly without bouncing or looping.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, respectful, and reassuring Saudi Arabic (natural Gulf/Saudi phrasing such as "أهلاً عبدالله", "بيتك نظيف وآمن", "أدخل رقم جوالك وهنرسل لك رمز تحقق").
- **Brand & Currency:** Keep `AL TAMAYOZ` in English Latin uppercase everywhere. Format all prices in Saudi Riyals with Arabic symbol: `450 ر.س`, `يبدأ من 450 ر.س`, or `معاينة مجانية`.
- **Numbers:** Use Western/Latin digits (`0-9`) with `tabular-nums` for phone numbers, OTP digits, countdowns (`0:45`), and prices (`450 ر.س`) for maximum clarity.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
