import { Routes } from '@angular/router';
import { HomePage } from './pages/home-page/home-page';
import { ProductDetailPage } from './pages/product-detail-page/product-detail-page';
import { ProductFormPage } from './pages/product-form-page/product-form-page';
import { ProductListPage } from './pages/product-list-page/product-list-page';
import { NotFoundPage } from './pages/not-found-page/not-found-page';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  { path: 'home', component: HomePage },
  { path: 'productos', component: ProductListPage },
  { path: 'crear-producto', component: ProductFormPage },
  { path: 'producto/:id', component: ProductDetailPage },
  { path: 'editar-producto/:id', component: ProductFormPage },
  { path: '**', component: NotFoundPage }
];
