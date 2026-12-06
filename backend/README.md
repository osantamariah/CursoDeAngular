# API de curso-angular-webapp

API REST de productos implementada con Node.js y Express 5. No utiliza una base de datos: los productos viven en memoria y se vuelven a cargar desde el archivo semilla al iniciar el servidor. Las imágenes se guardan en disco.

## Requisitos

- Node.js `22.22.3` o superior dentro de la versión 22, `24.15` o superior dentro de la versión 24, o `26` o superior.
- npm 11.

## Instalación y ejecución

Desde esta carpeta (`backend/`):

```bash
npm install
npm run dev
```

El servidor de desarrollo inicia en <http://localhost:3000>. Para iniciar sin modo watch, usa `npm start`. La comprobación de salud está disponible en <http://localhost:3000/api/health>.

Desde la raíz del repositorio también puedes iniciar solo el API con `npm run dev:api` o iniciar API y frontend juntos con `npm run dev`.

## Endpoints

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/health` | Estado del API |
| `GET` | `/api/productos?page=1&pageSize=8` | Lista productos paginados |
| `GET` | `/api/productos/:id` | Obtiene un producto |
| `POST` | `/api/productos` | Crea un producto |
| `PUT` | `/api/productos/:id` | Actualiza un producto |
| `DELETE` | `/api/productos/:id` | Elimina un producto |
| `POST` | `/api/uploads` | Sube una imagen usando multipart/form-data con el campo `file` |
| `GET` | `/uploads/:archivo` | Sirve una imagen guardada |

La respuesta paginada tiene la forma `{ "data": [], "page": 1, "pageSize": 8, "total": 17, "totalPages": 3 }`. El tamaño máximo de página es 50.

Un producto usa las propiedades `nombre`, `descripcion`, `precio` e `imagen`. El endpoint de carga de imágenes devuelve la ruta local en `imagen`, por ejemplo `{ "imagen": "/uploads/archivo.png" }`. Se admiten JPEG, PNG, WebP y GIF hasta 5 MB.

## Datos y pruebas

Al iniciar el servidor, se cargan los productos de `data/products.seed.json` en memoria. Los cambios de productos se pierden al reiniciar; los archivos de imagen en `uploads/` permanecen en disco.

Ejecuta las pruebas desde esta carpeta con:

```bash
npm test
```
