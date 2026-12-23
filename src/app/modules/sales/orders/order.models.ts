export interface OrderSummary {
  id: number;
  number: string;
  createdAt: string;
  totalQuantity: number;
  total: number;
}

export interface OrderItem {
  productId: number;
  code: string;
  name: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order extends OrderSummary {
  items: OrderItem[];
  subtotal: number;
  discountRate: number;
  discount: number;
}
