# Frontend de curso-angular-webapp

Interfaz web de catálogo creada con Angular 22 y componentes standalone. Se comunica con el API Express mediante el proxy de desarrollo configurado en `proxy.conf.json`.

## Requisitos

- Node.js `22.22.3` o superior dentro de la versión 22, `24.15` o superior dentro de la versión 24, o `26` o superior.
- npm 11.
- API iniciada en `http://localhost:3000`.

## Instalación y ejecución

Desde esta carpeta (`frontend/`):

```bash
npm install
npm start
```

Abre <http://localhost:4200>. En otra terminal, inicia el API desde `backend/` con `npm install` y `npm run dev`.

También puedes iniciar ambos servicios desde la raíz del repositorio con `npm run dev`.

## Funcionalidades

- Catálogo de productos con paginación.
- Vista de detalle y formularios para crear y editar productos.
- Carga y previsualización de imágenes JPEG, PNG, WebP o GIF de hasta 5 MB. El API guarda los archivos en disco.
- El proxy reenvía `/api` y `/uploads` al backend en `http://localhost:3000`.

## Pruebas y compilación

Desde esta carpeta:

```bash
npm test -- --watch=false
npm run build
```

El resultado de producción se genera en `dist/curso-angular-webapp/`.
