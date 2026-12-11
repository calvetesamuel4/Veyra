"""Motor Python de Veyra.

No requiere paquetes externos: sirve la API, consulta Mercado Libre y genera
recomendaciones explicables a partir de presupuesto, calidad y entrega.
"""
from __future__ import print_function

import json
import os
import re
import unicodedata
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote, urlencode, urlparse
from urllib.request import Request, urlopen


def normalized(value):
    text = unicodedata.normalize("NFD", str(value or ""))
    return "".join(c for c in text if unicodedata.category(c) != "Mn").lower()


def number_from_text(text):
    values = re.findall(r"(?:\$\s*)?([\d.]{4,})", str(text or ""))
    if not values:
        return None
    digits = re.sub(r"\D", "", values[0])
    return int(digits) if digits else None


def delivery_points(product):
    delivery = normalized(product.get("delivery") or product.get("deliveryEstimate", {}).get("range"))
    if "hoy" in delivery:
        return 26
    if "1" in delivery and "2" in delivery:
        return 22
    if "2" in delivery or "5" in delivery:
        return 15
    if "confirmar" in delivery:
        return 4
    return 9


INTENT_TERMS = {
    "gaming": ("gaming", "juego", "juegos", "fps", "consola", "grafica"),
    "study": ("estudio", "estudiar", "universidad", "clase", "tarea"),
    "work": ("trabajo", "oficina", "programar", "diseno", "editar"),
    "portable": ("portatil", "ligero", "viaje", "movilidad", "bateria"),
    "value": ("barato", "economico", "ahorrar", "oferta", "precio"),
    "speed": ("rapido", "urgente", "hoy", "manana", "entrega", "llegada"),
}


def infer_intents(text):
    clean = normalized(text)
    return [name for name, terms in INTENT_TERMS.items() if any(term in clean for term in terms)]


def relevance_points(product, intents):
    searchable = normalized(" ".join(str(product.get(key, "")) for key in ("name", "kind", "brand", "attributes")))
    signals = {
        "gaming": ("gaming", "game", "rtx", "playstation", "xbox", "nintendo"),
        "study": ("portatil", "laptop", "tablet", "libro", "ipad"),
        "work": ("portatil", "laptop", "monitor", "macbook", "thinkpad"),
        "portable": ("portatil", "laptop", "tablet", "celular", "iphone", "samsung"),
        "value": ("oferta", "descuento"),
    }
    return sum(8 for intent in intents if any(term in searchable for term in signals.get(intent, ())))


def score_product(product, budget, wants_speed, intents):
    price = float(product.get("price") or 0)
    reputation = float(product.get("score") or 0)
    if reputation <= 1:
        reputation *= 5
    price_score = 16
    if budget:
        if price <= budget:
            price_score = 32 - min(12, (price / max(budget, 1)) * 10)
        else:
            price_score = max(0, 14 - ((price - budget) / max(budget, 1)) * 20)
    quality_score = min(25, reputation * 5)
    shipping_score = delivery_points(product)
    if wants_speed:
        shipping_score *= 1.35
        price_score *= .75
    relevance_score = min(18, relevance_points(product, intents))
    return round(max(0, min(100, price_score + quality_score + shipping_score + relevance_score)), 1)


