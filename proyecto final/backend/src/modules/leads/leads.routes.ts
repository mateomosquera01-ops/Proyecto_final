import { randomUUID } from 'crypto';
import { Router, Response } from 'express';
import { z } from 'zod';
import { n8nService } from '../../integrations/n8n/n8n.service';
import { authMiddleware, requireRoles } from '../../middlewares/auth.middleware';
import { leadRateLimiter } from '../../middlewares/rateLimit.middleware';
import { validateBody } from '../../middlewares/validation.middleware';
import { ApiError } from '../../shared/exceptions/ApiError';
import { inMemoryStore } from '../../shared/store/inMemoryStore';
import { asyncHandler } from '../../shared/utils/asyncHandler';

const router = Router();

const createLeadSchema = z.object({
  fullName: z.string().min(3, 'Ingresa tu nombre completo').max(150),
  email: z.string().email('Correo electrónico inválido').max(255),
  interestRole: z.enum(['DISTRIBUTOR', 'DESIGNER', 'BUYER']),
  message: z.string().min(10, 'El mensaje debe tener al menos 10 caracteres').max(500),
  consentGiven: z.literal(true, {
    errorMap: () => ({ message: 'Debes aceptar la política de privacidad' }),
  }),
});

const updateStatusSchema = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'CLOSED']),
});

router.post(
  '/',
  leadRateLimiter,
  validateBody(createLeadSchema),
  asyncHandler(async (req, res: Response) => {
    const timestamp = new Date().toISOString();
    const leadId = randomUUID();
    const catalog = inMemoryStore.catalogs.find((c) => c.isActive) ?? null;

    const dispatchResult = await n8nService.sendLeadCatalogWebhook({
      leadId,
      fullName: req.body.fullName,
      email: req.body.email,
      interestRole: req.body.interestRole,
      message: req.body.message,
      catalogTitle: catalog?.title ?? 'Catálogo Textech Colección 2026',
      catalogPdfUrl: catalog?.pdfUrl ?? null,
      requestedAt: timestamp,
    });

    const lead = {
      id: leadId,
      fullName: req.body.fullName,
      email: String(req.body.email).toLowerCase(),
      interestRole: req.body.interestRole,
      message: req.body.message,
      status: 'NEW',
      source: 'LANDING_FORM',
      catalogDispatched: dispatchResult.dispatched,
      consentGiven: true,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    inMemoryStore.leads.unshift(lead);

    res.status(201).json({
      success: true,
      data: lead,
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
      data: inMemoryStore.leads,
    });
  }),
);

router.patch(
  '/:id/status',
  authMiddleware,
  requireRoles('ADMIN'),
  validateBody(updateStatusSchema),
  asyncHandler(async (req, res: Response) => {
    const index = inMemoryStore.leads.findIndex((l) => l.id === req.params.id);
    if (index === -1) {
      throw ApiError.notFound('Lead no encontrado');
    }

    const updated = {
      ...inMemoryStore.leads[index],
      status: req.body.status,
      updatedAt: new Date().toISOString(),
    };
    inMemoryStore.leads[index] = updated;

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
    const index = inMemoryStore.leads.findIndex((l) => l.id === req.params.id);
    if (index === -1) {
      throw ApiError.notFound('Lead no encontrado');
    }

    inMemoryStore.leads.splice(index, 1);
    res.json({
      success: true,
      data: null,
    });
  }),
);

export default router;
