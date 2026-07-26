# Ship Details Tab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a third tab to the itinerary view — Ship details — showing the Riverside Mozart's gallery, description, amenities, and two long-form experience documents (Culinary experiences, Onboard fitness & wellness) that both the user and the agent can open and close.

**Architecture:** Ship content is a typed constant in `lib/ship/`, transcribed from `docs/riverside-mozart-culinary.json` and `docs/riverside-mozart-spa-fitness.json` — the wire never carries it. Navigation state (`activeTab`, `detailShipExperienceId`) lives in the `uiViewStore` so the agent can drive it through `show_itinerary_tab` and the new `show_ship_experience` command. The document renders as a Radix dialog with `modal={false}` and no Portal, confined to the itinerary panel, exactly like `CabinDetailModal`.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript, Zustand, Zod, Tailwind v4, shadcn/ui + Radix, `@phosphor-icons/react`, Vitest.

**Spec:** [`docs/superpowers/specs/2026-07-26-ship-details-tab-design.md`](../specs/2026-07-26-ship-details-tab-design.md)

## Global Constraints

- Package manager is **`pnpm`**. Never invoke `npm` or `yarn`.
- Branch is `feat/ship-details-tab`, already created off `main`. Never commit to `main`.
- Commits follow Conventional Commits, lowercase, scope optional: `feat(ship): …`.
- **Never edit `components/ui/`** — those are shadcn primitives.
- Tests live next to the code they cover. Only `lib/**/*.test.ts` is collected by Vitest (`vitest.config.ts`); **React components are not unit-tested** — they are verified in the dev panel.
- Wire payload fields are **snake_case** (`experience_id`); envelope fields are camelCase (`correlationId`).
- Experience ids are exactly `'culinary'` and `'spa_fitness'`.
- Every task ends with `pnpm lint && pnpm test` passing before the commit.
- Content is transcribed **verbatim** from the JSON files. Do not rewrite, summarize, or "improve" the marketing copy. The en-dash `–` and the curly apostrophes in the source text are intentional — keep them.

---

### Task 1: Wire contract — command, view state, reducer

Adds `show_ship_experience`, extends `show_itinerary_tab` with the new tab, and holds the open document in the store. Pure logic, fully test-driven. Nothing renders yet.

**Files:**
- Modify: `lib/agent-ui/commands.ts` (new schema + union entry, near `ShowItineraryTab` at :162)
- Modify: `lib/agent-ui/ui-view-types.ts:24` (`ItineraryTab`) and the `itinerary` variant of `UiView`
- Modify: `lib/agent-ui/ui-view-store.ts` (`applyCommand` case near :188, `setItineraryTabFromUser` near :353)
- Test: `lib/agent-ui/commands.test.ts`, `lib/agent-ui/ui-view-store.test.ts`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces:
  - `ShipExperienceId` — Zod enum **and** type, exported from `lib/agent-ui/commands.ts`, values `'culinary' | 'spa_fitness'`.
  - `ItineraryTab` gains `'ship_details'`.
  - `UiView`'s itinerary variant gains `detailShipExperienceId?: ShipExperienceId`.
  - Command `{ type: 'show_ship_experience', correlationId: string, payload: { experience_id: ShipExperienceId | null } }`.

- [ ] **Step 1: Write the failing schema tests**

Append to `lib/agent-ui/commands.test.ts`:

```ts
describe('show_ship_experience', () => {
  it('parses with a known experience id', () => {
    const out = UiCommand.parse({
      type: 'show_ship_experience',
      correlationId: 'se1',
      payload: { experience_id: 'culinary' },
    });
    if (out.type !== 'show_ship_experience') throw new Error('discriminator failed');
    expect(out.payload.experience_id).toBe('culinary');
  });

  it('parses with a null experience_id', () => {
    const out = UiCommand.parse({
      type: 'show_ship_experience',
      correlationId: 'se2',
      payload: { experience_id: null },
    });
    if (out.type !== 'show_ship_experience') throw new Error('discriminator failed');
    expect(out.payload.experience_id).toBeNull();
  });

  it('rejects an unknown experience_id', () => {
    const out = UiCommand.safeParse({
      type: 'show_ship_experience',
      correlationId: 'se3',
      payload: { experience_id: 'wine_tasting' },
    });
    expect(out.success).toBe(false);
  });

  it('rejects a missing experience_id', () => {
    const out = UiCommand.safeParse({
      type: 'show_ship_experience',
      correlationId: 'se4',
      payload: {},
    });
    expect(out.success).toBe(false);
  });
});
```

Add one more test inside the existing `describe('show_itinerary_tab', …)` block (starts at `commands.test.ts:919`):

```ts
  it('parses the ship_details tab', () => {
    const result = UiCommand.parse({
      type: 'show_itinerary_tab',
      correlationId: 'c9',
      payload: { tab: 'ship_details' },
    });
    if (result.type !== 'show_itinerary_tab') throw new Error('discriminator failed');
    expect(result.payload.tab).toBe('ship_details');
  });
```

- [ ] **Step 2: Run the schema tests to verify they fail**

Run: `pnpm test commands`
Expected: FAIL — `show_ship_experience` is not in the discriminated union, and `'ship_details'` is not in the tab enum.

- [ ] **Step 3: Add the schema**

In `lib/agent-ui/commands.ts`, replace the `ShowItineraryTab` definition (:162) with:

```ts
const ShowItineraryTab = Base.extend({
  type: z.literal('show_itinerary_tab'),
  payload: z.object({ tab: z.enum(['overview', 'excursions', 'ship_details']) }),
});

// Which onboard experience document is open in the Ship details tab. The payload
// carries an identifier only: the content itself is mocked in the frontend
// (lib/ship/mozart.ts), so the backend never sends copy or image URLs.
export const ShipExperienceId = z.enum(['culinary', 'spa_fitness']);
export type ShipExperienceId = z.infer<typeof ShipExperienceId>;

const ShowShipExperience = Base.extend({
  type: z.literal('show_ship_experience'),
  // `null` closes the open document, like show_cabin_detail / show_experience_detail.
  payload: z.object({ experience_id: ShipExperienceId.nullable() }),
});
```

Then add `ShowShipExperience,` to the `UiCommand` discriminated union, right after `ShowItineraryTab,`.

- [ ] **Step 4: Run the schema tests to verify they pass**

Run: `pnpm test commands`
Expected: PASS.

- [ ] **Step 5: Write the failing store tests**

Append to `lib/agent-ui/ui-view-store.test.ts`:

