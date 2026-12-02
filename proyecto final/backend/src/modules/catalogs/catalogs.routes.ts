import { randomUUID } from 'crypto';
import { Router, Response } from 'express';
import { z } from 'zod';
import { authMiddleware, requireRoles } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validation.middleware';
import { ApiError } from '../../shared/exceptions/ApiError';
import { inMemoryStore } from '../../shared/store/inMemoryStore';
import { asyncHandler } from '../../shared/utils/asyncHandler';

const router = Router();

const createCatalogSchema = z.object({
  title: z.string().min(2).max(180),
  slug: z.string().min(2).max(180).optional(),
  description: z.string().max(2000).nullable().optional(),
  season: z.string().max(60).nullable().optional(),
  pdfUrl: z.string().url().nullable().optional(),
  isActive: z.boolean().optional(),
});

router.get(
  '/',
  asyncHandler(async (_req, res: Response) => {
    res.json({
      success: true,
      data: inMemoryStore.catalogs.filter((c) => c.isActive),
    });
  }),
);

router.post(
  '/',
  authMiddleware,
  requireRoles('ADMIN'),
  validateBody(createCatalogSchema),
  asyncHandler(async (req, res: Response) => {
    const title = String(req.body.title).trim();
    const slug = (
      req.body.slug ||
      title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
    ).trim();

    if (inMemoryStore.catalogs.some((c) => c.slug === slug)) {
      throw ApiError.conflict('Ya existe un catálogo con ese slug');
    }

    const catalog = {
      id: randomUUID(),
      title,
      slug,
      description: req.body.description ?? null,
      season: req.body.season ?? null,
      pdfUrl: req.body.pdfUrl ?? null,
      isActive: req.body.isActive ?? true,
      productCount: inMemoryStore.products.length,
    };
    inMemoryStore.catalogs.push(catalog);

    res.status(201).json({
      success: true,
      data: catalog,
    });
  }),
);

export default router;
