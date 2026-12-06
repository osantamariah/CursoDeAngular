import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Producto } from '../../models/producto';
import { ProductoService } from '../../services/producto.service';

@Component({
  standalone: true,
  selector: 'app-product-list-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './product-list-page.html'
})
export class ProductListPage implements OnInit {
  private readonly productoService = inject(ProductoService);

  readonly pageSize = 8;
  readonly productos = signal<Producto[]>([]);
  readonly pagina = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');
  readonly confirmingId = signal<number | null>(null);
  readonly deletingId = signal<number | null>(null);

  ngOnInit(): void {
    this.loadProductos(1);
  }

  loadProductos(page: number): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.productoService.getProductos(page, this.pageSize).subscribe({
      next: (result) => {
        this.productos.set(result.data);
        this.pagina.set(result.page);
        this.total.set(result.total);
        this.totalPages.set(result.totalPages);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('No se pudo cargar el catálogo. Comprueba que el API esté iniciado.');
        this.isLoading.set(false);
      }
    });
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages() && page !== this.pagina()) {
      this.loadProductos(page);
    }
  }

  deleteProducto(producto: Producto): void {
    this.deletingId.set(producto.id);
    this.errorMessage.set('');

    this.productoService.deleteProducto(producto.id).subscribe({
      next: () => {
        this.confirmingId.set(null);
        this.deletingId.set(null);
        const page = this.productos().length === 1 && this.pagina() > 1
          ? this.pagina() - 1
          : this.pagina();
        this.loadProductos(page);
      },
      error: () => {
        this.errorMessage.set('No se pudo eliminar el producto.');
        this.deletingId.set(null);
      }
    });
  }
}