```ts
describe('applyCommand(show_ship_experience)', () => {
  it('opens the experience document and marks the source as agent', () => {
    const store = createUiViewStore();
    store.getState().setViewFromUser({
      type: 'itinerary',
      itinerary: undefined,
      activeTab: 'ship_details',
    });

    store.getState().applyCommand({
      type: 'show_ship_experience',
      correlationId: 'se1',
      payload: { experience_id: 'culinary' },
    });

    const { view, source } = store.getState();
    if (view.type !== 'itinerary') throw new Error('expected itinerary view');
    expect(view.detailShipExperienceId).toBe('culinary');
    expect(source).toBe('agent');
  });

  it('closes the document on a null experience_id', () => {
    const store = createUiViewStore();
    store.getState().setViewFromUser({
      type: 'itinerary',
      itinerary: undefined,
      activeTab: 'ship_details',
      detailShipExperienceId: 'culinary',
    });

    store.getState().applyCommand({
      type: 'show_ship_experience',
      correlationId: 'se2',
      payload: { experience_id: null },
    });

    const { view } = store.getState();
    if (view.type !== 'itinerary') throw new Error('expected itinerary view');
    expect(view.detailShipExperienceId).toBeUndefined();
  });

  it('leaves the tab alone — it never navigates on its own', () => {
    const store = createUiViewStore();
    store.getState().setViewFromUser({
      type: 'itinerary',
      itinerary: undefined,
      activeTab: 'overview',
    });

    store.getState().applyCommand({
      type: 'show_ship_experience',
      correlationId: 'se3',
      payload: { experience_id: 'spa_fitness' },
    });

    const { view } = store.getState();
    if (view.type !== 'itinerary') throw new Error('expected itinerary view');
    expect(view.activeTab).toBe('overview');
    expect(view.detailShipExperienceId).toBe('spa_fitness');
  });

  it('leaves a non-itinerary view untouched', () => {
    const store = createUiViewStore();
    store.getState().setViewFromUser({ type: 'start' });

    store.getState().applyCommand({
      type: 'show_ship_experience',
      correlationId: 'se4',
      payload: { experience_id: 'culinary' },
    });

    expect(store.getState().view).toEqual({ type: 'start' });
  });
});

describe('leaving the ship details tab', () => {
  it('closes the open document when the agent switches tabs', () => {
    const store = createUiViewStore();
    store.getState().setViewFromUser({
      type: 'itinerary',
      itinerary: undefined,
      activeTab: 'ship_details',
      detailShipExperienceId: 'culinary',
    });

    store.getState().applyCommand({
      type: 'show_itinerary_tab',
      correlationId: 'c10',
      payload: { tab: 'excursions' },
    });

    const { view } = store.getState();
    if (view.type !== 'itinerary') throw new Error('expected itinerary view');
    expect(view.detailShipExperienceId).toBeUndefined();
  });

  it('keeps the open document when the agent re-sends the same tab', () => {
    const store = createUiViewStore();
    store.getState().setViewFromUser({
      type: 'itinerary',
      itinerary: undefined,
      activeTab: 'ship_details',
      detailShipExperienceId: 'culinary',
    });

    store.getState().applyCommand({
      type: 'show_itinerary_tab',
      correlationId: 'c11',
      payload: { tab: 'ship_details' },
    });

    const { view } = store.getState();
    if (view.type !== 'itinerary') throw new Error('expected itinerary view');
    expect(view.detailShipExperienceId).toBe('culinary');
  });

  it('closes the open document when the user switches tabs', () => {
    const store = createUiViewStore();
    store.getState().setViewFromUser({
      type: 'itinerary',
      itinerary: undefined,
      activeTab: 'ship_details',
      detailShipExperienceId: 'spa_fitness',
    });

    store.getState().setItineraryTabFromUser('overview');

    const { view } = store.getState();
    if (view.type !== 'itinerary') throw new Error('expected itinerary view');
    expect(view.detailShipExperienceId).toBeUndefined();
  });

  it('collapses an open city detail when the agent moves to ship details', () => {
    const store = createUiViewStore();
    store.getState().setViewFromUser({
      type: 'itinerary',
      itinerary: undefined,
      detailCityId: 'vienna',
    });

    store.getState().applyCommand({
      type: 'show_itinerary_tab',
      correlationId: 'c12',
      payload: { tab: 'ship_details' },
    });

    const { view } = store.getState();
    if (view.type !== 'itinerary') throw new Error('expected itinerary view');
    expect(view.detailCityId).toBeUndefined();
  });
});
```

- [ ] **Step 6: Run the store tests to verify they fail**

Run: `pnpm test ui-view-store`
Expected: FAIL — TypeScript rejects `detailShipExperienceId` and `activeTab: 'ship_details'`, and the reducer has no case for the new command.

- [ ] **Step 7: Extend the view types**

In `lib/agent-ui/ui-view-types.ts`, import the id type and widen the tab union:

```ts
import type {
  BookingSummarySnapshot,
  Cabin,
  Destination,
  DestinationImage,
  ItineraryFull,
  ShipExperienceId,
} from './commands';

export type ItineraryTab = 'overview' | 'excursions' | 'ship_details';
```

and add one field to the `itinerary` variant of `UiView`, next to `detailCityId`:

```ts
      detailCityId?: string;
      detailExperienceId?: string;
      // Which onboard experience document is open in the Ship details tab.
      // In the store rather than component state so ui-commands can drive it.
      detailShipExperienceId?: ShipExperienceId;
```

- [ ] **Step 8: Handle the command in the reducer**

In `lib/agent-ui/ui-view-store.ts`, replace the whole `case 'show_itinerary_tab':` block (:188-207) with:

```ts
                case 'show_itinerary_tab': {
                  if (state.view.type !== 'itinerary') {
                    return { source: 'agent', lastCorrelationId: cmd.correlationId };
                  }
                  return {
                    view: {
                      ...state.view,
                      activeTab: cmd.payload.tab,
                      // Leaving Overview collapses any open city detail, and
                      // leaving Ship details closes any open experience
                      // document — matching what a user tap on the tab does
                      // (itinerary-panel.tsx). Without this the same transition
                      // would leave different state depending on who triggered
                      // it, and the detail would still be open on return.
                      detailCityId:
                        cmd.payload.tab === 'overview' ? state.view.detailCityId : undefined,
                      detailShipExperienceId:
                        cmd.payload.tab === 'ship_details'
                          ? state.view.detailShipExperienceId
                          : undefined,
                    },
                    hint: null,
                    source: 'agent',
                    lastCorrelationId: cmd.correlationId,
                  };
                }
                case 'show_ship_experience': {
                  if (state.view.type !== 'itinerary') {
                    return { source: 'agent', lastCorrelationId: cmd.correlationId };
                  }
                  // Deliberately does not switch tabs: the backend pairs this
                  // with show_itinerary_tab in the same batch when it needs to,
                  // exactly like show_cabin_detail.
                  return {
                    view: {
                      ...state.view,
                      detailShipExperienceId: cmd.payload.experience_id ?? undefined,
                    },
                    hint: null,
                    source: 'agent',
                    lastCorrelationId: cmd.correlationId,
                  };
                }
```

- [ ] **Step 9: Mirror the cleanup on the user path**

In the same file, replace the `setItineraryTabFromUser` implementation (:353-366) with:

```ts
        setItineraryTabFromUser: (tab) =>
          set(
            (state) =>
              state.view.type === 'itinerary'
                ? {
                    view: {
                      ...state.view,
                      activeTab: tab,
                      // Same cleanup applyCommand('show_itinerary_tab') does, so
                      // the document does not reappear when the user returns.
                      detailShipExperienceId:
                        tab === 'ship_details' ? state.view.detailShipExperienceId : undefined,
                    },
                    hint: null,
                    source: 'user',
                    lastCorrelationId: null,
                  }
                : {},
            false,
            'setItineraryTabFromUser'
          ),
```

