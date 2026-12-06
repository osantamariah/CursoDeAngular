export interface Producto {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  imagen: string;
}

export type ProductoInput = Omit<Producto, 'id'>;

export interface PaginatedProducts {
  data: Producto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ImageUploadResponse {
  imagen: string;
}
