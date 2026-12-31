import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const fields = {
  title: z.string(),
  description: z.string(),
  targetKeywords: z.array(z.string()),
  faqs: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
};

export const collections = {
  products: defineCollection({
    loader: glob({ base: './src/content/products', pattern: '*.mdx' }),
    schema: z.object({
      ...fields,
      images: z.array(z.object({ src: z.string(), alt: z.string().min(1), source: z.url().optional() })).min(1),
      bundles: z.array(z.object({
        label: z.string(),
        price: z.number().positive(),
        shipping: z.number().nonnegative(),
        compareAt: z.number().positive().optional(),
        badge: z.string().optional(),
        featured: z.boolean().default(false),
        stock: z.number().int().nonnegative(),
        stripeLink: z.string().regex(/^https:\/\/buy\.stripe\.com\/[a-zA-Z0-9_]+$/).optional(),
      })).min(1),
      detailImages: z.array(z.object({ src: z.string(), alt: z.string(), title: z.string(), caption: z.string(), crop: z.literal("32-fly-grid").optional() })).default([]),
      specs: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
      trustBadges: z.array(z.string()).default([]),
      flies: z.array(z.object({
        id: z.string(), name: z.string(), layer: z.number().int().min(0).max(2),
        size: z.string(), count: z.number().int().positive(),
      })).default([]),
    }),
  }),
  blog: defineCollection({
    loader: glob({ base: './src/content/blog', pattern: '*.mdx' }),
    schema: z.object({ ...fields, author: z.string(), credentials: z.string().optional() }),
  }),
};