- [ ] **Step 10: Run the full suite**

Run: `pnpm test && pnpm lint`
Expected: PASS. If `applyCommand` has an `_exhaustive: never` line, it now compiles because the new case exists.

- [ ] **Step 11: Commit**

```bash
git add lib/agent-ui/commands.ts lib/agent-ui/commands.test.ts lib/agent-ui/ui-view-types.ts lib/agent-ui/ui-view-store.ts lib/agent-ui/ui-view-store.test.ts
git commit -m "feat(agent-ui): add show_ship_experience command and ship_details tab state"
```

---

### Task 2: Ship content module

Transcribes both JSON documents into a typed constant, plus the amenity list and ship copy from the design. Allows the image host so `next/image` accepts the URLs.

**Files:**
- Create: `lib/ship/types.ts`
- Create: `lib/ship/mozart.ts`
- Create: `lib/ship/mozart.test.ts`
- Modify: `next.config.ts`
- Read for reference: `docs/riverside-mozart-culinary.json`, `docs/riverside-mozart-spa-fitness.json`

**Interfaces:**
- Consumes: `ShipExperienceId` from `lib/agent-ui/commands.ts` (Task 1).
- Produces:
  - Types `ShipSection`, `ShipExperience`, `ShipAmenity`, `Ship` from `lib/ship/types.ts`.
  - `RIVERSIDE_MOZART: Ship` and `AMENITIES_PREVIEW_COUNT = 7` from `lib/ship/mozart.ts`.
  - `Ship.experiences` is ordered `[culinary, spa_fitness]`; `getShipExperience(id)` is **not** provided — consumers use `RIVERSIDE_MOZART.experiences.find(…)`.

- [ ] **Step 1: Write the failing invariants test**

Create `lib/ship/mozart.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { AMENITIES_PREVIEW_COUNT, RIVERSIDE_MOZART } from './mozart';

describe('RIVERSIDE_MOZART', () => {
  it('carries both experience documents, culinary first', () => {
    expect(RIVERSIDE_MOZART.experiences.map((e) => e.id)).toEqual(['culinary', 'spa_fitness']);
  });

  it('gives every experience at least one section', () => {
    for (const experience of RIVERSIDE_MOZART.experiences) {
      expect(experience.sections.length).toBeGreaterThan(0);
    }
  });

  it('keeps section ids unique within an experience', () => {
    for (const experience of RIVERSIDE_MOZART.experiences) {
      const ids = experience.sections.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('gives every section non-empty text', () => {
    for (const experience of RIVERSIDE_MOZART.experiences) {
      for (const section of experience.sections) {
        expect(section.text.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('serves every image over https', () => {
    const urls = [
      ...RIVERSIDE_MOZART.gallery,
      ...RIVERSIDE_MOZART.experiences.flatMap((e) => [
        e.cardImage,
        e.heroImage,
        ...e.sections.flatMap((s) => s.images),
      ]),
    ];
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.startsWith('https://')).toBe(true);
    }
  });

  it('has more amenities than the card shows collapsed', () => {
    expect(RIVERSIDE_MOZART.amenities.length).toBeGreaterThan(AMENITIES_PREVIEW_COUNT);
  });

  it('keeps amenity ids unique', () => {
    const ids = RIVERSIDE_MOZART.amenities.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm test mozart`
Expected: FAIL — `Failed to resolve import "./mozart"`.

- [ ] **Step 3: Create the types**

Create `lib/ship/types.ts`:

```ts
import type { Icon } from '@phosphor-icons/react';
import type { ShipExperienceId } from '@/lib/agent-ui/commands';

/** One block of an experience document: a heading, a paragraph, and its images. */
export type ShipSection = {
  id: string;
  /** Small line above the title, from source titles shaped "KICKER / TITLE". */
  kicker?: string;
  title: string;
  text: string;
  /** 0-3 images. Sections with none render full width. */
  images: string[];
};

export type ShipExperience = {
  id: ShipExperienceId;
  label: string;
  /** Thumbnail on the Experiences card. */
  cardImage: string;
  /** Header image of the document. */
  heroImage: string;
  sections: ShipSection[];
};

export type ShipAmenity = { id: string; label: string; icon: Icon };

export type Ship = {
  id: string;
  name: string;
  /** First entry is the hero; the rest are the thumbnail column. */
  gallery: string[];
  description: string;
  /** Revealed by "Read more". */
  descriptionRest: string;
  amenities: ShipAmenity[];
  experiences: ShipExperience[];
};
```

- [ ] **Step 4: Transcribe the content**

Create `lib/ship/mozart.ts` with exactly this content:

