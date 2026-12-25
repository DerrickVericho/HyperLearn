import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const modul = defineCollection({
  loader: glob({
    pattern: '*/pelajaran.mdx',
    base: './src/modules',
    generateId: ({ entry }) => entry.split('/')[0], // nama folder menjadi alamat halaman
  }),
  schema: z.object({ judul: z.string(), ringkasan: z.string(), tahap: z.number().int().min(0).max(4) }),
});

export const collections = { modul };
