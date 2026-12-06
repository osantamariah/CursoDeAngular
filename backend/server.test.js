import assert from 'node:assert/strict';
import { once } from 'node:events';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { unlink } from 'node:fs/promises';
import { app } from './server.js';

const uploadsDirectory = fileURLToPath(new URL('./uploads/', import.meta.url));
let server;
let baseUrl;
let uploadedFilePath;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (uploadedFilePath) {
    await unlink(uploadedFilePath);
  }

  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

test('paginates the seeded products', async () => {
  const response = await fetch(`${baseUrl}/api/productos?page=2&pageSize=8`);
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.total, 17);
  assert.equal(result.totalPages, 3);
  assert.equal(result.data.length, 8);
  assert.equal(result.data[0].id, 9);
});

test('rejects invalid pagination parameters', async () => {
  const response = await fetch(`${baseUrl}/api/productos?pageSize=0`);

  assert.equal(response.status, 400);
});

test('supports product CRUD', async () => {
  const product = {
    nombre: 'Producto de prueba',
    descripcion: 'Descripción de prueba',
    precio: 12.5,
    imagen: '/uploads/product-placeholder.svg'
  };
  const createResponse = await fetch(`${baseUrl}/api/productos`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(product)
  });
  const created = await createResponse.json();

  assert.equal(createResponse.status, 201);

  const getResponse = await fetch(`${baseUrl}/api/productos/${created.id}`);
  assert.equal(getResponse.status, 200);

  const updateResponse = await fetch(`${baseUrl}/api/productos/${created.id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...product, nombre: 'Producto actualizado' })
  });
  const updated = await updateResponse.json();

  assert.equal(updateResponse.status, 200);
  assert.equal(updated.nombre, 'Producto actualizado');

  const deleteResponse = await fetch(`${baseUrl}/api/productos/${created.id}`, {
    method: 'DELETE'
  });
  assert.equal(deleteResponse.status, 204);

  const missingResponse = await fetch(`${baseUrl}/api/productos/${created.id}`);
  assert.equal(missingResponse.status, 404);
});

test('rejects invalid product data', async () => {
  const response = await fetch(`${baseUrl}/api/productos`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      nombre: 'Producto inválido',
      descripcion: 'Sin precio',
      precio: null,
      imagen: ''
    })
  });

  assert.equal(response.status, 400);
});

test('accepts and serves uploaded images from disk', async () => {
  const formData = new FormData();
  const samplePng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf5sAAAAASUVORK5CYII=',
    'base64'
  );
  formData.append('file', new Blob([samplePng], { type: 'image/png' }), 'sample.png');

  const uploadResponse = await fetch(`${baseUrl}/api/uploads`, {
    method: 'POST',
    body: formData
  });
  const result = await uploadResponse.json();

  assert.equal(uploadResponse.status, 201);
  assert.match(result.imagen, /^\/uploads\/[a-f0-9-]+\.png$/);

  uploadedFilePath = join(uploadsDirectory, basename(result.imagen));
  const imageResponse = await fetch(`${baseUrl}${result.imagen}`);

  assert.equal(imageResponse.status, 200);
  assert.equal(imageResponse.headers.get('content-type'), 'image/png');
});

test('rejects unsupported image types', async () => {
  const formData = new FormData();
  formData.append('file', new Blob(['svg'], { type: 'image/svg+xml' }), 'image.svg');

  const response = await fetch(`${baseUrl}/api/uploads`, {
    method: 'POST',
    body: formData
  });

  assert.equal(response.status, 400);
});

test('rejects image data with a mismatched file signature', async () => {
  const formData = new FormData();
  formData.append('file', new Blob(['not an image'], { type: 'image/png' }), 'fake.png');

  const response = await fetch(`${baseUrl}/api/uploads`, {
    method: 'POST',
    body: formData
  });

  assert.equal(response.status, 400);
});
