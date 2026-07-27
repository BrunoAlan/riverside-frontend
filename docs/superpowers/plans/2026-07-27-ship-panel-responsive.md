# Ship Panel Responsive Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Ship details tab hold its layout from 768px to ultrawide, instead of only around 1500px.

**Architecture:** Split the panel's scroll container from its content container so the scroll half keeps the viewport clearance while the content half caps at 1600px and centers. Remove the `max-height` that fights the hero's aspect ratio. Move the two-column flex properties behind `xl:` so the layout collapses to one column below 1280px.

**Tech Stack:** Next.js 15 (App Router), React 19, Tailwind CSS v4, shadcn/ui primitives.

Spec: `docs/superpowers/specs/2026-07-27-ship-panel-responsive-design.md`
Branch: `fix/ship-panel-responsive` (already checked out, spec already committed)

## Global Constraints

- **Package manager is `pnpm`.** Never invoke `npm` or `yarn`.
- **Never edit `components/ui/`.** Those are shadcn primitives.
- **React components are not unit-tested** in this repo (`conventions/testing.md:21`). Verification is the dev panel. Do not add `.test.tsx` files.
- **`pnpm test` must stay at 26 files / 245 tests passing.** These are `lib/**` tests; a change here that moves that number means something broke.
- **Commits follow Conventional Commits**, lowercase, subject says *why* (`conventions/git-workflow.md`).
- **Do not push or open a PR** as part of this plan. The branch stays local until the human says otherwise.
- Exact values from the spec, to be used verbatim: cap `max-w-[1600px]`, breakpoint `xl` (1280px), hero `aspect-[5/2] min-h-72`, sidebar `xl:w-[380px]`.

## File Structure

| File | Responsibility | Tasks |
| ---- | -------------- | ----- |
| `components/panels/ship/ship-details-panel.tsx` | Panel shell: scroll, clearance, width cap, two-column↔one-column | 1, 2 |
| `components/panels/ship/ship-gallery.tsx` | Hero + thumbnail column sizing | 3 |
| `components/panels/ship/ship-experience-modal.tsx` | Document modal at the narrow end | 4 |

No new files. No files split — all three are under 100 lines and single-purpose already.

## How to verify visually (used by every task)

```bash
pnpm dev
```

Open http://localhost:3000, press **⌘/Ctrl+D** for the dev panel, choose the mock named in the task:

- `Ship details tab` — the panel itself
- `Ship details — culinary document` — modal, 7 sections
- `Ship details — wellness document` — modal, shorter

Resize with devtools device toolbar (⌘⇧M) set to Responsive.

---

### Task 1: Cap the content width and remove the hero's height clamp

This is the reported bug. After this task wide monitors are fixed; narrow ones are not yet (Task 2).

**Files:**
- Modify: `components/panels/ship/ship-details-panel.tsx:29-48`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: the `<div className="mx-auto flex w-full max-w-[1600px] gap-4">` content wrapper that Task 2 turns into the responsive row, and a hero div with no `max-h` for Task 3 to size against. Component props are unchanged — `ShipDetailsPanelProps` keeps `openExperienceId`, `onOpenExperience`, `onCloseExperience`.

- [ ] **Step 1: Confirm the bug first**

Run `pnpm dev`, load the `Ship details tab` mock, set the responsive viewport to **2560 × 1200**. The hero photo should read as a thin horizontal band — the subject is cropped out. Screenshot it or just note it; this is the before.

- [ ] **Step 2: Split the scroll container from the content container**

In `ship-details-panel.tsx`, replace the opening of the scroll div and its comment:

```tsx
      {/* pt-20 clears the tab pill bar; pl-18 clears the chat controls column at
          the bottom left — the same clearance ExcursionsPanel uses. ChatDock
          anchors those controls at `bottom-4 left-4` with no breakpoints, so the
          lane is the same width at every viewport and needs no responsive pass. */}
      <div
        className="scrollbar-hide h-full overflow-y-auto pt-20 pr-6 pb-6 pl-18"
        inert={openExperience != null}
      >
        {/* The card's width sets the hero's height, so letting it grow without
            limit is what cropped the photo to a band on wide monitors. 1600 and
            not the 1400 the cabin and package panels use: a 1400 cap would catch
            a 1512px laptop, landing the card at 1004px where it renders 1020
            today. */}
        <div className="mx-auto flex w-full max-w-[1600px] gap-4">
```

