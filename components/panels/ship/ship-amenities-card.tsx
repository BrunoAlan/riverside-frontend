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
