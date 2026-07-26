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
            <Image
              src={lead}
              alt={section.title}
              fill
              sizes="(max-width: 1024px) 100vw, 420px"
              className="object-cover"
            />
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
