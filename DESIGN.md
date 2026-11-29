---
name: Fergie Front Door
description: The town's own front door. Clear answers, honest status pills, every fact sourced.
colors:
  background: "#ffffff"
  foreground: "#1e1a16"
  muted: "#f3efea"
  muted-foreground: "#68625e"
  faint: "#7a746f"
  secondary: "#eee7dd"
  border: "#e0d9d2"
  primary: "#121130"
  primary-foreground: "#f5f4fb"
  lavender: "#c3b9ff"
  lavender-hover: "#b3a7fb"
  plum: "#564692"
  ring: "#644fb1"
  success: "#00b065"
  success-ink: "#006e42"
  danger: "#de3b3d"
  danger-ink: "#b71824"
  caution: "#dca400"
  caution-ink: "#875814"
  vote: "#7163b2"
  vote-ink: "#5c4a9e"
typography:
  display:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  display-phone:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.375rem"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  headline-phone:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 460
    lineHeight: 1.55
  label:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.43
  nav:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.4
  control:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
rounded:
  focus: "4px"
  pill: "8px"
  button: "10px"
  inner-card: "12px"
  card: "16px"
spacing:
  gutter: "16px"
  card-padding: "16px"
  card-padding-wide: "20px"
  stack-sm: "8px"
  stack-md: "12px"
  section: "48px"
  container: "1024px"
components:
  button-primary:
    backgroundColor: "{colors.lavender}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.lavender-hover}"
  button-secondary:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "44px"
  button-dark:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.button}"
    padding: "0 20px"
    height: "44px"
  chip:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "44px"
  chip-current:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
  pill-open:
    textColor: "{colors.success-ink}"
    rounded: "{rounded.pill}"
    typography: "{typography.label}"
  pill-closed:
    textColor: "{colors.danger-ink}"
    rounded: "{rounded.pill}"
    typography: "{typography.label}"
  pill-when:
    textColor: "{colors.plum}"
    rounded: "{rounded.pill}"
    typography: "{typography.label}"
  pill-unknown:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.pill}"
  pill-stale:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.pill}"
  card:
    backgroundColor: "{colors.background}"
    rounded: "{rounded.card}"
    padding: "16px"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.button}"
    height: "44px"
---

# Design System: Fergie Front Door

## Overview

**Creative North Star: "The Bright Front Desk"**

Fergie should feel like a well-lit front desk where everything is labelled: white paper, warm ink, and one friendly lavender for the thing you can do next. The look is adapted from the Upvote "Feature Request & Voting Board" template (a visual reference only, in `design/reference/upvote/`): Manrope, bold tight headlines, parchment borders, soft cards and small coloured pills. Fergie's content, wording and behaviour are its own.

The main reader is a resident on a phone, often older, checking one thing. The answer comes first as a sentence and a row of pills (open or closed, when it changes, whether the hours may be out of date), then big Call and Directions buttons, then the source and date. Density stays low, type stays large and every control is at least 44 px.

**Key Characteristics:**
- White pages, warm near-black text, parchment borders.
- Lavender is the main button colour, always with dark text. Deep purple-black marks the current chip or nav item.
- Manrope everywhere: body at 460, headings bold with tight tracking.
- Status as pills: green open, red closed, purple "when", grey unknown, cream "may be out of date".
- Cards with 16 px corners; a lavender border when they're the answer.
- One soft lavender glow behind the home headline; nothing else glows.

## Colors

A white, warm-neutral base with one lavender for action and four state colours, each with a darker "ink" shade for text.

