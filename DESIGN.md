---
name: Fergie Front Door
description: The town's own front door. Plain answers, honest door signs, every fact sourced.
colors:
  limestone-50: "#faf7f1"
  limestone-100: "#f2ece1"
  limestone-200: "#e4dac8"
  limestone-300: "#cbbda4"
  ink: "#1f2a2a"
  ink-soft: "#4a5553"
  ink-faint: "#646d6b"
  river: "#1e5a5c"
  river-dark: "#164446"
  brick: "#9c3d24"
  brick-dark: "#7d2f1b"
  moss: "#3f6b3a"
  paper: "#ffffff"
  chart-muted: "#8c8170"
typography:
  display:
    fontFamily: "Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.25
  headline:
    fontFamily: "Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontFamily: "Iowan Old Style, Palatino Linotype, Palatino, Georgia, serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
  control:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.5
  sign-detail:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.375
rounded:
  focus: "4px"
  sign: "8px"
  control: "8px"
  card: "12px"
  pill: "9999px"
spacing:
  gutter: "16px"
  card-padding: "16px"
  stack-sm: "8px"
  stack-md: "12px"
  stack-lg: "32px"
  container: "1024px"
components:
  button-primary:
    backgroundColor: "{colors.river}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.river-dark}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.river}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  input-search:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "48px"
  chip-category:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  chip-suggestion:
    backgroundColor: "{colors.limestone-100}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  card-business:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "16px"
  sign-open:
    backgroundColor: "{colors.moss}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sign}"
    typography: "{typography.label}"
  sign-closed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.limestone-50}"
    rounded: "{rounded.sign}"
    typography: "{typography.label}"
  sign-unknown:
    backgroundColor: "{colors.limestone-100}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sign}"
    typography: "{typography.label}"
---

# Design System: Fergie Front Door

## Overview

**Creative North Star: "The Main Street Window"**

Fergie should feel like walking down the town's limestone main street: every business shows its door sign and its hours in the window, plainly and honestly, and nothing shouts. The look is warm paper and stone, with deep river teal for anything you can act on and brick for warnings and closed signs. Pages read like a well-kept shop window, not a startup dashboard or an ad feed.

