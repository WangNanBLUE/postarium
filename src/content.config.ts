import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    date: z.iso.date(),
    type: z.enum(['essay', 'project', 'moment']),
    image: z.string().startsWith('/images/'),
    imageAlt: z.string().min(1),
    featuredOrder: z.number().int().min(1).max(32).optional(),
  }),
});

export const collections = { posts };
