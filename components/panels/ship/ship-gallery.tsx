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
        <Image
          src={activeSrc}
          alt={alt}
          fill
          sizes="(max-width: 1280px) 100vw, 1024px"
          className="object-cover"
        />
      </div>
      {images.length > 1 && (
        // The thumbnails split whatever height the hero has, so the column stays
        // flush with it instead of clipping on short viewports or leaving a gap
        // on tall ones.
        <div className="flex w-28 shrink-0 flex-col gap-3 overflow-hidden xl:w-32">
          {images.map((src, index) =>
            index === activeIndex ? null : (
              <button
                key={src}
                type="button"
                aria-label={`Show image ${index + 1}`}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  'relative min-h-0 w-full flex-1 cursor-pointer overflow-hidden rounded-xl',
                  'opacity-90 transition hover:opacity-100'
                )}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="(max-width: 1280px) 112px, 128px"
                  className="object-cover"
                />
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
