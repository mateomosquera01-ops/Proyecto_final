import { Router } from 'express';
import { prisma } from '../../config/database.js';
import { ApiError } from '../../shared/exceptions/ApiError.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const catalogs = await prisma.orm.public.Catalog
      .where({ isActive: true })
      .select('id', 'title', 'slug', 'description', 'season', 'pdfUrl')
      .orderBy((catalog) => catalog.createdAt.desc())
      .all();

    res.json({ success: true, data: catalogs });
  }),
);

router.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const catalog = await prisma.orm.public.Catalog
      .where({ slug: req.params.slug as string })
      .include('catalogProducts', (items) =>
        items
          .orderBy((item) => item.sortOrder.asc())
          .include('product', (product) =>
            product.select('id', 'name', 'description', 'sku', 'price', 'stock', 'status'),
          ),
      )
      .first();

    if (!catalog) {
      throw ApiError.notFound('Catálogo no encontrado');
    }

    res.json({ success: true, data: catalog });
  }),
);

export default router;
