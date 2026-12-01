import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/database.js';
import {
  authMiddleware,
  requireRoles,
} from '../../middlewares/auth.middleware.js';
import { validateBody } from '../../middlewares/validation.middleware.js';
import { ApiError } from '../../shared/exceptions/ApiError.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

const router = Router();

const inquirySchema = z.object({
  contactName: z.string().min(2).max(150),
  contactEmail: z.string().email(),
  productId: z.string().uuid().optional(),
  quantity: z.number().int().min(1).max(100000).default(1),
  notes: z.string().min(1).max(2000),
});

// Consulta pública de interés sobre un producto.
router.post(
  '/',
  validateBody(inquirySchema),
  asyncHandler(async (req, res) => {
    const { contactName, contactEmail, productId, quantity, notes } = req.body as z.infer<
      typeof inquirySchema
    >;

    if (productId) {
      const product = await prisma.orm.public.Product.first({ id: productId });
      if (!product) {
        throw ApiError.badRequest('El producto consultado no existe');
      }
    }

    const inquiry = await prisma.orm.public.Inquiry.create({
      id: randomUUID(),
      contactName,
      contactEmail,
      productId: productId ?? null,
      quantity,
      notes,
    });

    res.status(201).json({ success: true, data: inquiry });
  }),
);

router.get(
  '/',
  authMiddleware,
  requireRoles('ADMIN'),
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const base = status ? prisma.orm.public.Inquiry.where({ status }) : prisma.orm.public.Inquiry;
    const inquiries = await base
      .orderBy((inquiry) => inquiry.createdAt.desc())
      .limit(100)
      .all();

    res.json({ success: true, data: inquiries });
  }),
);

export default router;