```ts
import {
  BarbellIcon,
  BathtubIcon,
  ChefHatIcon,
  FlowerLotusIcon,
  MaskHappyIcon,
  ScissorsIcon,
  SwimmingPoolIcon,
  ThermometerHotIcon,
  TShirtIcon,
  WheelchairIcon,
  WifiHighIcon,
} from '@phosphor-icons/react';
import type { Ship } from './types';

// Content transcribed from docs/riverside-mozart-culinary.json and
// docs/riverside-mozart-spa-fitness.json. The first section of each source file
// is the document header (its image becomes `heroImage`, its title is replaced by
// our own `label`), so only the remaining sections appear here. Source titles
// shaped "KICKER / TITLE" are split into `kicker` + `title`.
//
// The gallery, the ship copy, and the amenities come from the design, not the
// JSONs. None of this travels on the wire — see docs/contracts/ship-details.md.

/** How many amenities the card shows before "View all amenities". */
export const AMENITIES_PREVIEW_COUNT = 7;

const MOZART_EXTERIOR =
  'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/ADCrystalMozartOct2016-060.webp';
const MOZART_SPA_HERO =
  'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/ADCrystalMozartOct2016-027.webp';
const MOZART_POOL =
  'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/ADCrystalMozartOct2016-030.webp';
const MOZART_DECK_BAR =
  'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/Riverside_Mozart_Deck_Bar-0144.webp';
const MOZART_WATERSIDE =
  'https://riverside-cruises.com/assets/local/Culinary/Mozart/_1280xAUTO_crop_center_90_none/74651/ADCrystalMozartOct2016-waterside.webp';

export const RIVERSIDE_MOZART: Ship = {
  id: 'riverside_mozart',
  name: 'Riverside Mozart',
  gallery: [MOZART_EXTERIOR, MOZART_SPA_HERO, MOZART_POOL, MOZART_DECK_BAR],
  description:
    'A getaway on the Riverside Mozart means packing your suitcase just once, experiencing scenic wonders, culture, and history, and just being happy. In one of our world-class restaurants. At the spa with a sauna and massage. On an excursion. Or simply sipping an Earl Grey or a Taittinger Rosé on the Vista Deck as the beautiful Wachau Valley landscape passes by. It’s all about letting go.',
  descriptionRest:
    'Four restaurants, each with a character of its own, change their specialties as the ship glides from one region to the next, always with a selection of fine wines alongside. Below deck, the counter-current pool, the sauna and steam bath areas, and a Technogym-equipped fitness center keep your days as active — or as unhurried — as you want them to be.',
  amenities: [
    { id: 'free_wifi', label: 'Free Wifi', icon: WifiHighIcon },
    { id: 'accessible', label: 'Accessible', icon: WheelchairIcon },
    { id: 'pool', label: 'Pool', icon: SwimmingPoolIcon },
    { id: 'theater', label: 'Theater', icon: MaskHappyIcon },
    { id: 'modern_bathroom', label: 'Modern bathroom', icon: BathtubIcon },
    { id: 'laundry_services', label: 'Laundry services', icon: TShirtIcon },
    { id: 'international_cuisine', label: 'International cuisine', icon: ChefHatIcon },
    { id: 'sauna_steam_bath', label: 'Sauna & steam bath', icon: ThermometerHotIcon },
    { id: 'fitness_center', label: 'Fitness center', icon: BarbellIcon },
    { id: 'spa_treatments', label: 'Spa treatments', icon: FlowerLotusIcon },
    { id: 'hair_salon', label: 'Hair salon', icon: ScissorsIcon },
  ],
  experiences: [
    {
      id: 'culinary',
      label: 'Culinary experiences',
      cardImage: MOZART_WATERSIDE,
      heroImage: MOZART_EXTERIOR,
      sections: [
        {
          id: 'first_class_cuisine',
          title: 'First-class cuisine on the Mozart',
          text: "Luxury means having a choice. On the Riverside Mozart, the choice is yours. Four different restaurants offer genuine culinary perfection and variety. With the ship's gentle passage, the onboard specialties change, reflecting the flavors of each region – always accompanied by a selection of fine wines.",
          images: [
            'https://riverside-cruises.com/assets/local/Crew/_600xAUTO_crop_center-center_none/74675/Danijel_Vukelic-FB%E2%80%93Riverside-Manager_Mozart.webp',
          ],
        },
        {
          id: 'waterside_restaurant',
          kicker: 'And always a joy to return to',
          title: 'Waterside Restaurant',
          text: 'The main restaurant on board, the Waterside is elegantly and tastefully designed in natural tones. In the morning and at lunchtime, we serve an expansive buffet, while in the evening, the space transforms into a softly lit fine dining experience. Here, surrounded by views of the water, guests sit in the magical blue hour and do one thing above all: savor the moment.',
          images: [MOZART_WATERSIDE],
        },
        {
          id: 'at_the_atelier',
          kicker: 'The aroma of fine coffee',
          title: 'At the Atelier',
          text: "In our Atelier, flavors, regional ingredients, and culinary artistry come together in creations you'll be dreaming about long after you return home. In the morning, the air is filled with the aroma of fine coffee and irresistible pastries – the perfect breakfast for late risers. At lunchtime, our culinary experts serve up light, seasonal dishes. And in the evening, the Atelier becomes a showcase of food and flavor craftsmanship, understated elegance, and the pure quality of the finest regional ingredients. Simply exquisite. Additional charges may apply depending on your selected culinary package.",
          images: [
            'https://riverside-cruises.com/assets/local/Culinary/Mozart/_1024xAUTO_crop_center-center_none/74425/Riverside_Mozart_Atelier1.webp',
            'https://riverside-cruises.com/assets/local/Culinary/Mozart/_412xAUTO_crop_center-center_none/74423/ADCrystalMozart_Atelier2.webp',
            'https://riverside-cruises.com/assets/local/Culinary/Mozart/_412xAUTO_crop_center-center_none/74424/Riverside_Mozart_Atelier3.webp',
          ],
        },
        {
          id: 'blue_bar_and_grill',
          kicker: 'Enjoy lunch',
          title: 'Blue Bar & Grill',
          text: 'Stroll to the stern of the ship for lunch at the Blue Bar Grill, overlooking the water. Enjoy a more casual, yet equally delicious lunch of burgers, wraps, sandwiches, pasta and crunchy salads.',
          images: [
            'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/ADCrystalMozartOct2016-126.webp',
          ],
        },
        {
          id: 'vintage_room',
          kicker: 'Savor special evenings',
          title: 'In our Vintage Room',
          text: "So exclusive and distinctive, the Riverside Mozart's Vintage Room deserves a chapter of its own: the Vintage Room aboard the Riverside Mozart. On select evenings, our chefs present an exquisite 6- to 7-course menu, perfectly paired with exceptional wines carefully selected by our Head Sommelier. Up to 12 guests gather at the long table to enjoy the finest cuisine in an elegant and intimate setting. For a lighter option, the Champagne Vintage Room offers a refined 4-course lunch menu – perfect for indulging during the day. Curated flavors, premium wines, and an exclusive atmosphere make the Vintage Room a truly special place for unforgettable culinary moments. Additional charges apply.",
          images: [
            'https://riverside-cruises.com/assets/local/Mozart/_1024xAUTO_crop_center-center_none/ADCrystalMozartOct2016-021-1.webp',
            'https://riverside-cruises.com/assets/local/Mozart/_412xAUTO_crop_center-center_none/ADCrystalMozartOct2016-114.webp',
            'https://riverside-cruises.com/assets/local/Mozart/_412xAUTO_crop_center-center_none/ADCrystalMozartOct2016-113-1.webp',
          ],
        },
        {
          id: 'cove_bar',
          kicker: 'Drinks with a botanical soul',
          title: 'Cove Bar',
          text: 'The Cove Bar invites you into a unique world of flavors, where herbs, spices, and floral notes come together in refined cocktails. Our bartenders – true masters of their craft – transform drinks into extraordinary moments of indulgence. Let yourself be surprised by the harmonious blend of natural ingredients and creative mixology – layered, balanced, and full of depth. From subtle floral tones to bold exotic spices, each cocktail is a celebration for the senses.',
          images: [
            'https://riverside-cruises.com/assets/local/Culinary/Mozart/_1280xAUTO_crop_center_90_none/78192/riverside-mozart-cove-bar.webp',
          ],
        },
        {
          id: 'vista_grill_and_bar',
          kicker: 'Delights with a view',
          title: 'Vista Grill & Vista Bar',
          text: "The name Vista says it all. Here, enjoy an expansive menu and beautiful views. Sit in the shade of a canvas, gazing out as you pass by the ever-changing landscape. Feast on freshly grilled fish or steaks. And the special barbecue events deliver yet another crowning moment on your Riverside Mozart cruise. Whether relaxing at sunset or under the stars, the pop-up bar on the Vista Deck is a brilliant place to enjoy life's pleasures. Will you choose a French 75 or a Blood Orange Cosmo? The Vista Bar is the perfect place to toast the good life.",
          images: [MOZART_DECK_BAR],
        },
      ],
    },
    {
      id: 'spa_fitness',
      label: 'Onboard fitness & wellness',
      cardImage: MOZART_POOL,
      heroImage: MOZART_SPA_HERO,
      sections: [
        {
          id: 'aboard_the_mozart',
          title: 'Spa & Fitness aboard the Mozart',
          text: 'Despite Riverside\'s incredible culinary offerings, you can keep "scale creep" at bay with our active shore excursion options and onboard opportunities for sports and fitness. Plus, what would exercise be without relaxation afterward?',
          images: [],
        },
        {
          id: 'indoor_pool_and_jacuzzi',
          title: 'Indoor Pool & Jacuzzi',
          text: "Whether it's a refreshing dip in the pool or lap swimming, the Riverside Mozart's indoor counter-current swimming pool is ideal. Meanwhile, the Jacuzzi offers a quiet (and bubbly) way to soak and relax.",
          images: [MOZART_POOL],
        },
        {
          id: 'sauna_and_fitness',
          title: 'Sauna & Fitness',
          text: 'Would you like to relax after your workout or excursion and work up a good sweat? No problem. On board the Riverside Mozart, there are sauna and steam bath areas for men and women. For muscle training and stretching exercises, head to the Fitness Center. Modern equipment from Technogym, free weights, and mats enable a daily fitness regimen.',
          images: [
            'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/38124/ADCrystalMozartOct2016-024.webp',
          ],
        },
        {
          id: 'body_treatments',
          title: 'Body treatments, facials & hair salon',
          text: 'Step into our massage and treatment rooms, where qualified technicians offer sports massage, foot reflexology massage, massage with aromatic oil, and more. A variety of facial treatments are also available, featuring luxury Natura Bissé products from Barcelona. And if you need a cut or style before dinner, our hairdresser is a true expert.',
          images: [
            'https://riverside-cruises.com/assets/local/Mozart/_768xAUTO_crop_center-center_none/38176/ADCrystalMozartOct2016-163.webp',
            'https://riverside-cruises.com/assets/local/Mozart/_768xAUTO_crop_center-center_none/38140/iStock-170958613.webp',
          ],
        },
      ],
    },
  ],
};
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `pnpm test mozart`
Expected: PASS, 7 tests.

- [ ] **Step 6: Allow the image host**

In `next.config.ts`, add a second entry to `images.remotePatterns`:

```ts
      {
        protocol: 'https',
        hostname: 'riverside-cruises.com',
        pathname: '/**',
      },
