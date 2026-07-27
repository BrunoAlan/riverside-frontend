# Ship panel responsive

The Ship details tab was built against a single width band. On a wider monitor
than the author's the hero photo collapses into a horizontal sliver; below
1280px the two-column layout stops earning its place (§2). This makes the
section adapt across the range the app actually targets: 768px to ultrawide.

Reported by a teammate whose screen is wider than the one the tab was designed
on. The tab looks correct at ~1500px and degrades in both directions from there.

## Root cause

`ShipDetailsPanel` sizes the gallery box with `aspect-[5/2]` and caps it with
`max-h-[34rem]`. The two fight each other:

| Viewport | Card | Hero box | Height at 5:2 | Actual height | Real ratio |
| -------- | ---- | -------- | ------------- | ------------- | ---------- |
| 1512     | 1020 | 978      | 391           | 391           | 5:2        |
| 1920     | 1428 | 1386     | 554           | 544 (capped)  | 2.55:1     |
| 2560     | 2068 | 2026     | 810           | 544 (capped)  | 3.7:1      |

On `main` the scroll container is itself the flex row, so the card is
`viewport − 96 (pl-18 + pr-6) − 16 (gap) − 380 (sidebar)`. The hero sits inside
the card's own box: subtract a further 42 for `p-5` (40) and the `border` that
`components/ui/card.tsx:9` puts on every Card and this panel does not override.
That 42 is easy to forget and worth 17px of hero height — the first draft of
this spec forgot it.

Once the height caps, the box keeps widening while the height holds, so the box
ratio drifts past 5:2 and `object-cover` crops the photo to a band. Nothing is
distorted in the stretched sense — the image keeps its own aspect ratio — but
the visible slice gets thin enough that the subject leaves the frame.

The panel has no breakpoints of its own. The only `lg:` in the section is in
`ship-experience-section.tsx`, inside the modal.

## Goals

- The hero holds 5:2 at every width in range, with no cropping cliff.
- The layout collapses to one column where two columns stop fitting.
- The current appearance at ~1500px is preserved exactly, not merely
  approximated. A fix that shrinks the author's view is not a fix.

## Non-goals

- Mobile (<768px). The chat dock, LiveKit overlays and map panel would all need
  their own passes; that is a separate project.
- The other six panels. `PanelCabinSelection` and `PanelPackageSelection`
  already cap at 1400px and carry some breakpoints; the rest are untouched.
- Container queries. Correct in principle here — the card's width depends on the
  sidebar, not only on the viewport — but no other component in the repo uses
  them, and viewport breakpoints cover this layout with less novelty.
- Unit tests. `conventions/testing.md:21` puts React components in the dev
  panel, not in Vitest.

## 1. Width cap — 1600px

The content stops growing at 1600px and centers past it.

1600 rather than the 1400 used by the cabin and package panels, because the cap
determines the hero's final size:

The cap sits on the content wrapper, inside the scroll container's padding, so
the padding does not come out of it: at the cap the wrapper is a full 1600 and
the card is `1600 − 380 − 16 = 1204`, hero box `1204 − 42 = 1162`.

| Cap  | Card at cap | Hero height | Author's 1512 viewport      |
| ---- | ----------- | ----------- | --------------------------- |
| 1400 | 1004        | 385         | capped — hero 385, now 391  |
| 1600 | 1204        | 465         | under the cap — hero 391    |

A 1400 cap catches the author's screen: 1512 leaves 1416 of usable width, more
than 1400, so the wrapper clamps and the hero loses 6px against `main`. Small,
but this spec's third goal is that the current view is preserved *exactly*. At
1600 the 1512 viewport stays under the cap and renders identically.

The cap also retires the conflict outright: the hero tops out at 465px, so the
544px `max-h-[34rem]` can no longer bind. It is removed rather than left as dead
weight — leaving it would preserve exactly the coupling this spec exists to
delete.

Scroll and content split, following `PanelPackageSelection`:

```
scroll:  scrollbar-hide h-full overflow-y-auto pt-20 pr-6 pb-6 pl-18
content: mx-auto flex w-full max-w-[1600px] flex-col gap-4 xl:flex-row
```

`pt-20` clears the tab pills, `pl-18` clears the chat controls. Both stay on the
scroll element. `chat-dock.tsx:39` anchors the controls at `bottom-4 left-4`
with no breakpoints, so the 72px lane is the same at 768 as at 2560 — the
clearance needs no responsive treatment.

## 2. One column below `xl` (1280px)

