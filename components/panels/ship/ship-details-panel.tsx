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
    // The root stays a non-scrolling positioning context so the document modal
    // added in Task 4 can sit at `absolute inset-0` without being dragged around
    // by this panel's scroll offset — the same shape PanelCabinSelection uses.
    <div className="relative h-full w-full overflow-hidden">
      {/* pt-20 clears the tab pill bar; pl-18 clears the chat controls column at
          the bottom left — the same clearance ExcursionsPanel uses. */}
      <div
        className="scrollbar-hide flex h-full gap-4 overflow-y-auto pt-20 pr-6 pb-6 pl-18"
        inert={openExperience != null}
      >
        {/* self-start keeps the card hugging its content instead of stretching to
            the panel height, the way the amenities and experiences cards do. */}
        <Card className="bg-beige-50 border-beige-400/50 flex min-w-0 flex-[2] flex-col gap-4 self-start rounded-2xl p-5 shadow-none">
          {/* Height tracks width so the hero keeps a sane shape on any screen —
              a fixed height turns into a ~4:1 letterbox on a wide monitor. The
              min/max clamp it on very small and very large viewports. */}
          <div className="aspect-[5/2] max-h-[34rem] min-h-72 w-full shrink-0">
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
        <div className="flex w-[380px] shrink-0 flex-col gap-4">
          <ShipAmenitiesCard amenities={ship.amenities} />
          <ShipExperiencesCard experiences={ship.experiences} onOpen={onOpenExperience} />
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
