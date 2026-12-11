import express from 'express';

const app = express();
const port = Number(process.env.PORT ?? 8787);
const MELI_API = 'https://api.mercadolibre.com';

app.get('/health', (_request, response) => response.json({ status: 'ok' }));

app.get('/api/marketplace/mercadolibre/search', async (request, response) => {
  const query = String(request.query.q ?? '').trim();
  if (!query) return response.status(400).json({ error: 'El parámetro q es obligatorio.' });

  const url = new URL(`${MELI_API}/sites/MCO/search`);
  url.searchParams.set('q', query);
  url.searchParams.set('limit', String(Math.min(Math.max(Number(request.query.limit) || 24, 1), 50)));

  try {
    const headers = { Accept: 'application/json', 'User-Agent': 'Veyra/1.0 (MercadoLibre integration)' };
    if (process.env.MELI_ACCESS_TOKEN) headers.Authorization = `Bearer ${process.env.MELI_ACCESS_TOKEN}`;
    const apiResponse = await fetch(url, { headers });
    const body = await apiResponse.json();
    if (!apiResponse.ok) return response.status(apiResponse.status).json({
      error: 'Mercado Libre rechazó la consulta.',
      details: body?.message ?? body?.error ?? 'unknown_error',
      needsAuthorization: apiResponse.status === 401 || apiResponse.status === 403,
    });
    response.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return response.json(body);
  } catch {
    return response.status(502).json({ error: 'No se pudo contactar la API de Mercado Libre.' });
  }
});

app.listen(port, () => console.log(`Veyra API listening on http://localhost:${port}`));
