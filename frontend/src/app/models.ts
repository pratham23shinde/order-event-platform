export interface Product {
  code: string;
  name: string;
  price: number;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';

export interface Order {
  id: number;
  productCode: string;
  quantity: number;
  status: OrderStatus;
  reason: string | null;
  createdAt: string;
}

export interface CreateOrderRequest {
  productCode: string;
  quantity: number;
}

export interface StockItem {
  productCode: string;
  available: number;
}