At 1024 the card would be 532px wide and the hero 196px tall, next to a sidebar
holding 40% of the screen. It fits, but it reads as an afterthought. At 1280 the
card is 788px, which is the floor where two columns still earn their place.

```
sidebar: grid w-full grid-cols-1 gap-4 md:grid-cols-2 xl:w-[380px] xl:shrink-0 xl:grid-cols-1
```

Grid at every width rather than flex below `xl` and grid above it — one layout
mode with a changing column count is less to hold in your head than two.

Stacked, the amenities and experiences cards sit side by side rather than
stacking again — two full-width cards under the hero make the scroll long for no
gain.

**The flex properties move behind `xl:`.** `self-start` is the one that matters.
`align-self` acts on the cross axis, which in the column layout is horizontal —
left unprefixed it would shrink the card to its content width instead of
spanning the wrapper.

| Class        | Now    | After           | Why                                    |
| ------------ | ------ | --------------- | -------------------------------------- |
| `self-start` | always | `xl:self-start` | Cross-axis; would shrink-fit in column  |
| `flex-[2]`   | always | `xl:flex-[2]`   | Inert in column direction               |
| `shrink-0`   | always | `xl:shrink-0`   | Inert in column direction               |
| `min-w-0`    | always | always          | Still needed for truncation             |

`flex-[2]` and `shrink-0` act on the main axis, and a column container with
automatic height has no free space to distribute in either direction. They take
the prefix so the class list says what it means, not because they break
anything.

> An earlier draft of this spec claimed `flex-[2]` (`flex-basis: 0%`) would
> collapse the card to zero height in the column layout, and called that a
> correctness requirement. That is false: flex items default to
> `min-height: auto`, which gives them a content-based minimum, and an
> auto-height column container is sized by its content.
> `ship-experience-section.tsx:19` uses `flex-1` in a column container below
> `lg` and renders fine — the counterexample was in the repo the whole time.

## 3. Hero and gallery

```
hero: aspect-[5/2] min-h-72 w-full shrink-0
```

`max-h-[34rem]` is removed (§1). `min-h-72` stays: at 768 the hero box is 630px
inside the card, where 5:2 asks for 252px and the 288px floor wins. That is the
one point in range where the ratio yields, and it yields toward *less* cropping,
not more — the box gets taller than 5:2, so `object-cover` trims the sides
slightly instead of the top and bottom.

`ShipGallery` needs no structural change. Its thumbnail column already divides
whatever height the hero has. One adjustment: `w-32` → `w-28 xl:w-32`, so at
768px the column takes ~18% of the card instead of 20%.

## 4. Experience modal

Mostly sound already — `max-w-[1100px]` caps it and the sections stack at `lg:`.
Two fixes for the narrow end, where `w-[92vw]` yields ~706px at 768:

- The sticky document switcher gets `flex-wrap`. Three pills at `px-5` fit at
  706px today, but a fourth document would overflow a row that cannot wrap.
- `p-8` → `p-6 lg:p-8` on the body, and `px-8` → `px-6 lg:px-8` on the switcher,
  so 64px of horizontal padding does not eat a 706px column.

`lg:` and not `sm:`. The first draft used `sm:`, which is 640px — below the
768px floor of the supported range, so the override never applied anywhere in
range and the change was inert. 1024 is the right breakpoint on its own merits
too: it is where `ship-experience-section.tsx:15` stops stacking its sections,
so the tighter padding and the stacked layout begin together.

The modal hero stays `h-72`. It is measured against the modal's own capped
width, not the viewport, so it does not drift.

## 5. Verification

No automated tests. Verify in the dev panel at 768, 1024, 1280, 1512, 1920 and
one ultrawide, checking at each:

- The hero reads as 5:2 (or slightly taller at 768) and the subject stays framed.
- The card is visible and non-collapsed — the failure mode from §2.
- The layout is one column below 1280 and two columns at and above it.
- Content centers past 1600 without the chat controls overlapping it.
- Both experience documents open, switch and close.

The 1512 pass is a regression check against `main`, not an inspection: it must
render identically.

## Files touched

| File                        | Change                                          |
| --------------------------- | ----------------------------------------------- |
| `ship-details-panel.tsx`    | Scroll/content split, 1600 cap, `xl:` breakpoint, hero clamp removal |
| `ship-gallery.tsx`          | Thumbnail column `w-28 xl:w-32`, hero `sizes` hint |
| `ship-experience-modal.tsx` | Switcher wrap, narrow-end padding               |
