import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, map, of, switchMap } from 'rxjs';
import { ProductoInput } from '../../models/producto';
import { ProductoService } from '../../services/producto.service';

@Component({
  standalone: true,
  selector: 'app-product-form-page',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './product-form-page.html'
})
export class ProductFormPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productoService = inject(ProductoService);

  readonly form = new FormGroup({
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120)]
    }),
    descripcion: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(2000)]
    }),
    precio: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0)]
    }),
    imagen: new FormControl('', { nonNullable: true })
  });

  productId: number | null = null;
  selectedFile: File | null = null;
  imagePreviewUrl = '';
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');

  get isEditing(): boolean {
    return this.productId !== null;
  }

  get title(): string {
    return this.isEditing ? 'Editar producto' : 'Crear producto';
  }

  get previewImage(): string {
    return this.imagePreviewUrl || this.form.controls.imagen.value;
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');

    if (!idParam) {
      return;
    }

    const id = Number(idParam);
    if (!Number.isInteger(id) || id < 1) {
      this.errorMessage.set('El identificador del producto no es válido.');
      return;
    }

    this.productId = id;
    this.isLoading.set(true);
    this.productoService.getProducto(id).subscribe({
      next: (producto) => {
        this.form.patchValue(producto);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('No se pudo cargar el producto.');
        this.isLoading.set(false);
      }
    });
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      this.errorMessage.set('Selecciona una imagen JPEG, PNG, WebP o GIF de hasta 5 MB.');
      this.selectedFile = null;
      this.revokePreviewUrl();
      input.value = '';
      return;
    }

    this.errorMessage.set('');
    this.selectedFile = file;
    this.revokePreviewUrl();
    this.imagePreviewUrl = URL.createObjectURL(file);
  }

  save(): void {
    if (this.form.invalid || this.isSaving() || this.isLoading()) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    const imageRequest = this.selectedFile
      ? this.productoService.uploadImage(this.selectedFile).pipe(map((result) => result.imagen))
      : of(this.form.controls.imagen.value);

    imageRequest.pipe(
      switchMap((imagen) => {
        const value = this.form.getRawValue();
        const producto: ProductoInput = {
          nombre: value.nombre.trim(),
          descripcion: value.descripcion.trim(),
          precio: Number(value.precio),
          imagen
        };

        return this.productId
          ? this.productoService.editProducto(this.productId, producto)
          : this.productoService.addProducto(producto);
      }),
      finalize(() => {
        this.isSaving.set(false);
      })
    ).subscribe({
      next: (producto) => {
        void this.router.navigate(this.productId
          ? ['/producto', producto.id]
          : ['/productos']);
      },
      error: () => {
        this.errorMessage.set('No se pudo guardar el producto. Revisa los datos e inténtalo de nuevo.');
      }
    });
  }

  ngOnDestroy(): void {
    this.revokePreviewUrl();
  }

  private revokePreviewUrl(): void {
    if (this.imagePreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(this.imagePreviewUrl);
      this.imagePreviewUrl = '';
    }
  }
}