```

Without it every `next/image` in the next tasks fails at runtime with "hostname is not configured under images".

- [ ] **Step 7: Verify lint and the full suite**

Run: `pnpm lint && pnpm test`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add lib/ship next.config.ts
git commit -m "feat(ship): add Riverside Mozart content module"
```

---

### Task 3: Ship details tab — panel, gallery, amenities

Adds the third tab pill, mounts the panel in the itinerary view, and builds the left column plus the amenities card. Reviewable in the dev panel at the end of this task. The Experiences card and the document arrive in Task 4.

**Files:**
- Create: `components/panels/ship/ship-gallery.tsx`
- Create: `components/panels/ship/ship-amenities-card.tsx`
- Create: `components/panels/ship/ship-details-panel.tsx`
- Modify: `components/panels/itinerary/itinerary-tabs.tsx:14-17`
- Modify: `components/panels/itinerary/itinerary-panel.tsx`
- Modify: `lib/dev/mocks.ts` (the `itinerary` entry of `VIEW_MOCKS`, :334-349)

**Interfaces:**
- Consumes: `RIVERSIDE_MOZART`, `AMENITIES_PREVIEW_COUNT` (Task 2); `ItineraryTab` with `'ship_details'` (Task 1).
- Produces:
  - `<ShipGallery images={string[]} alt={string} />`
  - `<ShipAmenitiesCard amenities={ShipAmenity[]} />`
  - `<ShipDetailsPanel />` — takes no props; reads `RIVERSIDE_MOZART` directly. Task 4 adds the Experiences card inside it.

- [ ] **Step 1: Add the tab pill**

In `components/panels/itinerary/itinerary-tabs.tsx`, extend `TABS`:

```ts
const TABS: { value: ItineraryTab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'excursions', label: 'Excursions' },
  { value: 'ship_details', label: 'Ship details' },
];
```

- [ ] **Step 2: Build the gallery**

Create `components/panels/ship/ship-gallery.tsx`:

```tsx
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/shadcn/utils';

// Large hero with a vertical thumbnail column on its right. Deliberately not
// components/shared/experience-gallery.tsx: that one is a hero with a horizontal
// strip underneath, a different layout.
export function ShipGallery({ images, alt }: { images: string[]; alt: string }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeSrc = images[activeIndex] ?? images[0];

  return (
    <div className="flex h-full min-h-0 gap-3">
      <div className="relative h-full flex-1 overflow-hidden rounded-2xl">
        <Image src={activeSrc} alt={alt} fill sizes="(max-width: 1024px) 100vw, 640px" className="object-cover" priority />
      </div>
      {images.length > 1 && (
        <div className="flex w-32 shrink-0 flex-col gap-3 overflow-hidden">
          {images.map((src, index) =>
            index === activeIndex ? null : (
              <button
                key={src}
                type="button"
                aria-label={`Show image ${index + 1}`}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  'relative h-28 w-full shrink-0 cursor-pointer overflow-hidden rounded-xl',
                  'opacity-90 transition hover:opacity-100'
                )}
              >
                <Image src={src} alt="" fill sizes="128px" className="object-cover" />
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Build the amenities card**

Create `components/panels/ship/ship-amenities-card.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AMENITIES_PREVIEW_COUNT } from '@/lib/ship/mozart';
import type { ShipAmenity } from '@/lib/ship/types';

export function ShipAmenitiesCard({ amenities }: { amenities: ShipAmenity[] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? amenities : amenities.slice(0, AMENITIES_PREVIEW_COUNT);
  const hasMore = amenities.length > AMENITIES_PREVIEW_COUNT;

  return (
    <Card className="bg-beige-50 border-beige-400/50 flex flex-col gap-4 rounded-2xl p-5 shadow-none">
      <h3 className="font-display text-primary text-xl">Amenities</h3>
      <ul className="flex flex-wrap gap-x-6 gap-y-3">
        {visible.map(({ id, label, icon: AmenityIcon }) => (
          <li key={id} className="text-primary flex items-center gap-2 text-sm">
            <AmenityIcon size={20} className="text-primary/80 shrink-0" />
            {label}
          </li>
        ))}
      </ul>
      {hasMore && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="self-start rounded-full"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? 'Show fewer amenities' : 'View all amenities'}
        </Button>
      )}
    </Card>
  );
}
```

- [ ] **Step 4: Build the panel**

Create `components/panels/ship/ship-details-panel.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { ShipAmenitiesCard } from '@/components/panels/ship/ship-amenities-card';
import { ShipGallery } from '@/components/panels/ship/ship-gallery';
import { Button } from '@/components/ui/button';
import { RIVERSIDE_MOZART } from '@/lib/ship/mozart';

