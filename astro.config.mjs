import { readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwind from '@tailwindcss/vite';

const discovery = {
  name: 'canonical-robots',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const file = new URL('robots.txt', dir);
      const robots = await readFile(file, 'utf8');
      await writeFile(file, robots.replace(/^Sitemap: .*$/m, 'Sitemap: ' + new URL('/sitemap-index.xml', site)));
    },
  },
};

const site = process.env.SITE_URL || 'https://zenith-woodworks.github.io/';

export default defineConfig({
  site,
  trailingSlash: 'always',
  integrations: [mdx(), sitemap(), discovery],
  vite: { plugins: [tailwind()] },
});
