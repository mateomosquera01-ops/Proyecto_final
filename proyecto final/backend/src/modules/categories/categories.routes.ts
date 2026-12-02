import { randomUUID } from 'crypto';
import { Router, Response } from 'express';
import { z } from 'zod';
import { authMiddleware, requireRoles } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validation.middleware';
import { ApiError } from '../../shared/exceptions/ApiError';
import { inMemoryStore } from '../../shared/store/inMemoryStore';
import { asyncHandler } from '../../shared/utils/asyncHandler';

const router = Router();

const createCategorySchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(140).optional(),
  description: z.string().max(1000).nullable().optional(),
  parentId: z.string().uuid().nullable().optional(),
});

router.get(
  '/',
  asyncHandler(async (_req, res: Response) => {
    res.json({
      success: true,
      data: inMemoryStore.categories,
    });
  }),
);

router.post(
  '/',
  authMiddleware,
  requireRoles('ADMIN'),
  validateBody(createCategorySchema),
  asyncHandler(async (req, res: Response) => {
    const name = String(req.body.name).trim();
    const slug = (
      req.body.slug ||
      name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
    ).trim();

    if (inMemoryStore.categories.some((c) => c.slug === slug || c.name.toLowerCase() === name.toLowerCase())) {
      throw ApiError.conflict('Ya existe una categoría con ese nombre o slug');
    }

    const category = {
      id: randomUUID(),
      name,
      slug,
      description: req.body.description ?? null,
      parentId: req.body.parentId ?? null,
    };
    inMemoryStore.categories.push(category);

    res.status(201).json({
      success: true,
      data: category,
    });
  }),
);

export default router;
