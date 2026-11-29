import { getCollection, type CollectionEntry } from 'astro:content';
import type { GuideCategory } from '../data/categories';

export async function getPublishedGuides(): Promise<CollectionEntry<'guides'>[]> {
  const all = await getCollection('guides', ({ data }) => !data.draft);
  return all.sort((a, b) => {
    const da = (a.data.updatedAt ?? a.data.publishedAt).getTime();
    const db = (b.data.updatedAt ?? b.data.publishedAt).getTime();
    return db - da;
  });
}

export function getRelatedGuides(
  allGuides: CollectionEntry<'guides'>[],
  current: CollectionEntry<'guides'>,
  limit = 3,
): CollectionEntry<'guides'>[] {
  const sameCategory = allGuides.filter(
    (g) => g.id !== current.id && g.data.category === current.data.category,
  );
  const sameTools = allGuides.filter(
    (g) =>
      g.id !== current.id &&
      g.data.category !== current.data.category &&
      g.data.relatedTools.some((t) => current.data.relatedTools.includes(t)),
  );
  const rest = allGuides.filter(
    (g) =>
      g.id !== current.id &&
      g.data.category !== current.data.category &&
      !g.data.relatedTools.some((t) => current.data.relatedTools.includes(t)),
  );
  return [...sameCategory, ...sameTools, ...rest].slice(0, limit);
}

export function filterGuidesByCategory(
  allGuides: CollectionEntry<'guides'>[],
  category: GuideCategory,
): CollectionEntry<'guides'>[] {
  return allGuides.filter((g) => g.data.category === category);
}