Density is low and the type is large because the main reader is a resident on a phone, often older, checking one thing mid-errand. The answer comes first (open or closed, today's hours, Call and Directions), and the source and date of every fact sit right under it in smaller, softer type. Serif headings give each business and event a name-on-the-awning quality; body text stays in the system sans for speed and legibility on slow rural data, with no web fonts to download.

**Key Characteristics:**
- Warm limestone background, white cards, deep ink text.
- One action colour (river teal) and one warning colour (brick). Green (moss) only means "open".
- Serif names and headings, sans body at 17 px.
- Flat surfaces: borders and tone, almost no shadows.
- The enamel door sign on every business, card and page.
- Tap targets at least 44 px, primary actions 48 px on business pages.

## Colors

A small, warm palette taken from the town itself: limestone, river and brick, with moss green kept for one meaning only.

### Primary
- **River Teal** (#1e5a5c): the action colour. Primary buttons (Search, Call), links, the town name, selection highlight and the browser theme colour. 7.9:1 on white.
- **Deep River** (#164446): hover and pressed state for River Teal, and large figures on dashboards.

### Secondary
- **Brick** (#9c3d24): focus rings, notices from the town (road closures, outages), errors and Reject. Reads as "look out", never as decoration or as a button colour.
- **Burnt Brick** (#7d2f1b): text on warnings and errors, and the "Permanently closed" sign.

### Tertiary
- **Moss** (#3f6b3a): the "Open now" sign and success confirmations. Nothing else is green.

### Neutral
- **Limestone 50** (#faf7f1): page background.
- **Limestone 100** (#f2ece1): header and footer band, suggestion chips, the unknown-hours sign, stat tiles.
- **Limestone 200** (#e4dac8): card borders, dividers, nav hover.
- **Limestone 300** (#cbbda4): input and chip borders.
- **Paper** (#ffffff): cards, inputs and the closed sign.
- **Ink** (#1f2a2a): body text and headings, and the field of the "Closed" door sign.
- **Soft Ink** (#4a5553): secondary text such as categories, addresses, sources and hints. 7.5:1 on white.
- **Faint Ink** (#646d6b): placeholder text in fields only. 5.3:1 on white.
- **Chart Stone** (#8c8170): non-highlighted bars on the admin charts only. Highlighted bars use River Teal.

### Named Rules
**The One Meaning Rule.** Each colour has one job. River means "you can act", brick means "look out", moss means "open". A colour never borrows another's meaning for decoration, and brick is never a button.

**The Door Sign Rule.** Open status is always shown as the door sign, with words ("Open now", "Closed now", "Hours unknown"). Colour backs the words up and never replaces them.

## Typography

**Display Font:** Iowan Old Style (with Palatino, Georgia, serif)
**Body Font:** the system sans (ui-sans-serif, system-ui, Segoe UI, Roboto)

**Character:** a bookish serif for the names of places and things, like painted lettering on an awning, paired with the phone's own sans for everything you read quickly. Neither needs a font download.

### Hierarchy
- **Display** (600, 1.875rem on phones up to 2.25rem, 1.25): the one question at the top of the home page.
- **Headline** (600, 1.875rem, 1.25): every page's h1, in the serif.
- **Title** (600, 1.25rem to 1.5rem, 1.375): business and event names on cards, in the serif.
- **Body** (400, 1.0625rem / 17 px, 1.55): all reading text. Inputs are at least 16 px so iPhones don't zoom.
- **Label** (500, 0.875rem): categories, sources, hints, counts. Section headings inside pages use the sans at 1.125rem, semibold; section headings on the home page and dashboards use the serif at 1.5rem.
- **Control** (500, 1rem): text in buttons, inputs and chips, so iPhones never zoom into a field.
- **Sign detail** (500, 0.9375rem): the "Opens tomorrow at 11 a.m." line inside a small door sign.

Figures on dashboards are sans with even-width (tabular) digits. Headings wrap evenly (`text-wrap: balance`) and paragraphs avoid a lone last word (`text-wrap: pretty`).

### Named Rules
**The Awning Rule.** Serif is for names (businesses, events) and headings only. Buttons, labels, numbers and body text stay in the sans.

## Layout

One column on phones with 16 px side gutters, never sideways scrolling. Filter rows that can grow (directory categories while browsing, suggestion chips) may scroll sideways inside themselves; short filter sets and the main nav wrap instead, so nothing is hidden off the edge. Content sits in a centred 1024 px column on wider screens. Business results become two columns from 640 px up. Vertical rhythm is 8 to 12 px inside a card or group and 24 to 32 px between page sections. The header stacks on phones (name and account links, then search, then the nav) and runs in one row from 640 px. The home page has its own large search, so the header search steps aside there; on results pages the header search keeps the question. Suggestion chips scroll sideways in a single row on phones so the answer card stays above the fold.

## Elevation & Depth

Flat by default. Depth comes from tone (white cards on limestone) and 1 px limestone borders, not shadows. The only shadow is a faint `shadow-sm` on the featured answer card, which also gets a 2 px River Teal border so it reads as "this is your answer".

### Named Rules
**The Flat Window Rule.** Surfaces don't float. Highlight something with a border or tone; shadows are reserved for the single featured answer.

## Shapes

Gently rounded, never pill-shaped buttons. Door signs have 8 px corners and a thin keyline inset 4 px from the edge, like an enamel sign. Focus rings round to 4 px. Buttons and inputs use 8 px. Cards and notice boxes use 12 px. Chips are fully rounded pills, which separates them from buttons at a glance. Borders are 1 px for structure and 2 px for meaning: the featured card, the door signs, secondary buttons and status boxes.

## Components

### Buttons
- **Shape:** gently rounded (8px).
- **Primary:** River Teal with white semibold text, at least 44 px tall (48 px for Call and Directions on business pages and for Search on the home page), 20 to 24 px side padding.
- **Hover / Focus:** hover darkens to Deep River. Focus shows a 3 px Brick outline with a 2 px offset, on every focusable element.
- **Secondary:** white with a 2 px River Teal border and River Teal text (Directions when Call is present, Website, Book). Hover adds a 5% River tint.
- **Quiet:** text-style River Teal links with an underline, for "See listing", "Edit", "Sign out".

### Chips
- **Category chips:** white pill with a Limestone 300 border, the category name and a soft count. Hover turns the border and text River Teal.
- **Suggestion chips:** Limestone 100 pill, no border ("Is the pharmacy open?"). They're one-tap questions.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** white on the limestone page.
- **Shadow Strategy:** none, except the featured answer card (see Elevation & Depth).
- **Border:** 1 px Limestone 200; the featured card is 2 px River Teal.
- **Internal Padding:** 16 px, 20 px on the featured card from 640 px up.

### Inputs / Fields
- **Style:** white, 1 px Limestone 300 border (2 px on the home search), 8 px corners, at least 44 px tall (48 px on the home search, at 18 px text).
- **Focus:** the global 3 px Brick outline.
- **Error / Success:** a 12 px-rounded box with a 2 px border and a 10% tint: Brick for errors (with a list of what to fix), Moss for confirmations (with a link to the next step).

### Navigation
- **Style:** a Limestone 100 band under the header with sans, medium-weight links in Soft Ink, each at least 44 px tall. Hover tints the link Limestone 200. The section you're in is white with a 1 px Limestone 300 ring, semibold, and announced as the current page. Role links: "Your businesses" in River Teal for owners; "Review queue" and "Insights" in Deep River for admins. The row wraps on phones rather than scrolling.

### Door Sign (signature component)
The open/closed answer, made like the enamel sign hanging on a shop door: a solid sign with 8 px corners and a thin keyline inset 4 px, the big word on top in bold, letter-spaced capitals, and the "back at" line underneath in normal case.
- **Open now:** Moss field, white text, white keyline. Detail: "Closes at 6 p.m."
- **Closed now / Closed for the season:** Ink field, Limestone 50 text and keyline. Detail: "Opens tomorrow at 11 a.m."
- **Hours unknown / By appointment:** Limestone 100 field, Ink text, dashed Ink keyline. Detail: "Call ahead to check".
- **Permanently closed:** Burnt Brick field, white text.
- **Stale hours** (last confirmed over 90 days ago): the keyline turns dashed and a third line on the sign says "Last confirmed Mar 2025: call ahead". The doubt sits on the answer, not in a footnote.

The large sign (18 px) is used on the featured answer and the business page; the small one (14 px word, 15 px detail) on cards and the home page's essentials.

## Do's and Don'ts

### Do:
- **Do** put the answer first: a sentence ("Riverside Pharmacy is closed now. Opens tomorrow at 11 a.m."), the door sign, Call and Directions, then the source and date.
- **Do** show each fact's source and date in Soft Ink right under it, and flag hours older than 90 days on the door sign itself.
- **Do** keep every tap target at least 44 px, and body and input text at least 16 px.
- **Do** use the serif only for names and page headings.
- **Do** end every main action with a confirmation box that says what happened and links to what's next.

### Don't:
- **Don't** use green for anything except "open" and success.
- **Don't** add shadows, gradients or glass effects to cards; use tone and borders.
- **Don't** show open status by colour alone; the sign always has words.
- **Don't** give claimed or paying businesses a different card, badge or position in results.
- **Don't** put a label above a heading. Kinds, dates and places go in a meta line after the title ("Looking for · Downtown · Nov 19"). Uppercase is for the door sign only.
- **Don't** use brick for a button, a closed sign or navigation.