export function ShipDetailsPanel() {
  const ship = RIVERSIDE_MOZART;
  const [readMore, setReadMore] = useState(false);

  return (
    // The root stays a non-scrolling positioning context so the document modal
    // added in Task 4 can sit at `absolute inset-0` without being dragged around
    // by this panel's scroll offset — the same shape PanelCabinSelection uses.
    <div className="relative h-full w-full overflow-hidden">
      {/* pt-20 clears the tab pill bar; pl-18 clears the chat controls column at
          the bottom left — the same clearance ExcursionsPanel uses. */}
      <div className="flex h-full gap-4 overflow-y-auto pt-20 pr-6 pb-6 pl-18">
      <div className="flex min-w-0 flex-[2] flex-col gap-4">
        <div className="h-80 shrink-0">
          <ShipGallery images={ship.gallery} alt={ship.name} />
        </div>
        <h2 className="font-display text-primary text-4xl">{ship.name}</h2>
        <p className="text-primary/80 max-w-prose leading-relaxed">
          {ship.description}
          {readMore && ` ${ship.descriptionRest}`}
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="self-start rounded-full"
          onClick={() => setReadMore((value) => !value)}
        >
          {readMore ? 'Read less' : 'Read more'}
        </Button>
      </div>
        <div className="flex w-[380px] shrink-0 flex-col gap-4">
          <ShipAmenitiesCard amenities={ship.amenities} />
        </div>
      </div>
    </div>
  );
}
```

Indentation note: the two column `<div>`s are now nested one level deeper than the
snippet above shows for the left column — run `pnpm format` after pasting and let
Prettier settle it.

- [ ] **Step 5: Mount it in the itinerary view**

In `components/panels/itinerary/itinerary-panel.tsx`:

Import it next to the other panels:

```tsx
import { ShipDetailsPanel } from '@/components/panels/ship/ship-details-panel';
```

Widen the city-detail cleanup in `handleTabChange` — leaving Overview to *either* other tab must collapse the open city card, not just Excursions:

```tsx
      if (tab !== 'overview' && detailCityId) {
        // Full-view replace, so every field we mean to keep is named. The open
        // experience detail carries over deliberately — the user was reading it
        // on the map and the grid can show the same one.
        setViewFromUser({
          type: 'itinerary',
          itinerary,
          activeTab: tab,
          detailExperienceId,
        });
      } else {
        setItineraryTab(tab);
      }
```

Replace the intent call at the end of the same callback so each tab reports itself:

```tsx
      const INTENT_BY_TAB = {
        overview: 'view_itinerary',
        excursions: 'view_excursions',
        ship_details: 'view_ship_details',
      } as const;
      const MESSAGE_BY_TAB = {
        overview: 'User returned to the itinerary tab',
        excursions: 'User switched to the excursions tab',
        ship_details: 'User switched to the ship details tab',
      } as const;
      // `view_itinerary` is also what PanelMap sends when the user closes a city
      // card, so the payload matches that one — both mean "the user is looking at
      // the itinerary again", and the backend should treat them the same.
      void sendIntent(INTENT_BY_TAB[tab], {
        entities: { itinerary_name: itinerary?.name },
        userMessage: MESSAGE_BY_TAB[tab],
      });
```

Add the third layer to the JSX, after the excursions one and before the tab bar:

```tsx
      <div
        className={cn(
          'absolute inset-0',
          activeTab !== 'ship_details' && 'pointer-events-none opacity-0'
        )}
        inert={activeTab !== 'ship_details'}
      >
        <ShipDetailsPanel />
      </div>
```

- [ ] **Step 6: Add the dev panel mock**

In `lib/dev/mocks.ts`, add a third entry to the `itinerary` array of `VIEW_MOCKS` (after `danube_legends_detail`, :348):

```ts
    {
      id: 'ship_details',
      label: 'Ship details tab',
      view: {
        type: 'itinerary',
        itinerary: danubeLegends,
        activeTab: 'ship_details',
      },
    },
```

- [ ] **Step 7: Verify in the dev panel**

Run: `pnpm dev`, open the app, click `dev` in the bottom-right corner, pick view `itinerary` + mock `Ship details tab` + **Apply**.
Expected: the tab renders with the gallery (images load — this confirms the `next.config.ts` host), the ship name and description, "Read more" toggling the extra paragraph, and the amenities card expanding from 7 to 11 entries. Clicking Overview / Excursions still works.

- [ ] **Step 8: Verify lint and tests**

Run: `pnpm lint && pnpm test`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add components/panels/ship components/panels/itinerary/itinerary-tabs.tsx components/panels/itinerary/itinerary-panel.tsx lib/dev/mocks.ts
git commit -m "feat(ship): add ship details tab with gallery and amenities"
```

---

### Task 4: Experience documents

Adds the Experiences card and the document that opens from it, wired to the store so the agent can open and close it too.

**Files:**
- Create: `components/panels/ship/ship-experiences-card.tsx`
- Create: `components/panels/ship/ship-experience-section.tsx`
- Create: `components/panels/ship/ship-experience-modal.tsx`
- Modify: `components/panels/ship/ship-details-panel.tsx`
- Modify: `components/panels/itinerary/itinerary-panel.tsx` (pass the open id down)
- Modify: `lib/dev/mocks.ts`

**Interfaces:**
- Consumes: `RIVERSIDE_MOZART` (Task 2); `detailShipExperienceId` on the itinerary view and `ShipExperienceId` (Task 1); `useSetViewFromUser`, `useFrontendIntent`.
- Produces:
  - `<ShipExperiencesCard experiences={ShipExperience[]} onOpen={(id: ShipExperienceId) => void} />`
  - `<ShipExperienceSection section={ShipSection} index={number} />`
  - `<ShipExperienceModal experience={ShipExperience | null} onClose={() => void} />`
  - `<ShipDetailsPanel openExperienceId={ShipExperienceId | undefined} onOpenExperience={(id) => void} onCloseExperience={() => void} />` — the panel becomes controlled; Task 3's prop-less signature is replaced.

- [ ] **Step 1: Build the experiences card**

Create `components/panels/ship/ship-experiences-card.tsx`:

```tsx
'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { ShipExperienceId } from '@/lib/agent-ui/commands';
import type { ShipExperience } from '@/lib/ship/types';

type ShipExperiencesCardProps = {
  experiences: ShipExperience[];
  onOpen: (id: ShipExperienceId) => void;
};

export function ShipExperiencesCard({ experiences, onOpen }: ShipExperiencesCardProps) {
  return (
    <Card className="bg-beige-50 border-beige-400/50 flex flex-col gap-4 rounded-2xl p-5 shadow-none">
      <h3 className="font-display text-primary text-xl">Experiences</h3>
      <ul className="flex flex-col gap-3">
        {experiences.map((experience) => (
          <li key={experience.id}>
            <button
              type="button"
              onClick={() => onOpen(experience.id)}
              className="border-beige-400/50 hover:bg-beige-100 flex w-full cursor-pointer items-center gap-4 rounded-xl border p-2 text-left transition-colors"
            >
              <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg">
                <Image src={experience.cardImage} alt="" fill sizes="96px" className="object-cover" />
              </div>
              <span className="text-primary text-base">{experience.label}</span>
            </button>
          </li>
        ))}
      </ul>
      {/* Shortcut to the richest document; the rows above are the real entry points. */}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="self-start rounded-full"
        onClick={() => onOpen('culinary')}
      >
        Explore experiences
      </Button>
    </Card>
  );
}
```

- [ ] **Step 2: Build the section renderer**

Create `components/panels/ship/ship-experience-section.tsx`:

