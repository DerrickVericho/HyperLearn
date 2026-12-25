import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';

export default defineConfig({
  integrations: [mdx(), react()],
  markdown: { shikiConfig: { theme: 'github-light-high-contrast' } }, // komentar tetap terbaca di latar terang
  devToolbar: { enabled: false },
});
