'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { XIcon } from '@phosphor-icons/react';
// Radix dialog primitives directly, not the shadcn Dialog wrapper: that wrapper
// hardcodes a fixed, body-portaled, viewport-wide overlay. This document must
// stay confined to the itinerary panel, so it renders inline (no Portal) with
// modal={false} — keeping the chat dock and voice input interactive.
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ShipExperienceSection } from '@/components/panels/ship/ship-experience-section';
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
    <DialogPrimitive.Root
      open={experience != null}
      onOpenChange={(open) => !open && onClose()}
      modal={false}
    >
      {experience && (
        <>
          {/* Hand-rolled scrim: DialogPrimitive.Overlay renders null under
              `modal={false}` (react-dialog/dist/index.mjs:96), and dropping
              modal={false} would take the chat dock and voice input down with
              it. pointer-events-none because the panel behind is already inert
              and the dock outside the panel must stay clickable. */}
          <div
            aria-hidden
            className="animate-in fade-in-0 bg-primary/25 pointer-events-none absolute inset-0 z-30 backdrop-blur-md duration-200"
          />
          <DialogPrimitive.Content
            ref={contentRef}
            onInteractOutside={(event) => event.preventDefault()}
            // Inset rather than edge-to-edge so the document reads as a sheet over
            // the panel. `left-18` clears the chat controls column, the same lane
            // the panel underneath keeps free.
            className="bg-beige-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 scrollbar-hide absolute top-6 right-6 bottom-6 left-18 z-40 overflow-y-auto rounded-3xl shadow-2xl outline-none"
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
            {/* Sticky so the other document stays one tap away from anywhere in
                a seven-section read. Opaque background: the sections scroll
                underneath it. */}
            <div className="bg-beige-200 sticky top-0 z-10 flex gap-2 px-8 py-3">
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
            <div className="mx-auto flex max-w-[1100px] flex-col gap-12 p-8 pt-4">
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
        </>
      )}
    </DialogPrimitive.Root>
  );
}
