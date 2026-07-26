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
          className="bg-beige-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 absolute inset-0 z-30 overflow-y-auto outline-none"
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