The scroll div loses `flex` and `gap-4` (they move to the new inner div) and keeps everything else.

- [ ] **Step 3: Close the new div**

The content wrapper must close after the sidebar column and before `</div>` of the scroll container. The JSX nesting becomes:

```tsx
        </div>
      </div>
      <ShipExperienceModal
```

That is: sidebar `</div>` → new content wrapper `</div>` → scroll `</div>` → modal. Getting this wrong is the likely failure of this task; count the closing tags.

- [ ] **Step 4: Remove the hero's max-height**

Replace the hero comment and div:

```tsx
          {/* Height tracks width so the hero keeps its shape on any screen. No
              max-height: pairing one with a fixed aspect ratio let the box drift
              past 5:2 as the card widened, and object-cover cropped the photo to
              a sliver. At the 1600px cap the card is 1204px and the hero 465px,
              under the 544px clamp this replaces — which is what lets the clamp
              go. min-h-72 catches the narrow end, where it yields toward less
              cropping. */}
          <div className="aspect-[5/2] min-h-72 w-full shrink-0">
```

- [ ] **Step 5: Verify the fix at the wide end**

Reload the `Ship details tab` mock. Check:
- **2560 × 1200** — hero is a clean 5:2, content centered, background visible on both sides.
- **1920 × 1080** — hero 5:2, content centered.
- **1512 × 982** — must look **identical to `main`**. Run `git stash && ` reload ` && git stash pop` to compare if unsure. This is the regression that matters; a 1400 cap would have failed it.

- [ ] **Step 6: Run the automated gates**

```bash
pnpm lint && pnpm test && pnpm format:check
```

Expected: eslint silent, `Test Files 26 passed / Tests 245 passed`, prettier clean.

- [ ] **Step 7: Commit**

```bash
git add components/panels/ship/ship-details-panel.tsx
git commit -m "fix(ship): stop the hero cropping to a band on wide monitors

The gallery box carried both aspect-[5/2] and max-h-[34rem]. Past ~1850px
viewport the height capped while the width kept growing, so the box drifted
to 3.8:1 and object-cover trimmed the photo to a sliver. Cap the content at
1600px instead and drop the max-height, which the cap makes unreachable."
```

---

### Task 2: Collapse to one column below `xl`

**Files:**
- Modify: `components/panels/ship/ship-details-panel.tsx` — content wrapper, `Card`, sidebar column

**Interfaces:**
- Consumes: the `mx-auto flex w-full max-w-[1600px] gap-4` content wrapper from Task 1.
- Produces: final panel layout. Task 3 and Task 4 do not depend on this task and may be done in any order relative to it.

- [ ] **Step 1: Confirm the second bug**

With Task 1 merged, load `Ship details tab` at **768 × 1024**. The card is squeezed to ~276px beside a 380px sidebar — unreadable. This is what this task fixes.

- [ ] **Step 2: Make the content wrapper a responsive row**

```tsx
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 xl:flex-row">
```

- [ ] **Step 3: Move the card's flex properties behind `xl:`**

```tsx
        {/* xl:self-start is the prefix that matters. Above xl it keeps the card
            hugging its content instead of stretching to the panel height, the way
            the amenities and experiences cards do. Below xl the container is a
            column, where align-self acts horizontally — unprefixed, it would
            shrink the card to its content instead of spanning the wrapper.
            flex-[2] and the sidebar's shrink-0 carry the prefix because they are
            meaningless in column direction, not because they break anything. */}
        <Card className="bg-beige-50 border-beige-400/50 flex min-w-0 flex-col gap-4 rounded-2xl p-5 shadow-none xl:flex-[2] xl:self-start">
```

