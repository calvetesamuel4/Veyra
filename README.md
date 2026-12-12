# Veyra

### Inteligencia para comprar mejor.

Veyra es una plataforma inteligente de comparación y análisis de productos diseñada para ayudar a los usuarios a tomar mejores decisiones de compra. Integra información de marketplaces, herramientas de comparación y un motor de recomendaciones que analiza diferentes criterios para identificar las opciones más convenientes.

El objetivo de Veyra es transformar la búsqueda de productos en una experiencia más sencilla, organizada e inteligente.

---

## Características principales

- **Catálogo de productos:** exploración y búsqueda de productos.
- **Comparador:** análisis de diferentes alternativas de compra.
- **Productos guardados:** almacenamiento de productos favoritos.
- **Alertas:** seguimiento del estado de alertas por usuario.
- **Oportunidades:** identificación de alternativas interesantes.
- **Veyra AI:** motor de recomendaciones basado en presupuesto, calidad, relevancia y tiempos de entrega.
- **Mercado Libre:** integración con el marketplace colombiano.
- **Autenticación:** registro, inicio de sesión y recuperación de contraseña mediante Firebase.
- **Google Authentication:** inicio de sesión con cuenta de Google.
- **Persistencia:** almacenamiento de información de usuarios mediante Cloud Firestore.

---

## Tecnologías utilizadas

### Frontend
- React
- Vite
- JavaScript
- React Router DOM
- Lucide React

### Backend
- Node.js
- Express
- Python
- Firebase Authentication
- Cloud Firestore

### Integraciones
- Mercado Libre API
- Firebase
- Google Authentication

---

## Arquitectura del proyecto

Veyra utiliza una arquitectura dividida en tres componentes principales:

| Componente | Tecnología | Responsabilidad |
|---|---|---|
| Frontend | React + Vite | Interfaz y experiencia de usuario |
| API | Node.js + Express | Servicios e integración con Mercado Libre |
| Motor inteligente | Python | Análisis y recomendaciones de productos |
| Base de datos | Firebase Firestore | Persistencia de información |
| Autenticación | Firebase Auth | Gestión de usuarios y sesiones |

---

## Estructura del proyecto

```text
Veyra/
│
├── public/
│
├── python/
│   └── veyra_ai.py
│
├── server/
│   └── index.js
│
├── src/
│   ├── components/
│   ├── config/
│   ├── pages/
│   ├── styles/
│   └── ...
│
├── .env.example
├── .gitignore
├── firebase.json
├── firestore.rules
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

---

## Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/calvetesamuel4/Veyra.git
```

### 2. Entrar al proyecto

```bash
cd Veyra
```

### 3. Instalar dependencias

```bash
npm install
```

### 4. Configurar variables de entorno

Crea un archivo `.env` en la raíz del proyecto tomando como referencia `.env.example`.

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-storage-bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id

VITE_API_URL=http://localhost:8787
VITE_PYTHON_API_URL=http://localhost:8000

MELI_ACCESS_TOKEN=
MELI_CLIENT_ID=
MELI_CLIENT_SECRET=
MELI_REFRESH_TOKEN=
```

Completa las credenciales correspondientes a tus servicios.

**Importante:** nunca publiques el archivo `.env` ni expongas credenciales privadas en el frontend.

---

## Configuración de Firebase

Para habilitar los servicios de Firebase:

1. Crea o selecciona un proyecto en Firebase Console.
2. Registra una aplicación web.
3. Configura las variables de entorno.
4. Activa Firebase Authentication.
5. Habilita los métodos de autenticación que utilizará la aplicación.
6. Configura Cloud Firestore.
7. Revisa las reglas de seguridad de Firestore.

---

## Configuración de Mercado Libre

Veyra utiliza la API de Mercado Libre para consultar publicaciones del marketplace colombiano.

La integración se realiza desde el backend para evitar exponer credenciales privadas en el navegador.

El servidor utiliza el sitio:

```text
MCO - Colombia
```

Variables de entorno:

```env
MELI_ACCESS_TOKEN=
MELI_CLIENT_ID=
MELI_CLIENT_SECRET=
MELI_REFRESH_TOKEN=
```

El token puede configurarse directamente o gestionarse mediante el mecanismo de renovación OAuth implementado en el motor Python.

---

## Ejecución del proyecto

Veyra permite ejecutar simultáneamente sus tres servicios mediante un solo comando.

```bash
npm run dev
```

Este comando inicia:

| Servicio | Puerto | Dirección |
|---|---|---|
| Frontend | 5173 | http://localhost:5173 |
| Backend Node.js | 8787 | http://localhost:8787 |
| Motor Python | 8000 | http://localhost:8000 |

También puedes ejecutar cada servicio individualmente:

**Frontend:**

```bash
npm run dev:web
```

**Backend Node.js:**

```bash
npm run dev:api
```

**Motor Python:**

```bash
npm run dev:ai
```

---

## Motor de inteligencia artificial

Veyra incorpora un motor de recomendaciones desarrollado en Python.

Su funcionamiento se basa en el análisis de diferentes características de los productos:

- Precio y presupuesto disponible.
- Reputación del producto.
- Disponibilidad de información de entrega.
- Relevancia según las necesidades del usuario.
- Preferencias de compra.

El motor calcula una puntuación para cada producto y genera recomendaciones explicables.

### Endpoint de recomendaciones

```http
POST /api/ai/advice
```

El servicio devuelve recomendaciones, criterios utilizados y posibles aspectos que el usuario debería considerar antes de comprar.

---

## API

### Backend Node.js

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/health` | Comprobar el estado del servidor |
| GET | `/api/marketplace/mercadolibre/search?q=producto` | Buscar productos en Mercado Libre |

### Motor Python

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/health` | Comprobar el estado del servicio |
| GET | `/api/marketplace/mercadolibre/search?q=producto` | Consultar publicaciones |
| POST | `/api/ai/advice` | Obtener recomendaciones inteligentes |

---

## Compilar para producción

Para generar la versión optimizada del frontend:

```bash
npm run build
```

Para ejecutar una vista previa de la compilación:

```bash
npm run preview
```

---

## Estado del proyecto

**Versión:** 0.1.0

**Estado:** En desarrollo.

Veyra se encuentra en una etapa de desarrollo progresivo. Sus funcionalidades se están construyendo e integrando por componentes.

---

## Autor

**Samuel David Calvete**

Desarrollador Full-Stack

GitHub: [@calvetesamuel4](https://github.com/calvetesamuel4)

---

<p align="center">
  <strong>Veyra</strong><br>
  Compra con inteligencia. Decide mejor.
</p>
