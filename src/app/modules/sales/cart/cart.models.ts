export interface CartItem {
  productId: number;
  code: string;
  name: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  availableStock: number;
  hasEnoughStock: boolean;
}

export interface Cart {
  items: CartItem[];
  totalQuantity: number;
  subtotal: number;
  discountRate: number;
  discount: number;
  total: number;
}
