import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const guides = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/guides' }),
  schema: z.object({
    title: z.string().max(60),
    description: z.string().max(140),
    category: z.enum(['결제', '면세', '직구', '택스프리', '여행준비']),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    keywords: z.array(z.string()).default([]),
    relatedTools: z
      .array(
        z.enum([
          'japan-tax-refund',
          'china-payment-fee',
          'fx-dcc-atm',
          'duty-free-800',
          'customs-150',
        ]),
      )
      .default([]),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { guides };
