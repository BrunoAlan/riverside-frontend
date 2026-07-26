# Ship details tab

A third tab in the itinerary view, next to Overview and Excursions, showing the
ship (Riverside Mozart): gallery, description, amenities, and two long-form
experience documents — Culinary experiences and Onboard fitness & wellness.

Content comes from `docs/riverside-mozart-culinary.json` and
`docs/riverside-mozart-spa-fitness.json`, transcribed into a typed frontend
module. The backend sends no ship content; it only drives navigation.

## Goals

- User can open the Ship details tab, read the ship overview, and open/close each
  experience document.
- The agent can do the same three things by voice, through UI commands that carry
  identifiers only.
- Backend gets a written contract (`docs/contracts/ship-details.md`) for those
  commands and the intents the frontend emits.

## Non-goals

- Ship content on the wire. It stays mocked in the frontend for now; the payload
  never carries copy or image URLs.
- Image lightbox, booking/basket actions from this tab, more than one ship.
  `Ship` is a type with one instance today.
- Unit-testing the components. `conventions/testing.md` covers UI in the dev panel.

## 1. Data — `lib/ship/`

### Types — `lib/ship/types.ts`

```ts
import type { Icon } from '@phosphor-icons/react';
import type { ShipExperienceId } from '@/lib/agent-ui/commands';

export type ShipSection = {
  id: string;
  /** Small line above the title, from titles shaped "KICKER / TITLE". */
  kicker?: string;
  title: string;
  text: string;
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
  gallery: string[];
  /** Shown collapsed; `descriptionRest` appears on "Read more". */
  description: string;
  descriptionRest: string;
  amenities: ShipAmenity[];
  experiences: ShipExperience[];
};
```

### Content — `lib/ship/mozart.ts`

Exports `RIVERSIDE_MOZART: Ship`. The two JSON files are transcribed by hand into
this constant — there is no runtime JSON parsing or transformation. Mapping rules,
applied once at transcription time:

- **The first section of each JSON is the document header, not content.**
  `"CULINARY MOZART"` and `"Hero / Header"` carry no body text; their image
  becomes `heroImage` and the document title comes from our own `label`
  ("Culinary experiences", "Onboard fitness & wellness"). Every remaining section
  becomes a `ShipSection`, in file order.
- **Titles containing `" / "` split in two:** `"THE AROMA OF FINE COFFEE / AT THE
  ATELIER"` → `kicker: "The aroma of fine coffee"`, `title: "At the Atelier"`.
  Titles without `/` become the title, `kicker` stays undefined.
- **Section `id`** is a stable snake_case slug of the title (`waterside_restaurant`,
  `at_the_atelier`, `cove_bar`), unique within its experience.
- Titles are transcribed in sentence/title case, not the JSON's ALL CAPS — casing
  for display is decided in the data, not with CSS.

That yields 7 sections for culinary (first-class cuisine, Waterside, Atelier, Blue
Bar & Grill, Vintage Room, Cove Bar, Vista Grill & Bar) and 4 for spa/fitness
(aboard the Mozart, Indoor Pool & Jacuzzi, Sauna & Fitness, Body Treatments) — 11
in total. Only one of them, the spa intro "aboard the Mozart", has no images;
every other section has one, two, or three.

