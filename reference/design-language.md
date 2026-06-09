# Reference — Design Language

**Why this doc exists:** the visual language is already designed and shipped in the prototype
(`app/styles.css` + `app/app.jsx` `themeVars()`). This captures those tokens self-contained so backend
JSON and any future UI work stay on-brand. **Deliberately NOT picking a new remote design system** —
the aesthetic is settled and approved in the chat transcript; introducing another would conflict
(Rule 7). **Update when:** `styles.css` tokens change.

## Mood
Warm, calm, premium, reassuring — never loud or clinical. Beige/cream canvas, soft periwinkle-blue +
blush-pink accents used sparingly. Low density, lots of breathing room. Audience: anxious first-time
moms who should feel supported, not overwhelmed.

## Typography
- **Serif (numbers, headers, week numbers):** `Newsreader` (Google Fonts), weights 400/500/600.
- **Sans (UI/body):** `Hanken Grotesk`, weights 400/500/600/700.
- Letter-spacing `-0.01em` on body; eyebrows uppercase `0.14em`.
- Scale: h1 30px / h2 22px / body 15px / small 13px / eyebrow 11.5px; hero week number up to 62px serif.

## Color tokens (OKLCH — base/default theme)
Set as CSS vars on `.pc-root`; runtime-tunable via Tweaks (warmth slider + accent soft/balanced/vivid).
```
--bg        oklch(0.968 0.012 76)     canvas (warm beige)
--surface   oklch(0.995 0.006 80)     cards
--surface-2 oklch(0.945 0.016 74)     chips / insets
--ink       oklch(0.305 0.018 56)     primary text
--ink-soft  oklch(0.43 0.018 58)      secondary text
--muted     oklch(0.585 0.016 60)     tertiary
--faint     oklch(0.72 0.012 64)      placeholders/icons
--line      oklch(0.90 0.012 72)      borders
--blue      oklch(0.66 0.115 256)     periwinkle accent
--blue-soft oklch(0.93 0.045 252) / --blue-tint oklch(0.965 0.022 252)
--pink      oklch(0.74 0.10 12)       blush accent
--pink-soft oklch(0.93 0.045 14)  / --pink-tint oklch(0.97 0.02 16)
```
Status (used for both food verdicts and lab values):
```
safe     oklch(0.62 0.11 150)  bg oklch(0.95 0.045 150)
moderate oklch(0.74 0.115 85)  bg oklch(0.955 0.06 90)    (food: "Limit")
caution  oklch(0.70 0.13 55)   bg oklch(0.955 0.055 60)
avoid    oklch(0.62 0.155 25)  bg oklch(0.95 0.045 22)
```
Lab value status maps: `normal→safe`, `borderline→moderate`, `low→caution`, `high→avoid`.

## Spacing, radius, density
- Density tokens (Tweaks: cozy/regular/roomy). Regular: `--gap 18px`, `--pad 20px`, `--card-pad 18px`,
  `--radius 24px`, `--radius-sm 16px`. Hero radius 28px.
- Cards: soft double shadow `0 1px 2px rgba(60,50,40,.04), 0 6px 22px -12px rgba(70,55,40,.16)`.

## Voice / tone (copy)
Gentle, plain-language, second person ("your baby," "a little low"). Reassure first, then inform.
Avoid alarming or absolute medical phrasing. Every medical statement is paired with a soft
"confirm with your provider." Verdicts are stated in words, not color alone (chat decision: rows show
**Safe / Limit / Caution / Avoid** labels, not just dots).

## Components already built (reuse, don't reinvent)
iOS device frame (`ios-frame.jsx`), Tweaks panel (`tweaks-panel.jsx`), `BabyVisual` (photo/fruit/
illustration), `ProgressRing`, `Badge`, status pills, week scrubber, trend mini-chart, checklists with
strike-through, milestone timeline. Icons are inline SVG line set in `icons.js`.

## Backend implication
API JSON should carry the **status enum strings** the client already maps to these tokens
(`safe|moderation|caution|avoid` for food; `normal|low|high|borderline` for labs) — don't invent new
status vocabularies; match `app/data.js` so the existing styling applies unchanged.