`min-w-0` stays unconditional. `flex flex-col gap-4 rounded-2xl p-5 shadow-none` and the colors are unchanged — only `flex-[2]` and `self-start` gain the prefix.

- [ ] **Step 4: Make the sidebar a grid that changes column count**

```tsx
        {/* Grid at every width with a changing column count, rather than flex
            below xl and something else above it. Side by side when stacked: two
            full-width cards under the hero make the scroll long for no gain. */}
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 xl:w-[380px] xl:shrink-0 xl:grid-cols-1">
```

This replaces `flex w-[380px] shrink-0 flex-col gap-4`. Note `shrink-0` also moves behind `xl:` — in a column container it constrains height, not width.

- [ ] **Step 5: Verify across the range**

Load `Ship details tab` and check each width:

| Width | Expect |
| ----- | ------ |
| 768 | One column. Hero full width, ~288px tall (`min-h-72` wins over 5:2 here). Amenities and Experiences **side by side**. |
| 1024 | Same as 768, wider. |
| 1279 | Still one column — the last pixel before the breakpoint. |
| 1280 | **Two columns.** The card must be visible, not collapsed — if it vanished, Step 3 was skipped or the `xl:` prefix is missing. |
| 1512 | Identical to `main`. |
| 2560 | Two columns, centered, hero 5:2. |

- [ ] **Step 6: Run the automated gates**

```bash
pnpm lint && pnpm test && pnpm format:check
```

Expected: eslint silent, `Test Files 26 passed / Tests 245 passed`, prettier clean.

- [ ] **Step 7: Commit**

```bash
git add components/panels/ship/ship-details-panel.tsx
git commit -m "feat(ship): collapse the panel to one column below 1280px

Two columns stop earning their place under 1280, where the card is squeezed
under 790px beside a 380px sidebar. The flex properties move behind xl:
because align-self acts on the cross axis, which is horizontal in a column
container — unprefixed, self-start would shrink the card to its content."
```

---

### Task 3: Size the gallery's thumbnail column for the narrow end

**Files:**
- Modify: `components/panels/ship/ship-gallery.tsx:29`, `:42`

**Interfaces:**
- Consumes: nothing. `ShipGallery({ images, alt }: { images: string[]; alt: string })` is unchanged.
- Produces: nothing consumed downstream.

- [ ] **Step 1: Narrow the thumbnail column below `xl`**

Line 29, replace `w-32` with `w-28 xl:w-32`:

```tsx
        <div className="flex w-28 shrink-0 flex-col gap-3 overflow-hidden xl:w-32">
```

At 768 the hero box is 630px inside the card, where 128px of thumbnails is 20% of it; 112px is ~18%.

- [ ] **Step 2: Match the image `sizes` hint to the new widths**

Line 42, the thumbnail `<Image>` declares `sizes="128px"`, which is now wrong below `xl` and would have Next.js serve an oversized source:

```tsx
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="(max-width: 1280px) 112px, 128px"
                  className="object-cover"
                />
```

- [ ] **Step 3: Verify**

Load `Ship details tab`. At **768** the thumbnail column is visibly narrower than the hero's share and nothing overflows the card. At **1512** it is unchanged from `main`. The active image is excluded from the thumbnails at every width (existing behavior — confirm it still holds by clicking a thumbnail and watching the column re-shuffle).

- [ ] **Step 4: Run the automated gates**

```bash
pnpm lint && pnpm test && pnpm format:check
```

Expected: eslint silent, `Test Files 26 passed / Tests 245 passed`, prettier clean.

- [ ] **Step 5: Commit**

```bash
git add components/panels/ship/ship-gallery.tsx
git commit -m "fix(ship): keep the gallery thumbnails from crowding a narrow card"
```

---

### Task 4: Hold the experience modal together at the narrow end

**Files:**
- Modify: `components/panels/ship/ship-experience-modal.tsx:58`, `:79`

**Interfaces:**
- Consumes: nothing. `ShipExperienceModalProps` is unchanged.
- Produces: nothing consumed downstream.

- [ ] **Step 1: Let the document switcher wrap**

