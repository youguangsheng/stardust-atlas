import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    published: z.coerce.date(),
    tags: z.array(z.string()).default([]),
  }),
});

const sourceUrl = z.url({ protocol: /^https?$/ });

const skillFields = {
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
};

const skills = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/skills' }),
  schema: z.discriminatedUnion('kind', [
    z.object({ ...skillFields, kind: z.literal('own'), source: sourceUrl.optional() }),
    z.object({
      ...skillFields,
      kind: z.literal('adopted'),
      author: z.string().trim().min(1),
      source: sourceUrl,
    }),
  ]),
});

export const collections = { posts, skills };