```tsx
import Image from 'next/image';
import { cn } from '@/lib/shadcn/utils';
import type { ShipSection } from '@/lib/ship/types';

// Editorial layout: image on one side, text on the other, flipping every other
// section. Sections with no images run full width; three images become one large
// plus two stacked.
export function ShipExperienceSection({ section, index }: { section: ShipSection; index: number }) {
  const flipped = index % 2 === 1;
  const [lead, ...rest] = section.images;

  return (
    <section
      className={cn(
        'flex flex-col gap-6 lg:flex-row lg:items-center',
        flipped && 'lg:flex-row-reverse'
      )}
    >
      <div className="flex-1">
        {section.kicker && (
          <p className="text-primary/60 pb-1 text-xs tracking-[0.12em] uppercase">
            {section.kicker}
          </p>
        )}
        <h3 className="font-display text-primary pb-3 text-2xl">{section.title}</h3>
        <p className="text-primary/80 leading-relaxed">{section.text}</p>
      </div>
      {lead && (
        <div className="flex flex-1 gap-3">
          <div className="relative h-56 flex-[2] overflow-hidden rounded-2xl">
            <Image src={lead} alt={section.title} fill sizes="(max-width: 1024px) 100vw, 420px" className="object-cover" />
          </div>
          {rest.length > 0 && (
            <div className="flex flex-1 flex-col gap-3">
              {rest.map((src) => (
                <div key={src} className="relative flex-1 overflow-hidden rounded-2xl">
                  <Image src={src} alt="" fill sizes="200px" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
```

- [ ] **Step 3: Build the document modal**

Create `components/panels/ship/ship-experience-modal.tsx`:

```tsx
'use client';

import Image from 'next/image';
import { XIcon } from '@phosphor-icons/react';
// Radix dialog primitives directly, not the shadcn Dialog wrapper: that wrapper
// hardcodes a fixed, body-portaled, viewport-wide overlay. This document must
// stay confined to the itinerary panel, so it renders inline (no Portal) with
// modal={false} — keeping the chat dock and voice input interactive.
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ShipExperienceSection } from '@/components/panels/ship/ship-experience-section';
import type { ShipExperience } from '@/lib/ship/types';

type ShipExperienceModalProps = {
  experience: ShipExperience | null;
  onClose: () => void;
};

export function ShipExperienceModal({ experience, onClose }: ShipExperienceModalProps) {
  return (
    <DialogPrimitive.Root
      open={experience != null}
      onOpenChange={(open) => !open && onClose()}
      modal={false}
    >
      {experience && (
        <DialogPrimitive.Content
          onInteractOutside={(event) => event.preventDefault()}
          className="bg-beige-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 absolute inset-0 overflow-y-auto outline-none"
        >
          <div className="relative h-72 w-full shrink-0">
            <Image
              src={experience.heroImage}
              alt={experience.label}
              fill
              sizes="100vw"
              className="object-cover"
              priority
            />
            <DialogPrimitive.Close
              aria-label="Close"
              className="bg-beige-300 hover:bg-beige-400/40 text-primary absolute top-4 right-4 flex size-8 cursor-pointer items-center justify-center rounded-sm transition-colors outline-none"
            >
              <XIcon size={18} />
            </DialogPrimitive.Close>
          </div>
          <div className="mx-auto flex max-w-[1100px] flex-col gap-12 p-8 pl-18">
            <DialogPrimitive.Title className="font-display text-primary text-4xl">
              {experience.label}
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              {experience.label} aboard the Riverside Mozart
            </DialogPrimitive.Description>
            {experience.sections.map((section, index) => (
              <ShipExperienceSection key={section.id} section={section} index={index} />
            ))}
          </div>
        </DialogPrimitive.Content>
      )}
    </DialogPrimitive.Root>
  );
}
```

- [ ] **Step 4: Make the panel controlled**

In `components/panels/ship/ship-details-panel.tsx`, add the imports:

```tsx
import { ShipExperienceModal } from '@/components/panels/ship/ship-experience-modal';
import { ShipExperiencesCard } from '@/components/panels/ship/ship-experiences-card';
import type { ShipExperienceId } from '@/lib/agent-ui/commands';
```

Replace the component signature and the opening of the body:

```tsx
type ShipDetailsPanelProps = {
  openExperienceId: ShipExperienceId | undefined;
  onOpenExperience: (id: ShipExperienceId) => void;
  onCloseExperience: () => void;
};

export function ShipDetailsPanel({
  openExperienceId,
  onOpenExperience,
  onCloseExperience,
}: ShipDetailsPanelProps) {
  const ship = RIVERSIDE_MOZART;
  const [readMore, setReadMore] = useState(false);
  const openExperience =
    ship.experiences.find((experience) => experience.id === openExperienceId) ?? null;
```

Add the Experiences card under the amenities card in the right column:

```tsx
        <div className="flex w-[380px] shrink-0 flex-col gap-4">
          <ShipAmenitiesCard amenities={ship.amenities} />
          <ShipExperiencesCard experiences={ship.experiences} onOpen={onOpenExperience} />
        </div>
```

Mark the scrolling area inert while the document is open, so nothing behind it
takes focus or clicks — add the attribute to the inner scroll `<div>`:

```tsx
      <div
        className="flex h-full gap-4 overflow-y-auto pt-20 pr-6 pb-6 pl-18"
        inert={openExperience != null}
      >
```

And render the modal as the last child of the panel's **root** `<div>` — a sibling
of the scroll area, not inside it:

```tsx
      <ShipExperienceModal experience={openExperience} onClose={onCloseExperience} />
    </div>
  );
}
```

- [ ] **Step 5: Wire it to the store**

In `components/panels/itinerary/itinerary-panel.tsx`, destructure the new field:

```tsx
  const { itinerary, detailCityId, detailExperienceId, detailShipExperienceId } = view;
```

Add two callbacks next to `handleTabChange`:

```tsx
  // Local open/close over data already in the view — the exception
  // conventions/frontend-intents.md grants. The intent is context for the agent,
  // not a request: the panel does not wait for a command to move.
  const handleOpenShipExperience = useCallback(
    (id: ShipExperienceId) => {
      setViewFromUser({
        type: 'itinerary',
        itinerary,
        activeTab: 'ship_details',
        detailShipExperienceId: id,
      });
      void sendIntent('explore_ship_experience', {
        entities: { experience_id: id },
        userMessage: `User opened the ${id} document`,
      });
    },
    [itinerary, setViewFromUser, sendIntent]
  );

  const handleCloseShipExperience = useCallback(() => {
    setViewFromUser({ type: 'itinerary', itinerary, activeTab: 'ship_details' });
    void sendIntent('view_ship_details', {
      entities: { itinerary_name: itinerary?.name },
      userMessage: 'User closed the ship experience document',
    });
  }, [itinerary, setViewFromUser, sendIntent]);
```

Import the type at the top:

```tsx
import type { ShipExperienceId } from '@/lib/agent-ui/commands';
```

And pass everything to the panel:

```tsx
        <ShipDetailsPanel
          openExperienceId={detailShipExperienceId}
          onOpenExperience={handleOpenShipExperience}
          onCloseExperience={handleCloseShipExperience}
        />
```

- [ ] **Step 6: Add the dev panel mocks**

In `lib/dev/mocks.ts`, add two more entries to the `itinerary` array, after `ship_details`:

```ts
    {
      id: 'ship_details_culinary',
      label: 'Ship details — culinary document',
      view: {
        type: 'itinerary',
        itinerary: danubeLegends,
        activeTab: 'ship_details',
        detailShipExperienceId: 'culinary',
      },
    },
    {
      id: 'ship_details_spa',
      label: 'Ship details — wellness document',
      view: {
        type: 'itinerary',
        itinerary: danubeLegends,
        activeTab: 'ship_details',
        detailShipExperienceId: 'spa_fitness',
      },
    },
```