Line 58. Three pills fit a 706px row today, but the row cannot wrap, so a fourth document would overflow it. Add `flex-wrap` and drop the padding at the narrow end:

```tsx
          <div className="bg-beige-200 sticky top-0 z-10 flex flex-wrap gap-2 px-6 py-3 lg:px-8">
```

`lg:` and not `sm:`. `sm:` is 640px, below the 768px floor of the supported
range, so an `sm:` override would never apply anywhere in range and the change
would be inert. 1024 is also where `ship-experience-section.tsx:15` stops
stacking its sections, so padding and layout change together.

- [ ] **Step 2: Drop the body padding at the narrow end**

Line 79. `p-8` puts 64px of horizontal padding into what is a ~706px column at 768:

```tsx
          <div className="flex flex-col gap-12 p-6 pt-4 lg:p-8 lg:pt-4">
```

Keep the `pt-4` override on both sides of the breakpoint. Written as
`p-6 pt-4 lg:p-8` alone, the shorthand eats the top override above 1024 and the
dialog title drops 16px.

- [ ] **Step 3: Verify both documents**

Load `Ship details — culinary document` (7 sections) and `Ship details — wellness document`:

| Width | Expect |
| ----- | ------ |
| 768 | Modal ~706px. Sections stacked **text above image** — the JSX puts the text div first (`ship-experience-section.tsx:19`) and `lg:flex-row` is off below 1024. Switcher pills on one row, not clipped. Body padding 24px, visibly tighter than the 32px above 1024. |
| 1024 | First width where `lg:` engages: sections go **side by side** alternating sides, and the padding widens to 32px in the same step. Modal is ~942px here. |
| 1512 | Identical to `main`. Sections alternate left/right. |
| 2560 | Modal still capped at 1100px and centered. |

Switch between the two documents with the pills at each width; the scroll must reset to the top (existing `useEffect` at line 30).

- [ ] **Step 4: Run the automated gates**

```bash
pnpm lint && pnpm test && pnpm format:check
```

Expected: eslint silent, `Test Files 26 passed / Tests 245 passed`, prettier clean.

- [ ] **Step 5: Commit**

```bash
git add components/panels/ship/ship-experience-modal.tsx
git commit -m "fix(ship): stop the experience modal crowding itself at 768px"
```

---

## Final check

- [ ] **Full sweep.** With all four tasks committed, load all three ship mocks at 768, 1024, 1280, 1512, 1920 and one ultrawide. Every width: card visible, hero 5:2 (or taller at 768), no horizontal scrollbar on the panel, chat controls not overlapping content.
- [ ] **Regression against `main`.** At 1512 the panel and both documents must be pixel-identical to `main`. `git stash` is the quickest comparison.
- [ ] **Gates.** `pnpm lint && pnpm test && pnpm format:check` clean. Optionally `pnpm build` — `conventions/git-workflow.md:40` calls it out for catching Next.js issues lint misses, and Task 3 touches an `<Image sizes>` hint.
- [ ] **Stop.** Do not push and do not open a PR. Report back with what was verified at which widths.

## Notes for the implementer

The arithmetic, so you can check your own work. Two subtractions are easy to
miss and the first draft of the spec missed both:

- The cap sits on the content wrapper, **inside** the scroll container's
  `pl-18 pr-6`. That 96px does not come out of the cap — at the cap the wrapper
  is a full 1600.
- The hero sits inside the Card's own box: subtract 42 more for `p-5` (40) and
  the `border` (2) that `components/ui/card.tsx:9` sets and this panel does not
  override.

So: wrapper = `min(1600, viewport − 96)`; card = `wrapper − 380 − 16`; hero box =
`card − 42`; hero height = `hero box × 2/5`.

At the cap: `1600 − 396 = 1204` card, `1162` hero box, **465px** hero. If your
hero measures taller than ~467px at any width, the cap is not applying. At a
1512px viewport it should measure 391px, unchanged from `main`.

`min-h-72` is 288px. In the stacked layout the hero box is `viewport − 138`, so
the floor binds below ~858px viewport, where 5:2 would ask for less. That is
intentional and is the single point where the ratio yields.
