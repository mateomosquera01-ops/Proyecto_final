import { randomUUID } from 'crypto';
import { Router, Response } from 'express';
import { z } from 'zod';
import {
  AuthenticatedRequest,
  authMiddleware,
  requireRoles,
} from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validation.middleware';
import { ApiError } from '../../shared/exceptions/ApiError';
import { inMemoryStore, StoredOrder } from '../../shared/store/inMemoryStore';
import { asyncHandler } from '../../shared/utils/asyncHandler';

const router = Router();

const createOrderSchema = z
  .object({
    productId: z.string().min(1, 'El producto es obligatorio'),
    quantity: z.coerce
      .number()
      .int('La cantidad debe ser un número entero')
      .min(1, 'La cantidad mínima es 1 unidad'),
    desiredDeliveryDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha deseada debe tener formato YYYY-MM-DD'),
  })
  .strict();

const updateOrderSchema = z
  .object({
    quantity: z.coerce
      .number()
      .int('La cantidad debe ser un número entero')
      .min(1, 'La cantidad mínima es 1 unidad')
      .optional(),
    desiredDeliveryDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha deseada debe tener formato YYYY-MM-DD')
      .optional(),
  })
  .strict();

function getMinDeliveryDate(shippingDays: number): string {
  const minDate = new Date();
  minDate.setUTCHours(0, 0, 0, 0);
  minDate.setUTCDate(minDate.getUTCDate() + Math.max(1, shippingDays));
  return minDate.toISOString().slice(0, 10);
}

function generateOrderNumber(): string {
  const num = Math.floor(10000 + Math.random() * 89999);
  return `TXT-${new Date().getUTCFullYear()}-${num}`;
}

router.get(
  '/my',
  authMiddleware,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?.sub;
    const myOrders = inMemoryStore.orders.filter((o) => o.userId === userId);
    res.json({
      success: true,
      data: myOrders,
    });
  }),
);

router.get(
  '/',
  authMiddleware,
  requireRoles('ADMIN'),
  asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
    res.json({
      success: true,
      data: inMemoryStore.orders,
    });
  }),
);

router.post(
  '/',
  authMiddleware,
  validateBody(createOrderSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Usuario no autenticado');
    }

    const product = inMemoryStore.products.find((p) => p.id === req.body.productId);
    if (!product || product.status !== 'ACTIVE') {
      throw ApiError.notFound('Producto no disponible en el catálogo');
    }

    const quantity = Number(req.body.quantity);
    if (quantity > product.stock) {
      throw ApiError.badRequest(
        `La cantidad solicitada (${quantity}) supera el stock disponible (${product.stock}).`,
      );
    }

    // Server-controlled shipping lead time (cannot be modified by client)
    const shippingDays = product.shippingDays;
    const minDeliveryDate = getMinDeliveryDate(shippingDays);
    const desiredDeliveryDate = String(req.body.desiredDeliveryDate);

    if (desiredDeliveryDate < minDeliveryDate) {
      throw ApiError.badRequest(
        `La fecha deseada debe ser igual o posterior al ${minDeliveryDate} debido al tiempo fijo de envío (${shippingDays} días).`,
      );
    }

    const userRecord = inMemoryStore.users.find((u) => u.id === req.user?.sub);
    const now = new Date().toISOString();

    const order: StoredOrder = {
      id: randomUUID(),
      orderNumber: generateOrderNumber(),
      userId: req.user.sub,
      userEmail: req.user.email,
      userName: userRecord?.fullName || req.user.email,
      productId: product.id,
      productName: product.name,
      productDescription: product.description,
      categoryName: product.categoryName,
      quantity,
      unitPrice: product.price,
      totalPrice: Number((product.price * quantity).toFixed(2)),
      shippingDays,
      desiredDeliveryDate,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
    };

    inMemoryStore.orders.unshift(order);

    res.status(201).json({
      success: true,
      data: order,
    });
  }),
);

router.patch(
  '/:id',
  authMiddleware,
  validateBody(updateOrderSchema),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Usuario no autenticado');
    }

    const orderId = String(req.params.id);
    const index = inMemoryStore.orders.findIndex((o) => o.id === orderId);
    if (index === -1) {
      throw ApiError.notFound('Pedido no encontrado');
    }

    const current = inMemoryStore.orders[index];
    if (current.userId !== req.user.sub && !req.user.roles.includes('ADMIN')) {
      throw ApiError.forbidden('No tienes permisos para modificar este pedido');
    }

    if (current.status === 'DISPATCHED' || current.status === 'CANCELLED') {
      throw ApiError.badRequest('No es posible modificar un pedido despachado o cancelado');
    }

    const product = inMemoryStore.products.find((p) => p.id === current.productId);
    const nextQuantity =
      req.body.quantity !== undefined ? Number(req.body.quantity) : current.quantity;

    if (product && nextQuantity > product.stock) {
      throw ApiError.badRequest(
        `La cantidad solicitada (${nextQuantity}) supera el stock disponible (${product.stock}).`,
      );
    }

    const minDeliveryDate = getMinDeliveryDate(current.shippingDays);
    const nextDate =
      req.body.desiredDeliveryDate !== undefined
        ? String(req.body.desiredDeliveryDate)
        : current.desiredDeliveryDate;

    if (nextDate < minDeliveryDate) {
      throw ApiError.badRequest(
        `La fecha deseada debe ser igual o posterior al ${minDeliveryDate} debido al tiempo fijo de envío (${current.shippingDays} días).`,
      );
    }

    const updated: StoredOrder = {
      ...current,
      quantity: nextQuantity,
      totalPrice: Number((current.unitPrice * nextQuantity).toFixed(2)),
      desiredDeliveryDate: nextDate,
      // shippingDays remains strictly locked
      shippingDays: current.shippingDays,
      updatedAt: new Date().toISOString(),
    };

    inMemoryStore.orders[index] = updated;

    res.json({
      success: true,
      data: updated,
    });
  }),
);

router.delete(
  '/:id',
  authMiddleware,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw ApiError.unauthorized('Usuario no autenticado');
    }

    const orderId = String(req.params.id);
    const index = inMemoryStore.orders.findIndex((o) => o.id === orderId);
    if (index === -1) {
      throw ApiError.notFound('Pedido no encontrado');
    }

    const current = inMemoryStore.orders[index];
    if (current.userId !== req.user.sub && !req.user.roles.includes('ADMIN')) {
      throw ApiError.forbidden('No tienes permisos para cancelar este pedido');
    }

    inMemoryStore.orders[index] = {
      ...current,
      status: 'CANCELLED',
      updatedAt: new Date().toISOString(),
    };

    res.json({
      success: true,
      data: inMemoryStore.orders[index],
    });
  }),
);

export default router;
