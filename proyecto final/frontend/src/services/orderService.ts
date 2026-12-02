import { CreateOrderPayload, OrderDTO, UpdateOrderPayload } from '../types/order';
import { apiRequest } from './api';

export const orderService = {
  getMyOrders() {
    return apiRequest<OrderDTO[]>('/orders/my');
  },
  create(payload: CreateOrderPayload) {
    return apiRequest<OrderDTO>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: UpdateOrderPayload) {
    return apiRequest<OrderDTO>(`/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  cancel(id: string) {
    return apiRequest<OrderDTO>(`/orders/${id}`, {
      method: 'DELETE',
    });
  },
};
