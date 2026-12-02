export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PRODUCTION'
  | 'DISPATCHED'
  | 'CANCELLED';

export interface OrderDTO {
  id: string;
  orderNumber: string;
  userId: string;
  userEmail: string;
  userName: string;
  productId: string;
  productName: string;
  productDescription: string;
  categoryName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  shippingDays: number;
  desiredDeliveryDate: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderPayload {
  productId: string;
  quantity: number;
  desiredDeliveryDate: string;
}

export interface UpdateOrderPayload {
  quantity?: number;
  desiredDeliveryDate?: string;
}
