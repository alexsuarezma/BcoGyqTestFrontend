import { Category } from '../categories/category.models';

export interface Product {
  id: number;
  code: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  category: Category;
}

export interface ProductInput {
  code: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  categoryId: number;
}

export interface ProductQuery {
  search?: string | null;
  categoryId?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  inStock?: boolean;
  page?: number;
  pageSize?: number;
}
