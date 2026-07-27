'use client';

import { useState } from 'react';
import { ShipAmenitiesCard } from '@/components/panels/ship/ship-amenities-card';
import { ShipExperienceModal } from '@/components/panels/ship/ship-experience-modal';
import { ShipExperiencesCard } from '@/components/panels/ship/ship-experiences-card';
import { ShipGallery } from '@/components/panels/ship/ship-gallery';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { ShipExperienceId } from '@/lib/agent-ui/commands';
import { RIVERSIDE_MOZART } from '@/lib/ship/mozart';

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

  return (
    // Root vs. scroll area stay split so the scrolling half can go `inert` while
    // the document is open — the document itself is portaled to the app root and
    // no longer positions against this panel.
    <div className="relative h-full w-full overflow-hidden">
      {/* pt-20 clears the tab pill bar; pl-18 clears the chat controls column at
          the bottom left — the same clearance ExcursionsPanel uses. ChatDock
          anchors those controls at `bottom-4 left-4` with no breakpoints, so the
          closed-controls lane is 72px at every width. The open overlay is a wider
          lane (CHAT_DOCK_OPEN_LANE_PX, 424px) that this panel does not clear —
          same as ExcursionsPanel, out of scope here. */}
      <div
        className="scrollbar-hide h-full overflow-y-auto pt-20 pr-6 pb-6 pl-18"
        inert={openExperience != null}
      >
        {/* The card's width sets the hero's height, so letting it grow without
            limit is what cropped the photo to a band on wide monitors. 1600 and
            not the 1400 the cabin and package panels use: a 1400 cap would catch
            a 1512px laptop, landing the card at 1004px where it renders 1020
            today. */}
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 xl:flex-row">
          {/* xl:self-start is the prefix that matters. Above xl it keeps the card
              hugging its content instead of stretching to the panel height, the way
              the amenities and experiences cards do. Below xl the container is a
              column, where align-self acts horizontally — unprefixed, it would
              shrink the card to its content instead of spanning the wrapper.
              flex-[2] and the sidebar's shrink-0 carry the prefix because they are
              meaningless in column direction, not because they break anything. */}
          <Card className="bg-beige-50 border-beige-400/50 flex min-w-0 flex-col gap-4 rounded-2xl p-5 shadow-none xl:flex-[2] xl:self-start">
            {/* Height tracks width so the hero keeps its shape on any screen. No
                max-height: pairing one with a fixed aspect ratio let the box drift
                past 5:2 as the card widened, and object-cover cropped the photo to
                a sliver. At the 1600px cap the card is 1204px and the hero 465px,
                under the 544px clamp this replaces — which is what lets the clamp
                go. min-h-72 catches the narrow end, where it yields toward less
                cropping. */}
            <div className="aspect-[5/2] min-h-72 w-full shrink-0">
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
          </Card>
          {/* Grid at every width with a changing column count, rather than flex
              below xl and something else above it. Side by side when stacked: two
              full-width cards under the hero make the scroll long for no gain. */}
          <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 xl:w-[380px] xl:shrink-0 xl:grid-cols-1">
            <ShipAmenitiesCard amenities={ship.amenities} />
            <ShipExperiencesCard experiences={ship.experiences} onOpen={onOpenExperience} />
          </div>
        </div>
      </div>
      <ShipExperienceModal
        experiences={ship.experiences}
        experience={openExperience}
        onSelect={onOpenExperience}
        onClose={onCloseExperience}
      />
    </div>
  );
}
