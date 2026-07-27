'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { ShipExperienceSection } from '@/components/panels/ship/ship-experience-section';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { ShipExperienceId } from '@/lib/agent-ui/commands';
import { cn } from '@/lib/shadcn/utils';
import type { ShipExperience } from '@/lib/ship/types';

type ShipExperienceModalProps = {
  /** Every document, for the switcher. */
  experiences: ShipExperience[];
  experience: ShipExperience | null;
  onSelect: (id: ShipExperienceId) => void;
  onClose: () => void;
};

export function ShipExperienceModal({
  experiences,
  experience,
  onSelect,
  onClose,
}: ShipExperienceModalProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const openId = experience?.id;

  // Switching documents keeps the same scroll container mounted, so without this
  // the reader lands wherever they were in the previous one.
  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
  }, [openId]);

  return (
    <Dialog open={experience != null} onOpenChange={(open) => !open && onClose()}>
      {experience && (
        // Same Dialog as the excursion detail: portaled, dimmed and blurred
        // overlay across the viewport, centered content. Overrides only the size
        // (a long document, not a card) and the padding, which the sections and
        // the sticky switcher manage themselves.
        <DialogContent
          ref={contentRef}
          className="bg-beige-200 scrollbar-hide max-h-[90vh] w-[92vw] max-w-[1100px] gap-0 overflow-y-auto rounded-2xl p-0"
        >
          <div className="relative h-72 w-full shrink-0">
            <Image
              src={experience.heroImage}
              alt={experience.label}
              fill
              sizes="1100px"
              className="object-cover"
              priority
            />
          </div>
          {/* Sticky so the other document stays one tap away from anywhere in
              a seven-section read. Opaque background: the sections scroll
              underneath it. */}
          <div className="bg-beige-200 sticky top-0 z-10 flex flex-wrap gap-2 px-6 py-3 lg:px-8">
            {experiences.map((item) => {
              const active = item.id === experience.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'true' : undefined}
                  onClick={() => !active && onSelect(item.id)}
                  className={cn(
                    'cursor-pointer rounded-full px-5 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-beige-300 hover:bg-beige-400/40 text-primary'
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-12 p-6 pt-4 lg:p-8 lg:pt-4">
            <DialogTitle className="font-display text-primary text-4xl">
              {experience.label}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {experience.label} aboard the Riverside Mozart
            </DialogDescription>
            {experience.sections.map((section, index) => (
              <ShipExperienceSection key={section.id} section={section} index={index} />
            ))}
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