`gallery`, `description`/`descriptionRest`, and `amenities` are **not** in the
JSONs. They are transcribed from the design: the ship copy ("A getaway on the
Riverside Mozart means packing your suitcase just once…"), and eleven amenities.
The seven from the design are visible — Free Wifi, Accessible, Pool, Theater,
Modern bathroom, Laundry services, International cuisine — and four more, taken
from what the JSONs describe, appear on "View all amenities": Sauna & steam bath,
Fitness center, Spa treatments, Hair salon. Icons are phosphor components
referenced directly in the data (`icon: WifiHighIcon`), typed as `Icon` from
`@phosphor-icons/react`. The card renders the first seven and expands to all
eleven; the split is positional, not a flag on the data.

### `next.config.ts`

All JSON images are hosted on `riverside-cruises.com`; `images.remotePatterns`
currently allows only `res.cloudinary.com`, so `next/image` would reject every one
of them at runtime. Add:

```ts
{ protocol: 'https', hostname: 'riverside-cruises.com', pathname: '/**' }
```

## 2. View state

`lib/agent-ui/ui-view-types.ts`:

```ts
export type ItineraryTab = 'overview' | 'excursions' | 'ship_details';

// in UiView's itinerary variant:
detailShipExperienceId?: ShipExperienceId;
```

The open document lives in the store rather than in component state for the same
reason `detailCityId` does: the agent has to be able to move it.

## 3. Commands — `lib/agent-ui/commands.ts`

`show_itinerary_tab` gains the new tab:

```ts
payload: z.object({ tab: z.enum(['overview', 'excursions', 'ship_details']) }),
```

New command, shaped exactly like `show_cabin_detail` / `show_experience_detail`,
where `null` means close:

```ts
export const ShipExperienceId = z.enum(['culinary', 'spa_fitness']);
export type ShipExperienceId = z.infer<typeof ShipExperienceId>;

const ShowShipExperience = Base.extend({
  type: z.literal('show_ship_experience'),
  payload: z.object({ experience_id: ShipExperienceId.nullable() }),
});
```

Added to the `UiCommand` union. `ShipExperienceId` lives here, not in
`lib/ship/types.ts`, because it is a wire value — same as `Cabin` and `Experience`
already do — and `lib/ship/` imports it from here.

**Deploy order: frontend first.** Until the frontend ships, a `show_itinerary_tab`
with `tab: 'ship_details'` fails `safeParse` and `transport.ts` drops the whole
command silently.

### Reducer — `lib/agent-ui/ui-view-store.ts`

- `show_ship_experience`: if `state.view.type !== 'itinerary'`, return only
  `{ source, lastCorrelationId }` (same guard as its siblings). Otherwise set
  `detailShipExperienceId` to the payload value, `undefined` when `null`. It does
  **not** switch the tab on its own — the backend sends `show_itinerary_tab` in
  the same batch when it needs to, which is how `show_cabin_detail` behaves.
- `show_itinerary_tab`: leaving `ship_details` clears `detailShipExperienceId`,
  mirroring the existing rule that leaving Overview clears `detailCityId` — so an
  agent-driven tab change and a user tap leave identical state.

## 4. Intents — `docs/contracts/ship-details.md`

Two new intents, emitted with `useFrontendIntent`:

| `intent`                  | entities                 | Fires when                                    |
| ------------------------- | ------------------------ | --------------------------------------------- |
| `view_ship_details`       | `{ itinerary_name? }`    | User switches to the tab, or closes a document |
| `explore_ship_experience` | `{ experience_id }`      | User opens a document                          |

The frontend opens and closes the document **locally** and does not wait for a
command — the exception `conventions/frontend-intents.md` already grants to
transitions over data already present in the view. The intent is context for the
agent, nothing more.

The contract doc follows the format of `docs/contracts/show-itinerary-summary.md`
and states explicitly that command payloads carry identifiers only, because the
content is mocked in the frontend.

`conventions/frontend-intents.md` and `conventions/ui-commands.md` get the two
intents and the command appended to their tables.

## 5. Components — `components/panels/ship/`

| File                        | Responsibility                                                                                                        |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `ship-details-panel.tsx`    | Tab body: left column (gallery, name, description, "Read more"), right column (the two cards). Mounts the modal.       |
| `ship-gallery.tsx`          | Large hero + vertical thumbnail column on its right. Clicking a thumb swaps the hero.                                  |
| `ship-amenities-card.tsx`   | Amenity grid with phosphor icons; "View all amenities" expands the remaining ones in place.                            |
| `ship-experiences-card.tsx` | Two clickable rows (thumbnail + label) and "Explore experiences", which opens the culinary document.                    |
| `ship-experience-modal.tsx` | The document. Radix primitives with `modal={false}`, no Portal, `absolute inset-0` over the panel, scrollable, X to close. |
| `ship-experience-section.tsx` | One body section: image and text alternate side by side by index, full width when `images` is empty, hero + two small when there are 3. |

`ship-gallery.tsx` does not reuse `components/shared/experience-gallery.tsx`:
that one is a hero with a horizontal strip underneath, a different layout.

The modal copies `CabinDetailModal`'s approach (Radix directly, not the shadcn
`Dialog` wrapper) so it stays confined to the itinerary panel and leaves the chat
dock and voice input interactive. It covers the tab pills; the X is the way back.

### `itinerary-panel.tsx`

A third `absolute inset-0` layer holding `ShipDetailsPanel`, `inert` and
`pointer-events-none opacity-0` when the tab isn't active — the same treatment
Excursions already gets. Padding matches `ExcursionsPanel` (`pt-20 pr-6 pb-6
pl-18`) to clear the tab pills above and the chat controls column at the bottom
left.

`handleTabChange` maps `ship_details` to the `view_ship_details` intent. Closing
the document emits `view_ship_details` too.

### `itinerary-tabs.tsx`

One more entry in `TABS`: `{ value: 'ship_details', label: 'Ship details' }`.

## 6. Tests

Per `conventions/testing.md`, only `lib/**/*.test.ts` is collected.

- `lib/agent-ui/commands.test.ts` — `show_ship_experience` parses with an id and
  with `null`; rejects an unknown `experience_id`. `show_itinerary_tab` parses
  `'ship_details'`.
- `lib/agent-ui/ui-view-store.test.ts` — the command opens and closes the
  document; it is ignored when the view isn't `itinerary`; switching away from
  `ship_details` clears the open document.
- `lib/ship/mozart.test.ts` — invariants of the transcribed data: section ids
  unique per experience, every experience has at least one section, every image
  URL is `https`. Cheap insurance against a typo across 11 hand-copied sections.

### Dev panel — `lib/dev/mocks.ts`

Two entries added to the `itinerary` mocks: the Ship details tab open, and the
Ship details tab with the culinary document open.

## Verification

1. `pnpm lint && pnpm test` clean.
2. Dev panel → itinerary → the two new mocks render; images load (confirms the
   `next.config.ts` host).
3. In the app: switch to Ship details, open both documents, close them, switch
   tabs with a document open and confirm it doesn't reappear on return.
