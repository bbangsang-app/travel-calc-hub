import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n/config';
import type { CategoryKey } from '../i18n/categories';

export type GuideEntry = CollectionEntry<'guides'> | CollectionEntry<'guidesEn'>;

export function getGuideSlug(guide: GuideEntry): string {
  return guide.id.replace(/^en\//, '');
}

export function getGuideHref(guide: GuideEntry, locale: Locale = guide.data.locale): string {
  const slug = getGuideSlug(guide);
  return locale === 'en' ? `/en/guides/${slug}/` : `/guides/${slug}/`;
}

export async function getPublishedGuides(locale: Locale = 'ko'): Promise<GuideEntry[]> {
  const collectionName = locale === 'en' ? 'guidesEn' : 'guides';
  const all = await getCollection(collectionName, ({ data }) => !data.draft);
  return all.sort((a, b) => {
    const da = (a.data.updatedAt ?? a.data.publishedAt).getTime();
    const db = (b.data.updatedAt ?? b.data.publishedAt).getTime();
    return db - da;
  });
}

export async function findGuidePair(
  translationKey: string,
  targetLocale: Locale,
): Promise<GuideEntry | undefined> {
  const list = await getPublishedGuides(targetLocale);
  return list.find((g) => g.data.translationKey === translationKey);
}

export function getRelatedGuides(
  allGuides: GuideEntry[],
  current: GuideEntry,
  limit = 3,
): GuideEntry[] {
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
  allGuides: GuideEntry[],
  category: CategoryKey,
): GuideEntry[] {
  return allGuides.filter((g) => g.data.category === category);
}