def recommendation(payload):
    prompt = str(payload.get("prompt") or "")
    products = payload.get("products") or []
    if not isinstance(products, list):
        products = []
    clean = normalized(prompt)
    budget = number_from_text(prompt)
    intents = infer_intents(prompt)
    wants_speed = "speed" in intents
    ranked = []
    for product in products[:12]:
        if not isinstance(product, dict):
            continue
        copy = dict(product)
        copy["veyraScore"] = score_product(copy, budget, wants_speed, intents)
        ranked.append(copy)
    ranked.sort(key=lambda item: item["veyraScore"], reverse=True)
    if not ranked:
        message = "Cuéntame qué producto buscas, tu presupuesto y si prefieres precio, rendimiento, portabilidad o entrega. Así puedo construir una comparación útil."
    else:
        best = ranked[0]
        reasons = []
        if budget and float(best.get("price") or 0) <= budget:
            reasons.append("se ajusta al presupuesto indicado")
        elif budget:
            reasons.append("supera el presupuesto indicado, así que conviene revisar alternativas")
        if wants_speed:
            reasons.append("da prioridad a la entrega")
        else:
            reasons.append("equilibra precio, reputación y logística disponible")
        if intents:
            reasons.append("tiene señales relacionadas con " + ", ".join(intents))
        message = "Mi primera opción es {0} porque {1}.".format(best.get("name", "este producto"), " y ".join(reasons))
    tradeoffs = []
    for product in ranked[:3]:
        price = float(product.get("price") or 0)
        if budget and price > budget:
            tradeoffs.append("{0} supera el presupuesto por {1}.".format(product.get("name"), int(price - budget)))
        elif product.get("delivery") and "confirmar" in normalized(product.get("delivery")):
            tradeoffs.append("{0} no tiene una fecha de entrega confirmada.".format(product.get("name")))
    return {
        "answer": message,
        "recommendations": [{"id": item.get("id"), "name": item.get("name"), "score": item["veyraScore"], "delivery": item.get("delivery")} for item in ranked[:3]],
        "criteria": {"budget": budget, "prioritizesDelivery": wants_speed, "intents": intents, "city": payload.get("city") or "Bogotá"},
        "tradeoffs": tradeoffs,
        "disclaimer": "La recomendación es orientativa. Confirma precio, inventario y fecha de llegada en la publicación antes de comprar.",
        "generatedAt": datetime.utcnow().isoformat() + "Z",
    }


def mercado_libre_search(query, limit):
    url = "https://api.mercadolibre.com/sites/MCO/search?q={0}&limit={1}".format(quote(query), limit)
    headers = {"Accept": "application/json", "User-Agent": "Veyra-Python/1.0"}
    token = mercado_libre_token()
    if token:
        headers["Authorization"] = "Bearer " + token
    request = Request(url, headers=headers)
    with urlopen(request, timeout=12) as response:
        return json.loads(response.read().decode("utf-8"))


def mercado_libre_token():
    """Usa un token directo o renueva uno de servidor sin exponerlo al navegador."""
    token = os.environ.get("MELI_ACCESS_TOKEN")
    refresh = os.environ.get("MELI_REFRESH_TOKEN")
    client_id = os.environ.get("MELI_CLIENT_ID")
    client_secret = os.environ.get("MELI_CLIENT_SECRET")
    if token:
        return token
    if not (refresh and client_id and client_secret):
        return None
    payload = urlencode({
        "grant_type": "refresh_token",
        "client_id": client_id,
        "client_secret": client_secret,
        "refresh_token": refresh,
    }).encode("utf-8")
    request = Request("https://api.mercadolibre.com/oauth/token", data=payload, headers={"Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json"})
    with urlopen(request, timeout=12) as response:
        return json.loads(response.read().decode("utf-8")).get("access_token")


class VeyraHandler(BaseHTTPRequestHandler):
    def send_json(self, status, body):
        data = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Access-Control-Allow-Origin", "http://localhost:5173")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "http://localhost:5173")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/health":
            return self.send_json(200, {"status": "ok", "service": "veyra-python-ai"})
        if parsed.path == "/api/marketplace/mercadolibre/search":
            args = parse_qs(parsed.query)
            query = (args.get("q") or [""])[0].strip()
            if not query:
                return self.send_json(400, {"error": "El parámetro q es obligatorio."})
            try:
                limit = min(max(int((args.get("limit") or [24])[0]), 1), 50)
                return self.send_json(200, mercado_libre_search(query, limit))
            except Exception as error:
                return self.send_json(502, {"error": "No se pudo consultar Mercado Libre desde Python.", "details": str(error)})
        return self.send_json(404, {"error": "Ruta no encontrada."})

    def do_POST(self):
        if urlparse(self.path).path != "/api/ai/advice":
            return self.send_json(404, {"error": "Ruta no encontrada."})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(size).decode("utf-8"))
            return self.send_json(200, recommendation(payload))
        except Exception as error:
            return self.send_json(400, {"error": "No pudimos interpretar la consulta.", "details": str(error)})

    def log_message(self, format, *args):
        print("[Veyra Python] " + format % args)


if __name__ == "__main__":
    port = int(os.environ.get("VEYRA_PYTHON_PORT", "8000"))
    print("Veyra Python AI listening on http://localhost:{0}".format(port))
    ThreadingHTTPServer(("127.0.0.1", port), VeyraHandler).serve_forever()
