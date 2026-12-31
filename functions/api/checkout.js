const maxBoxes = 99;
const singleBoxShipping = 499;

export async function onRequestPost({ request, env }) {
  const error = (message, status) => Response.json({ error: message }, { status });
  if (!env.STRIPE_SECRET_KEY || !env.SHIPPING_COUNTRIES || !env.SITE_URL) {
    return error('Checkout is not configured yet.', 503);
  }

  let items;
  try {
    const body = await request.text();
    if (body.length > 16000) return error('Cart is too large.', 413);
    ({ items } = JSON.parse(body));
  } catch {
    return error('Invalid cart.', 400);
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > maxBoxes) {
    return error('Choose at least one box.', 400);
  }

  const quantities = new Map();
  let boxes = 0;
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > maxBoxes) {
      return error('Invalid item or quantity.', 400);
    }
    quantities.set(item.id, (quantities.get(item.id) ?? 0) + item.quantity);
    boxes += item.quantity;
  }
  if (boxes > maxBoxes) return error('Cart can contain up to 99 boxes.', 400);

  try {
    const catalogResponse = await env.ASSETS.fetch(new URL('/cart-catalog.json', request.url));
    if (!catalogResponse.ok) return error('Product catalog is unavailable.', 503);
    const catalog = new Map((await catalogResponse.json()).map(item => [item.id, item]));
    const origin = new URL(env.SITE_URL).origin;
    const form = new URLSearchParams({
      mode: 'payment',
      success_url: origin + '/order-received/',
      cancel_url: origin + '/cart/',
    });
    const countries = [...new Set(env.SHIPPING_COUNTRIES.split(',').map(country => country.trim().toUpperCase()).filter(country => /^[A-Z]{2}$/.test(country)))];
    if (!countries.length) return error('Shipping destinations are not configured.', 503);
    countries.forEach(country => form.append('shipping_address_collection[allowed_countries][]', country));

    let index = 0;
    for (const [id, quantity] of quantities) {
      const product = catalog.get(id);
      if (!product || quantity > product.stock) return error('A product is unavailable in the requested quantity. Update your cart and try again.', 409);
      const line = `line_items[${index++}]`;
      form.set(line + '[quantity]', String(quantity));
      form.set(line + '[price_data][currency]', 'usd');
      form.set(line + '[price_data][unit_amount]', String(product.price));
      form.set(line + '[price_data][product_data][name]', product.name);
      form.set(line + '[price_data][product_data][metadata][sku]', id);
    }

    const rate = 'shipping_options[0][shipping_rate_data]';
    form.set(rate + '[type]', 'fixed_amount');
    form.set(rate + '[display_name]', boxes >= 2 ? 'Free shipping' : 'Standard shipping');
    form.set(rate + '[fixed_amount][currency]', 'usd');
    form.set(rate + '[fixed_amount][amount]', String(boxes >= 2 ? 0 : singleBoxShipping));

    const payment = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    const session = await payment.json();
    if (!payment.ok || !session.url || new URL(session.url).origin !== 'https://checkout.stripe.com') {
      console.error('Stripe Checkout could not be created', payment.status, payment.headers.get('request-id'));
      return error('Could not open checkout. Please try again.', 502);
    }
    return Response.json({ url: session.url });
  } catch (cause) {
    console.error('Checkout request failed', cause instanceof Error ? cause.name : 'unknown');
    return error('Checkout is temporarily unavailable.', 503);
  }
}
