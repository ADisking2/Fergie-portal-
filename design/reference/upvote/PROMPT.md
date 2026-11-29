# Prompt: restyle Fergie to match this reference

Paste this into Claude Code from the repo root.

---

Restyle the Fergie web app to match the design in `design/reference/upvote/` (a Lovable template, used as a visual reference only). Read its `README.md`, `src/styles.css`, `src/components/landing/LandingPage.tsx`, `src/components/board/*` and `src/components/ui/{button,badge,card}.tsx` first.

**Rules**
- Change only styling and layout. Don't change features, routes, data, server logic, permissions or any factual text (hours, sources, "may be out of date", "Hours unknown").
- Don't copy the template's features, its wording or its Supabase code. Fergie's content and behaviour stay as they are.
- Don't import anything from `design/`. It's excluded from the build; copy patterns into our own components instead.
- Keep everything mobile-first and accessible: 4.5:1 contrast, visible focus rings, 44px tap targets, Call and Directions full-width on phones.
- Use the Impeccable skill: `shape` before you start, `critique` midway, `polish` at the end.

**Match from the reference**
1. **Tokens:** copy the colour variables, radius and status colours from `styles.css` into our `globals.css` and wire them into Tailwind. Use Manrope via `next/font` at body weight 460.
2. **Home page:** follow the `LandingPage.tsx` layout: big bold tight headline, muted subline, lavender primary button with an arrow plus an outlined secondary button, soft gradient glow, and a stacked preview of real Fergie business cards below.
3. **Header and nav:** style like `board/Header.tsx`, with a Fergie wordmark in the same style as `UpvoteLogo.tsx`.
4. **Search and filters:** style the directory search, categories and Open now filter like `FilterBar.tsx`.
5. **Cards:** businesses, board posts, events and review-queue items follow `FeatureRequestCard.tsx`: bold title, short muted text, a row of small pills.
6. **Pills:** map our states onto `StatusBadge.tsx` styling: Open now = green, Closed = red, Opens at = purple, Hours unknown = grey, "may be out of date" = cream.
7. **Board reactions:** style them like the count chips in `UpvoteButton.tsx`.
8. **Empty states:** follow `EmptyState.tsx`, keeping our "Report missing" button.
9. **Buttons and badges:** follow `ui/button.tsx` and `ui/badge.tsx`.

**Order:** do one page at a time (home, directory, business page, board, events, login, owner dashboard, admin pages). After each page, run `npm test` and the smoke test, check it at 375px wide, and commit.

At the end, add this to `submission/SUBMISSION.md` under "Work we didn't make": *Lovable "Feature Request & Voting Board" template, used as a visual design reference only.* Then push.
