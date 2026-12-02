import { Router } from 'express';
import { prisma } from '../../config/database.js';
import { ApiError } from '../../shared/exceptions/ApiError.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.orm.public.Category
      .include('children', (children) => children.select('id', 'name', 'slug'))
      .orderBy((category) => category.name.asc())
      .all();

    res.json({ success: true, data: categories });
  }),
);

router.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const category = await prisma.orm.public.Category
      .where({ slug: req.params.slug as string })
      .include('products', (products) =>
        products
          .select('id', 'name', 'sku', 'price', 'stock', 'status')
          .orderBy((product) => product.name.asc()),
      )
      .first();

    if (!category) {
      throw ApiError.notFound('Categoría no encontrada');
    }

    res.json({ success: true, data: category });
  }),
);

export default router;
