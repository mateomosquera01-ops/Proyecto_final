import { Router } from 'express';
import { or } from '@prisma/orm-postgres/orm-client';
import { prisma } from '../../config/database.js';
import { ApiError } from '../../shared/exceptions/ApiError.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

const router = Router();

// Catálogo público de productos, con filtros opcionales por categoría y texto.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const category = categorySlug
      ? await prisma.orm.public.Category.where({ slug: categorySlug }).first()
      : undefined;
    if (categorySlug && !category) {
      throw ApiError.notFound('Categoría no encontrada');
    }

    const pattern = `%${search}%`;
    const byCategory = category
      ? prisma.orm.public.Product.where({ categoryId: category.id })
      : prisma.orm.public.Product;
    const filtered = search
      ? byCategory.where((product) =>
          or(product.name.ilike(pattern), product.description.ilike(pattern)),
        )
      : byCategory;

    const products = await filtered
      .select('id', 'name', 'description', 'sku', 'price', 'stock', 'status')
      .include('images', (images) =>
        images
          .select('url', 'altText', 'isPrimary', 'sortOrder')
          .orderBy((image) => image.sortOrder.asc()),
      )
      .orderBy((product) => product.createdAt.desc())
      .limit(60)
      .all();

    res.json({ success: true, data: products });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const product = await prisma.orm.public.Product
      .include('images', (images) =>
        images
          .select('url', 'altText', 'isPrimary', 'sortOrder')
          .orderBy((image) => image.sortOrder.asc()),
      )
      .include('productAttributes', (productAttributes) =>
        productAttributes.include('attribute', (attribute) => attribute.select('name', 'unit')),
      )
      .first({ id: req.params.id as string });

    if (!product) {
      throw ApiError.notFound('Producto no encontrado');
    }

    res.json({ success: true, data: product });
  }),
);

export default router;
