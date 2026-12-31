import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { brand } from '../catalog';

export const prerender = true;

export const GET: APIRoute = async ({ site }) => {
  const [products, guides] = await Promise.all([getCollection('products'), getCollection('blog')]);
  const link = (section: string, entry: typeof products[number] | typeof guides[number]) =>
    `- [${entry.data.title}](${new URL(`/${section}/${entry.id}/`, site)}): ${entry.data.description}`;
  const prices = (bundles: typeof products[number]["data"]["bundles"]) => bundles.slice(0, 1).map(({ label, price, shipping, stock }) =>
    `${label}: USD ${price.toFixed(2)}, ${Number(shipping) ? `plus USD ${shipping} shipping` : 'free shipping'} (${stock > 0 ? 'in stock' : 'out of stock'})`).join('; ');
  return new Response([
    `# ${brand}`,
    '> Curated trout fly assortments for rivers and streams in North America and Europe.',
    'Choose dry flies for the surface, streamers for mid-water, and tungsten nymphs for deeper drifts. The kit mix is 30% dry flies, 20% streamers, and 50% tungsten nymphs.',
    'Mix and match any two boxes for free shipping.',
    ['## Products', ...products.map(entry => link('products', entry) + ' ' + prices(entry.data.bundles))].join('\n'),
    ['## Guides', ...guides.map(entry => link('blog', entry))].join('\n'),
  ].join('\n\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
