import { randomUUID } from 'crypto';
import { Router, Response } from 'express';
import { z } from 'zod';
import { authMiddleware, requireRoles } from '../../middlewares/auth.middleware';
import { validateBody } from '../../middlewares/validation.middleware';
import { ApiError } from '../../shared/exceptions/ApiError';
import { inMemoryStore } from '../../shared/store/inMemoryStore';
import { asyncHandler } from '../../shared/utils/asyncHandler';

const router = Router();

const createInquirySchema = z.object({
  productId: z.string().uuid().nullable().optional(),
  contactName: z.string().min(2).max(150),
  contactEmail: z.string().email().max(255),
  quantity: z.coerce.number().int().min(1).default(1),
  notes: z.string().min(5).max(2000),
});

const updateInquiryStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS', 'QUOTED', 'CLOSED']),
});

router.post(
  '/',
  validateBody(createInquirySchema),
  asyncHandler(async (req, res: Response) => {
    const timestamp = new Date().toISOString();
    const inquiry = {
      id: randomUUID(),
      productId: req.body.productId ?? null,
      contactName: req.body.contactName,
      contactEmail: String(req.body.contactEmail).toLowerCase(),
      quantity: Number(req.body.quantity ?? 1),
      notes: req.body.notes,
      status: 'OPEN',
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    inMemoryStore.inquiries.unshift(inquiry);

    res.status(201).json({
      success: true,
      data: inquiry,
    });
  }),
);

router.get(
  '/',
  authMiddleware,
  requireRoles('ADMIN'),
  asyncHandler(async (_req, res: Response) => {
    res.json({
      success: true,
      data: inMemoryStore.inquiries,
    });
  }),
);

router.patch(
  '/:id/status',
  authMiddleware,
  requireRoles('ADMIN'),
  validateBody(updateInquiryStatusSchema),
  asyncHandler(async (req, res: Response) => {
    const index = inMemoryStore.inquiries.findIndex((i) => i.id === req.params.id);
    if (index === -1) {
      throw ApiError.notFound('Consulta no encontrada');
    }

    const updated = {
      ...inMemoryStore.inquiries[index],
      status: req.body.status,
      updatedAt: new Date().toISOString(),
    };
    inMemoryStore.inquiries[index] = updated;

    res.json({
      success: true,
      data: updated,
    });
  }),
);

export default router;
