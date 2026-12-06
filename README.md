# curso-angular-webapp

Aplicación de ejemplo con frontend Angular 22 y API Node.js/Express. No utiliza PHP, JSON Server ni una base de datos.

## Requisitos

- Node.js `22.22.3` o superior dentro de la versión 22, `24.15` o superior dentro de la versión 24, o `26` o superior.
- npm 11.

## Instalación

Desde la carpeta raíz del proyecto:

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
```

## Iniciar la aplicación

Desde la carpeta raíz:

```bash
npm run dev
```

Esto inicia la API y el frontend. Abre <http://localhost:4200> para usar la aplicación. La API escucha en <http://localhost:3000>; su endpoint de salud es <http://localhost:3000/api/health>. Detén ambos procesos con `Ctrl+C`.

El frontend reenvía las solicitudes `/api` y `/uploads` al backend mediante `frontend/proxy.conf.json`.

## Datos e imágenes

- Al iniciar, la API carga los 17 productos incluidos en `backend/data/products.seed.json` en memoria. Los cambios en productos se pierden al reiniciar el backend.
- Las imágenes cargadas se guardan en `backend/uploads/` y se sirven desde `/uploads`. Los archivos permanecen en disco al reiniciar el backend; los registros de productos vuelven a la semilla.
- Se aceptan imágenes JPEG, PNG, WebP y GIF, con un tamaño máximo de 5 MB.

## Pruebas y compilación

Desde la carpeta raíz:

```bash
npm test
npm run build
```

La compilación de producción del frontend queda en `frontend/dist/`.

## Estructura

- `frontend/`: aplicación Angular standalone, componentes, rutas y proxy de desarrollo.
- `backend/`: API Express, datos semilla y pruebas del API.