- [ ] **Step 7: Verify in the dev panel**

Run: `pnpm dev`, open the dev panel, and check all three ship mocks:
- `Ship details tab` — the Experiences card shows both rows; clicking either opens its document; "Explore experiences" opens culinary.
- `Ship details — culinary document` — opens straight into the document: 7 sections, alternating sides, Atelier and Vintage Room showing one large image plus two stacked.
- `Ship details — wellness document` — 4 sections; "Spa & Fitness aboard the Mozart" runs full width because it has no images.

In every case, confirm the chat dock and the booking summary bar stay clickable while the document is open (that is the point of `modal={false}`), and that the X returns to the tab.

- [ ] **Step 8: Verify lint and tests**

Run: `pnpm lint && pnpm test`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add components/panels/ship components/panels/itinerary/itinerary-panel.tsx lib/dev/mocks.ts
git commit -m "feat(ship): add culinary and wellness experience documents"
```

---

### Task 5: Backend contract and conventions

Documents the round-trip so the backend can drive the tab, and records the drift rule that the frontend must ship first.

**Files:**
- Create: `docs/contracts/ship-details.md`
- Modify: `conventions/frontend-intents.md` (intents list + summary table)
- Modify: `conventions/ui-commands.md` (summary table at :257)

**Interfaces:**
- Consumes: the command and intent shapes from Tasks 1 and 4.
- Produces: documentation only. No code depends on this task.

- [ ] **Step 1: Write the contract**

Create `docs/contracts/ship-details.md`, in Spanish like the other contract docs:

```markdown
# Contrato: Ship details tab (round-trip)

Contrato wire entre frontend y agente backend para la tab **Ship details** del
itinerario y los dos documentos de experiencias a bordo (culinary, spa & fitness).

Spec de diseño: [`docs/superpowers/specs/2026-07-26-ship-details-tab-design.md`](../superpowers/specs/2026-07-26-ship-details-tab-design.md).

> **El payload nunca lleva contenido.** Las fotos, los textos y la lista de
> amenities viven moqueados en el front (`lib/ship/mozart.ts`). Los comandos sólo
> llevan identificadores: `tab` y `experience_id`.

> **Orden de despliegue: front primero.** `show_itinerary_tab` valida `tab` contra
> un enum de Zod. Si el backend manda `'ship_details'` antes de que el front esté
> deployado, el comando entero se descarta en `transport.ts` sin renderizar nada.

## 1. Intents que el backend recibe

**Topic LiveKit:** `frontend-intent`

### `view_ship_details`

El usuario entró a la tab Ship details, o cerró un documento y volvió a la tab.

- **entities:** `{ itinerary_name?: string }`
- **vuelve:** nada obligatorio.

### `explore_ship_experience`

El usuario abrió un documento.

- **entities:** `{ experience_id: 'culinary' | 'spa_fitness' }`
- **vuelve:** nada obligatorio.

> El front abre y cierra el documento **localmente**, sin esperar respuesta: es la
> excepción que contempla `conventions/frontend-intents.md` para transiciones sobre
> datos que ya están en la vista. El intent es contexto para el agente.

## 2. Comandos que el backend emite

### `show_itinerary_tab`

```json
{
  "type": "show_itinerary_tab",
  "correlationId": "abc-123",
  "payload": { "tab": "ship_details" }
}
```

`tab` ∈ `overview | excursions | ship_details`. Salir de `ship_details` cierra el
documento abierto; salir de `overview` colapsa el detalle de ciudad.

### `show_ship_experience`

```json
{
  "type": "show_ship_experience",
  "correlationId": "abc-124",
  "payload": { "experience_id": "culinary" }
}
```

`experience_id` ∈ `culinary | spa_fitness | null`. `null` cierra el documento.

> **No cambia de tab por su cuenta.** Si el usuario está en Overview y el agente
> quiere abrir un documento, tiene que mandar `show_itinerary_tab` con
> `ship_details` en el mismo batch. Es el mismo comportamiento que
> `show_cabin_detail`.

> Si la vista actual no es `itinerary`, el comando se ignora (se registra el
> `correlationId` y nada más).

## 3. Tabla resumen

| Dirección | Nombre                    | Payload / entities                            |
| --------- | ------------------------- | --------------------------------------------- |
| FE → BE   | `view_ship_details`       | `{ itinerary_name? }`                         |
| FE → BE   | `explore_ship_experience` | `{ experience_id }`                           |
| BE → FE   | `show_itinerary_tab`      | `{ tab: 'ship_details' }`                     |
| BE → FE   | `show_ship_experience`    | `{ experience_id: 'culinary' \| null }`       |
```

- [ ] **Step 2: Update the intents convention**

In `conventions/frontend-intents.md`, add a section after the cabins block (before "### Itinerary summary"), continuing the numbering — the last existing intent is #8, so these are #9 and #10:

```markdown
### Ship details

Fuente: [`components/panels/itinerary/itinerary-panel.tsx`](../components/panels/itinerary/itinerary-panel.tsx).

#### 9. `view_ship_details`

El usuario entra a la tab Ship details, o cierra un documento de experiencia.

- **entities:** `{ itinerary_name?: string }`

#### 10. `explore_ship_experience`

El usuario abre un documento de experiencia a bordo.

- **entities:** `{ experience_id: 'culinary' | 'spa_fitness' }`

> El front abre y cierra el documento localmente (data moqueada en `lib/ship/`);
> el intent sólo le da contexto al agente. Contrato completo:
> [`docs/contracts/ship-details.md`](../docs/contracts/ship-details.md).
```

And add two rows to the summary table at the end of the file:

```markdown
| `view_ship_details`       | `{ itinerary_name? }`    | Entrar a la tab Ship details / cerrar documento | —                                                  |
| `explore_ship_experience` | `{ experience_id }`      | Abrir un documento de experiencia a bordo       | —                                                  |
```

- [ ] **Step 3: Update the commands convention**

In `conventions/ui-commands.md`, add one row to the summary table (after the `show_city_detail` row at :267):

```markdown
| `show_ship_experience`    | `{ experience_id: string \| null }` |
```

- [ ] **Step 4: Verify formatting**

Run: `pnpm format:check && pnpm lint`
Expected: PASS. If `format:check` complains about the new markdown, run `pnpm format` and re-check.

- [ ] **Step 5: Commit**

```bash
git add docs/contracts/ship-details.md conventions/frontend-intents.md conventions/ui-commands.md
git commit -m "docs(ship): document the ship details command and intent contract"
```

---

## Final verification

- [ ] `pnpm lint && pnpm test && pnpm format:check` all pass.
- [ ] `pnpm build` succeeds (catches Next.js issues lint won't, e.g. a missing image host).
- [ ] Dev panel: the three `itinerary` ship mocks render as described in Task 3 Step 7 and Task 4 Step 7.
- [ ] With a real agent session, `show_itinerary_tab {tab: 'ship_details'}` followed by `show_ship_experience {experience_id: 'culinary'}` opens the document; `{experience_id: null}` closes it.
