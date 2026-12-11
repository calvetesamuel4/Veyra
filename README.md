# Veyra

Primera entrega funcional de Veyra, basada en la pantalla de acceso de Figma.

## Ejecutar

```bash
npm install
npm run dev
```

Para generar una versión de producción:

```bash
npm run build
```

## Alcance actual

- Registro, inicio de sesión y recuperación de contraseña reales mediante Firebase Authentication.
- Navegación funcional: catálogo, guardados, comparador, alertas, oportunidades y Veyra AI.
- Datos de demostración claramente identificados.
- Productos guardados, comparador y estado de alertas persistidos por cuenta en Firestore.
- Organización basada en SmartCRM: `config`, `components`, `pages`, `styles` y rutas protegidas.
- Inicio de sesión con Google preparado con Firebase Authentication.

## Activar Google

1. Copia `.env.example` como `.env` y completa los valores de tu proyecto Firebase.
2. En Firebase Console, activa **Authentication → Sign-in method → Google**.
3. Añade el dominio local y el de producción a los dominios autorizados de Firebase.

No incluyas el archivo `.env` en Git.

## Mercado Libre

La búsqueda real se ejecuta desde el servicio local, no desde el navegador:

```bash
npm run dev
```

Registra una aplicación en Mercado Libre Developers y autorízala mediante OAuth. Guarda el `access_token` resultante únicamente como `MELI_ACCESS_TOKEN` en `.env`; nunca uses un nombre con prefijo `VITE_`. El servidor consulta `GET /sites/MCO/search` y el cliente muestra publicaciones, fotos, precios y enlaces reales.

## Próxima fase

Las APIs y el backend se implementarán al final. Se prepararán adaptadores del lado del servidor para Mercado Libre y otros proveedores, además de persistencia, autenticación real, historial de precios y notificaciones. Las credenciales nunca se expondrán en el navegador.
# Veyra
