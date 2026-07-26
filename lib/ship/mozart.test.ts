import { describe, expect, it } from 'vitest';
import { AMENITIES_PREVIEW_COUNT, RIVERSIDE_MOZART } from './mozart';

describe('RIVERSIDE_MOZART', () => {
  it('carries both experience documents, culinary first', () => {
    expect(RIVERSIDE_MOZART.experiences.map((e) => e.id)).toEqual(['culinary', 'spa_fitness']);
  });

  it('gives every experience at least one section', () => {
    for (const experience of RIVERSIDE_MOZART.experiences) {
      expect(experience.sections.length).toBeGreaterThan(0);
    }
  });

  it('keeps section ids unique within an experience', () => {
    for (const experience of RIVERSIDE_MOZART.experiences) {
      const ids = experience.sections.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('gives every section non-empty text', () => {
    for (const experience of RIVERSIDE_MOZART.experiences) {
      for (const section of experience.sections) {
        expect(section.text.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('serves every image over https', () => {
    const urls = [
      ...RIVERSIDE_MOZART.gallery,
      ...RIVERSIDE_MOZART.experiences.flatMap((e) => [
        e.cardImage,
        e.heroImage,
        ...e.sections.flatMap((s) => s.images),
      ]),
    ];
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.startsWith('https://')).toBe(true);
    }
  });

  it('has more amenities than the card shows collapsed', () => {
    expect(RIVERSIDE_MOZART.amenities.length).toBeGreaterThan(AMENITIES_PREVIEW_COUNT);
  });

  it('keeps amenity ids unique', () => {
    const ids = RIVERSIDE_MOZART.amenities.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
