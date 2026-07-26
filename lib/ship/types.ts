import type { Icon } from '@phosphor-icons/react';
import type { ShipExperienceId } from '@/lib/agent-ui/commands';

/** One block of an experience document: a heading, a paragraph, and its images. */
export type ShipSection = {
  id: string;
  /** Small line above the title, from source titles shaped "KICKER / TITLE". */
  kicker?: string;
  title: string;
  text: string;
  /** 0-3 images. Sections with none render full width. */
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
  /** First entry is the hero; the rest are the thumbnail column. */
  gallery: string[];
  description: string;
  /** Revealed by "Read more". */
  descriptionRest: string;
  amenities: ShipAmenity[];
  experiences: ShipExperience[];
};