### Primary
- **Lavender** (#c3b9ff): primary buttons (Search, Call, Report missing), the featured answer's border, the home glow, selection. Text on it is Foreground (9.7:1).
- **Deep Purple** (#121130): the current nav item and filter chip, dark buttons (posting, admin decisions), the logo tile.
- **Plum** (#564692): links and "when" pill text. 7.8:1 on white.

### Secondary
- **Cream** (#eee7dd): chips, the "may be out of date" pill, tags and the owner's-words box.

### Tertiary
- **Success / Success Ink** (#00b065 / #006e42): "Open now", "Free", confirmations. Ink on a 10% tint is 5.7:1.
- **Danger / Danger Ink** (#de3b3d / #b71824): "Closed now", errors, Reject. 5.8:1 on its tint.
- **Caution / Caution Ink** (#dca400 / #875814): notices from the town (road closures, outages).
- **Vote / Vote Ink** (#7163b2 / #5c4a9e): board reaction count chips.

### Neutral
- **Background** (#ffffff): pages and cards.
- **Foreground** (#1e1a16): text and headings. 17:1.
- **Muted Foreground** (#68625e): secondary text: categories, addresses, sources, hints. 6:1.
- **Faint** (#7a746f): placeholders only.
- **Muted** (#f3efea): quiet fills (stat tiles, hover, the "help keep this right" panel).
- **Border** (#e0d9d2): card, input and divider borders.

### Named Rules
**The Dark Ink Rule.** Coloured text is always the ink shade on its own 10–25% tint, never the bright base. The reference's bright pill text failed 4.5:1; ours never does.

**The One Lavender Rule.** Lavender means "do this". It fills the page's main button and outlines the answer card, and nothing decorative except the home glow.

## Typography

**Display and body font:** Manrope (loaded with `next/font`, variable weight), with the system sans as fallback.

**Character:** a friendly geometric sans that is bold and tight in headings and calm at the 460 body weight.

### Hierarchy
- **Display** (700, 2.375rem on phones to 3.5rem, 1.08, -0.03em): the home headline only.
- **Headline** (700, 1.75–2.25rem rising to 3rem, 1.1, -0.02em): page h1s and the business name.
- **Title** (700, 1.125–1.5rem, 1.25): card names, section headings.
- **Body** (460, 1.0625rem / 17 px, 1.55): all reading text. Inputs are at least 16 px.
- **Label** (600, 0.875rem): pills, chips, hints, sources.
- **Nav** (600, 0.9375rem): main nav pills.
- **Control** (600, 1rem): text in buttons and inputs; the floor that keeps iPhones from zooming into fields.
- **Phone steps:** page h1s are 1.75rem on phones (Headline-phone) and the home headline 2.375rem (Display-phone), rising at 640 px.

### Named Rules
**The Heading Weight Rule.** Headings are bold (700) with negative tracking; body stays at 460. Never use medium or semibold for page headings.

## Layout

One column on phones with 16 px gutters and no sideways scrolling; a centred 1024 px column on wider screens. The home page is a two-column hero from 1024 px (copy and search on the left, a stack of essentials cards on the right) and stacks on phones. Cards sit 12 px apart; sections 48 px apart. Long filter rows scroll sideways inside themselves on phones; the main nav wraps.

## Elevation & Depth

Mostly flat: white cards on white, separated by parchment borders. Two lifts only: the featured answer card and the home essentials stack carry a long, soft shadow (`0 20px 60px -12px` at low opacity), and link cards gain a small soft shadow on hover.

### Named Rules
**The Two Lifts Rule.** Only the answer card and the home preview stack float. Everything else is a bordered card.

## Shapes

Gently rounded: 8 px pills and chips, 10 px buttons and inputs, 12 px inner cards, 16 px cards. Focus rings are 3 px deep purple with 4 px corners.

## Components

### Buttons
- **Shape:** 10 px corners, at least 44 px tall (48 px for Call, Directions and the home Search).
- **Primary:** Lavender with Foreground text; hover deepens the lavender and adds a soft lavender shadow. The home Search adds an arrow icon that nudges right on hover.
- **Secondary:** white with a Border outline and Foreground text; hover fills Muted.
- **Dark:** Deep Purple with light text, for posting and admin decisions.
- **Danger:** white with a red outline and Danger Ink text (Reject).

### Chips
- **Style:** Cream fill, 8 px corners, semibold 14 px, 44 px tall.
- **Current:** Deep Purple fill with light text, announced as the current page.

### Status pills (signature component)
A row of small pills replaces any single badge: the state (Open now / Closed now / Hours unknown), the change (purple: "Opens tomorrow at 11 a.m.", "Closes at 6 p.m."), and when the hours are over 90 days old a cream "May be out of date: checked Mar 2025" pill. Large pills (16 px) on the answer card and business page.

### Cards / Containers
- **Corner Style:** 16 px.
- **Background:** white.
- **Border:** 1 px Border; link cards warm to Lavender on hover; the answer card has a Lavender border and the long soft shadow.
- **Internal Padding:** 16 px, 20 px from 640 px.

### Inputs / Fields
- **Style:** white, 1 px Border, 10 px corners, 44 px tall (56 px on the home search, with a search icon inside).
- **Focus:** the global 3 px Deep Purple ring.
- **Error / Success:** a 16 px-rounded box on a 10% Danger or Success tint with the ink shade for text.

### Navigation
- **Header:** white with a bottom border. The wordmark is a Deep Purple tile with an open-door icon, then "Fergie" bold and "Front Door" in Muted Foreground. Signed-in users see their name, an Admin or Owner pill, and an icon-only Sign out button (44 px, labelled).
- **Nav:** pills; the current section is Deep Purple with light text. Wraps on phones.

### Empty state
Centred in a dashed card: a soft icon tile, one line of plain words, then the action (Report missing, or Show everything).

## Do's and Don'ts

### Do:
- **Do** lead with the answer as a sentence and a row of status pills.
- **Do** use the ink shade for any coloured text and keep every text colour at 4.5:1 or better.
- **Do** keep Call and Directions full width on phones.
- **Do** show each fact's source and date in Muted Foreground under it.

### Don't:
- **Don't** put an uppercase label or kicker above a heading (the reference does; Fergie doesn't).
- **Don't** use bright state colours for text, or colour alone for status: pills always have words.
- **Don't** add dot grids, glass blur or more glows.
- **Don't** give claimed or paying businesses a different card, pill or position.
