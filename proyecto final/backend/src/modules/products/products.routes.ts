import { randomUUID } from 'crypto';
import { Router, Response } from 'express';
import { z } from 'zod';
import { authMiddleware, requireRoles } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validation.middleware';
import { ApiError } from '../../shared/exceptions/ApiError';
import { inMemoryStore } from '../../shared/store/inMemoryStore';
import { asyncHandler } from '../../shared/utils/asyncHandler';

const router = Router();

const productSchema = z.object({
  sku: z.string().min(1, 'El SKU es obligatorio').max(80),
  name: z.string().min(1, 'El nombre es obligatorio').max(180),
  description: z.string().min(1, 'La descripción es obligatoria').max(2000),
  price: z.coerce.number().positive('El precio debe ser mayor a 0'),
  stock: z.coerce.number().int().min(0).default(0),
  shippingDays: z.coerce.number().int().min(1).max(60).default(3),
  status: z.enum(['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK']).default('ACTIVE'),
  categoryId: z.string().min(1, 'La categoría es obligatoria'),
  imageUrl: z
    .string()
    .refine(
      (val) => !val || val.startsWith('https://') || val.startsWith('/images/'),
      'La imagen debe ser una URL HTTPS válida o ruta /images/...',
    )
    .optional()
    .or(z.literal('')),
});

const updateProductSchema = productSchema.partial();

router.get(
  '/',
  asyncHandler(async (req, res: Response) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    const filtered = inMemoryStore.products.filter((p) => {
      if (categoryId && p.categoryId !== categoryId) return false;
      if (status && p.status !== status) return false;
      if (search) {
        const haystack = `${p.name} ${p.sku} ${p.description} ${p.categoryName}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });

    res.json({
      success: true,
      data: filtered,
    });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res: Response) => {
    const product = inMemoryStore.products.find((p) => p.id === req.params.id);
    if (!product) {
      throw ApiError.notFound('Producto no encontrado');
    }
    res.json({
      success: true,
      data: product,
    });
  }),
);

router.post(
  '/',
  authMiddleware,
  requireRoles('ADMIN'),
  validateBody(productSchema),
  asyncHandler(async (req, res: Response) => {
    const category = inMemoryStore.categories.find((c) => c.id === req.body.categoryId);
    if (!category) {
      throw ApiError.badRequest('La categoría seleccionada no existe');
    }

    if (inMemoryStore.products.some((p) => p.sku.toLowerCase() === String(req.body.sku).toLowerCase())) {
      throw ApiError.conflict('Ya existe un producto con ese SKU');
    }

    const timestamp = new Date().toISOString();
    const product = {
      id: randomUUID(),
      sku: req.body.sku,
      name: req.body.name,
      description: req.body.description,
      price: Number(req.body.price),
      stock: Number(req.body.stock ?? 0),
      shippingDays: Number(req.body.shippingDays ?? 3),
      status: req.body.status ?? 'ACTIVE',
      categoryId: category.id,
      categoryName: category.name,
      primaryImageUrl: req.body.imageUrl || null,
      attributes: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    inMemoryStore.products.unshift(product);
    if (inMemoryStore.catalogs[0]) {
      inMemoryStore.catalogs[0].productCount = inMemoryStore.products.length;
    }

    res.status(201).json({
      success: true,
      data: product,
    });
  }),
);

router.put(
  '/:id',
  authMiddleware,
  requireRoles('ADMIN'),
  validateBody(updateProductSchema),
  asyncHandler(async (req, res: Response) => {
    const index = inMemoryStore.products.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      throw ApiError.notFound('Producto no encontrado');
    }

    const current = inMemoryStore.products[index];
    let categoryName = current.categoryName;
    if (req.body.categoryId && req.body.categoryId !== current.categoryId) {
      const category = inMemoryStore.categories.find((c) => c.id === req.body.categoryId);
      if (!category) {
        throw ApiError.badRequest('La categoría seleccionada no existe');
      }
      categoryName = category.name;
    }

    if (
      req.body.sku &&
      inMemoryStore.products.some(
        (p) => p.id !== current.id && p.sku.toLowerCase() === String(req.body.sku).toLowerCase(),
      )
    ) {
      throw ApiError.conflict('Ya existe otro producto con ese SKU');
    }

    const updated = {
      ...current,
      ...(req.body.sku !== undefined ? { sku: req.body.sku } : {}),
      ...(req.body.name !== undefined ? { name: req.body.name } : {}),
      ...(req.body.description !== undefined ? { description: req.body.description } : {}),
      ...(req.body.price !== undefined ? { price: Number(req.body.price) } : {}),
      ...(req.body.stock !== undefined ? { stock: Number(req.body.stock) } : {}),
      ...(req.body.shippingDays !== undefined ? { shippingDays: Number(req.body.shippingDays) } : {}),
      ...(req.body.status !== undefined ? { status: req.body.status } : {}),
      ...(req.body.categoryId !== undefined ? { categoryId: req.body.categoryId, categoryName } : {}),
      ...(req.body.imageUrl !== undefined ? { primaryImageUrl: req.body.imageUrl || null } : {}),
      updatedAt: new Date().toISOString(),
    };

    inMemoryStore.products[index] = updated;
    res.json({
      success: true,
      data: updated,
    });
  }),
);

router.delete(
  '/:id',
  authMiddleware,
  requireRoles('ADMIN'),
  asyncHandler(async (req, res: Response) => {
    const index = inMemoryStore.products.findIndex((p) => p.id === req.params.id);
    if (index === -1) {
      throw ApiError.notFound('Producto no encontrado');
    }

    inMemoryStore.products.splice(index, 1);
    if (inMemoryStore.catalogs[0]) {
      inMemoryStore.catalogs[0].productCount = inMemoryStore.products.length;
    }

    res.json({
      success: true,
      data: null,
    });
  }),
);

export default router;
