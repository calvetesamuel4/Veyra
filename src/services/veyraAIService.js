const AI_API = import.meta.env.VITE_PYTHON_API_URL ?? 'http://localhost:8000';

export async function askVeyraAI(prompt, products, city = 'Bogotá') {
  const response = await fetch(`${AI_API}/api/ai/advice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ prompt, products, city }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? 'La IA no respondió.');
  return body;
}
