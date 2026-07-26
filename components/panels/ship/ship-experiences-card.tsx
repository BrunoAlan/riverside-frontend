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
                <Image
                  src={experience.cardImage}
                  alt=""
                  fill
                  sizes="96px"
                  className="object-cover"
                />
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
