import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { readFile, unlink } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = dirname(currentFile);
const uploadsDirectory = join(currentDirectory, 'uploads');
const seedFile = join(currentDirectory, 'data', 'products.seed.json');
const port = Number(process.env.PORT ?? 3000);
const pageSizeDefault = 8;
const pageSizeMaximum = 50;

mkdirSync(uploadsDirectory, { recursive: true });

const seedProducts = JSON.parse(readFileSync(seedFile, 'utf8'));
let products = seedProducts.map((product) => ({ ...product }));
let nextProductId = Math.max(0, ...products.map((product) => product.id)) + 1;

const allowedImageTypes = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif']
]);

const storage = multer.diskStorage({
  destination: uploadsDirectory,
  filename: (_request, file, callback) => {
    const extension = allowedImageTypes.get(file.mimetype);
    callback(null, `${randomUUID()}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    if (!allowedImageTypes.has(file.mimetype)) {
      callback(new Error('Solo se permiten imágenes JPEG, PNG, WebP o GIF.'));
      return;
    }

    callback(null, true);
  }
});

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(uploadsDirectory));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.get('/api/productos', (request, response) => {
  const page = parsePositiveInteger(request.query.page, 1);
  const pageSize = parsePositiveInteger(request.query.pageSize, pageSizeDefault);

  if (!page || !pageSize || pageSize > pageSizeMaximum) {
    response.status(400).json({
      message: `page y pageSize deben ser enteros positivos; pageSize no puede superar ${pageSizeMaximum}.`
    });
    return;
  }

  const total = products.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;

  response.json({
    data: products.slice(start, start + pageSize),
    page,
    pageSize,
    total,
    totalPages
  });
});

app.get('/api/productos/:id', (request, response) => {
  const product = findProduct(request.params.id);

  if (!product) {
    response.status(404).json({ message: 'Producto no encontrado.' });
    return;
  }

  response.json(product);
});

app.post('/api/productos', (request, response) => {
  const productData = validateProduct(request.body);

  if (!productData) {
    response.status(400).json({
      message: 'nombre, descripción y un precio válido son obligatorios; imagen debe ser una ruta local.'
    });
    return;
  }

  const product = { id: nextProductId++, ...productData };
  products.push(product);
  response.status(201).json(product);
});

app.put('/api/productos/:id', (request, response) => {
  const productIndex = products.findIndex((product) => product.id === Number(request.params.id));

  if (productIndex === -1) {
    response.status(404).json({ message: 'Producto no encontrado.' });
    return;
  }

  const productData = validateProduct(request.body);

  if (!productData) {
    response.status(400).json({
      message: 'nombre, descripción y un precio válido son obligatorios; imagen debe ser una ruta local.'
    });
    return;
  }

  products[productIndex] = { id: products[productIndex].id, ...productData };
  response.json(products[productIndex]);
});

app.delete('/api/productos/:id', (request, response) => {
  const productIndex = products.findIndex((product) => product.id === Number(request.params.id));

  if (productIndex === -1) {
    response.status(404).json({ message: 'Producto no encontrado.' });
    return;
  }

  products.splice(productIndex, 1);
  response.status(204).end();
});

app.post('/api/uploads', upload.single('file'), async (request, response) => {
  if (!request.file) {
    response.status(400).json({ message: 'Selecciona una imagen para subir.' });
    return;
  }

  const fileContents = await readFile(request.file.path);
  if (!hasValidImageSignature(fileContents, request.file.mimetype)) {
    await unlink(request.file.path);
    response.status(400).json({ message: 'El archivo no contiene una imagen válida.' });
    return;
  }

  response.status(201).json({ imagen: `/uploads/${request.file.filename}` });
});

app.use((error, _request, response, _next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    response.status(413).json({ message: 'La imagen no puede superar los 5 MB.' });
    return;
  }

  if (error instanceof multer.MulterError || error.message.startsWith('Solo se permiten')) {
    response.status(400).json({ message: error.message });
    return;
  }

  console.error(error);
  response.status(500).json({ message: 'Error interno del servidor.' });
});

export { app };

if (process.argv[1] && resolve(process.argv[1]) === currentFile) {
  app.listen(port, () => {
    console.log(`API lista en http://localhost:${port}`);
  });
}

function parsePositiveInteger(value, defaultValue) {
  if (value === undefined) {
    return defaultValue;
  }

  const parsedValue = Number(value);
  return Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : null;
}

function findProduct(id) {
  const parsedId = Number(id);
  return Number.isInteger(parsedId)
    ? products.find((product) => product.id === parsedId)
    : undefined;
}

function validateProduct(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return null;
  }

  const nombre = typeof input.nombre === 'string' ? input.nombre.trim() : '';
  const descripcion = typeof input.descripcion === 'string' ? input.descripcion.trim() : '';
  const precio = input.precio === null || input.precio === undefined || input.precio === ''
    ? Number.NaN
    : Number(input.precio);
  const imagen = input.imagen === undefined ? '' : input.imagen;
  const localImagePath = typeof imagen === 'string'
    && (imagen === '' || imagen.startsWith('/uploads/'))
    && !imagen.includes('..');

  if (
    !nombre
    || nombre.length > 120
    || !descripcion
    || descripcion.length > 2000
    || !Number.isFinite(precio)
    || precio < 0
    || !localImagePath
  ) {
    return null;
  }

  return { nombre, descripcion, precio, imagen };
}

function hasValidImageSignature(fileContents, mimeType) {
  if (mimeType === 'image/png') {
    return fileContents.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }

  if (mimeType === 'image/jpeg') {
    return fileContents[0] === 255 && fileContents[1] === 216 && fileContents[2] === 255;
  }

  if (mimeType === 'image/gif') {
    const signature = fileContents.subarray(0, 6).toString('ascii');
    return signature === 'GIF87a' || signature === 'GIF89a';
  }

  if (mimeType === 'image/webp') {
    return fileContents.subarray(0, 4).toString('ascii') === 'RIFF'
      && fileContents.subarray(8, 12).toString('ascii') === 'WEBP';
  }

  return false;
}
