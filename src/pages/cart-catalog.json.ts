import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async () => {
  const products = await getCollection('products');
  return Response.json(products.map(({ id, data }) => ({
    id,
    name: data.title,
    image: data.images[0].src,
    price: Math.round(data.bundles[0].price * 100),
    stock: data.bundles[0].stock,
  })));
};
