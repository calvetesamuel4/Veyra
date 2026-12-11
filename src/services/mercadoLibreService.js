const API = import.meta.env.VITE_PYTHON_API_URL ?? import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

const toHttps = value => value?.replace(/^http:/, 'https:') ?? null;

function normalize(result) {
  const logistics = result.shipping?.logistic_type;
  const arrival = estimateArrival(result.shipping, logistics);
  return {
    id: result.id,
    name: result.title,
    kind: result.attributes?.find(attribute => attribute.id === 'BRAND')?.value_name ?? result.category_id,
    brand: result.attributes?.find(attribute => attribute.id === 'BRAND')?.value_name ?? 'Mercado Libre',
    price: result.price,
    old: result.original_price,
    score: result.seller?.seller_reputation?.transactions?.ratings?.positive ?? null,
    reviews: result.seller?.seller_reputation?.transactions?.total ?? null,
    tag: result.shipping?.free_shipping ? 'Envío gratis' : 'Mercado Libre',
    thumbnail: toHttps(result.thumbnail),
    shop: result.official_store_name ?? result.seller?.nickname ?? 'Mercado Libre',
    delivery: arrival.label,
    deliveryEstimate: arrival,
    permalink: result.permalink,
    condition: result.condition === 'new' ? 'Nuevo' : result.condition,
    source: 'Mercado Libre',
  };
}

function estimateArrival(shipping = {}, logistics) {
  if (shipping.tags?.includes('self_service')) return { label: 'Entrega estimada: hoy', range: 'hoy', verified: false };
  if (logistics === 'fulfillment') return { label: 'Entrega estimada: 1–2 días hábiles', range: '1–2 días hábiles', verified: false };
  if (shipping.free_shipping) return { label: 'Entrega estimada: 2–5 días hábiles', range: '2–5 días hábiles', verified: false };
  return { label: 'Entrega: fecha por confirmar', range: null, verified: false };
}

export async function searchMercadoLibre(query, { limit = 24 } = {}) {
  const cleanQuery = query?.trim();
  if (!cleanQuery) return [];
  const url = new URL('/api/marketplace/mercadolibre/search', API);
  url.searchParams.set('q', cleanQuery);
  url.searchParams.set('limit', String(Math.min(Math.max(limit, 1), 50)));
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.details ?? data.error ?? `Mercado Libre respondió ${response.status}`);
  return (data.results ?? []).map(normalize);
}
