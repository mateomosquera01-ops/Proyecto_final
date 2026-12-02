import { randomUUID } from 'crypto';
import { Router, Response } from 'express';
import { z } from 'zod';
import { n8nService } from '../../integrations/n8n/n8n.service';
import { supabaseSyncService } from '../../integrations/supabase/supabaseSync.service';
import { authMiddleware, requireRoles } from '../../middlewares/auth.middleware';
import { leadRateLimiter } from '../../middlewares/rateLimit.middleware';
import { validateBody } from '../../middlewares/validation.middleware';
import { ApiError } from '../../shared/exceptions/ApiError';
import { inMemoryStore, upsertCatalogUserInMemory } from '../../shared/store/inMemoryStore';
import { asyncHandler } from '../../shared/utils/asyncHandler';

const router = Router();

const createLeadSchema = z.object({
  fullName: z.string().min(3, 'Ingresa tu nombre completo').max(150),
  email: z.string().email('Correo electrónico inválido').max(255),
  phone: z
    .string()
    .trim()
    .min(7, 'Ingresa un número de teléfono válido (mínimo 7 dígitos)')
    .max(25, 'El número de teléfono es demasiado largo')
    .regex(/^[+\d\s()-]{7,25}$/, 'Ingresa un número de teléfono válido'),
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
    const email = String(req.body.email).trim().toLowerCase();
    const fullName = String(req.body.fullName).trim();
    const phone = String(req.body.phone).trim();
    const interestRole = String(req.body.interestRole);
    const message = String(req.body.message).trim();
    const catalog = inMemoryStore.catalogs.find((c) => c.isActive) ?? null;

    await upsertCatalogUserInMemory({
      email,
      fullName,
      phone,
      roleName: interestRole,
    });

    await supabaseSyncService.syncCatalogRequestUserAndLead({
      leadId,
      fullName,
      email,
      phone,
      interestRole,
      message,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });

    const dispatchResult = await n8nService.sendLeadCatalogWebhook({
      leadId,
      fullName,
      email,
      interestRole: req.body.interestRole,
      message: `${message} | Tel: ${phone}`,
      catalogTitle: catalog?.title ?? 'Catálogo Textech Colección 2026',
      catalogPdfUrl: catalog?.pdfUrl ?? null,
      requestedAt: timestamp,
    });

    const lead = {
      id: leadId,
      fullName,
      email,
      phone,
      interestRole,
      message,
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
    const remoteLeads = await supabaseSyncService.listLeads();
    if (remoteLeads) {
      res.json({
        success: true,
        data: remoteLeads,
      });
      return;
    }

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
    const leadId = String(req.params.id);
    await supabaseSyncService.updateLeadStatus(leadId, req.body.status);

    const index = inMemoryStore.leads.findIndex((l) => l.id === leadId);
    if (index === -1) {
      const remoteLeads = await supabaseSyncService.listLeads();
      const remoteUpdated = remoteLeads?.find((l) => l.id === leadId);
      if (!remoteUpdated) {
        throw ApiError.notFound('Lead no encontrado');
      }
      res.json({ success: true, data: remoteUpdated });
      return;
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
    const leadId = String(req.params.id);
    const deletedRemote = await supabaseSyncService.deleteLead(leadId);
    const index = inMemoryStore.leads.findIndex((l) => l.id === leadId);
    if (index === -1 && !deletedRemote) {
      throw ApiError.notFound('Lead no encontrado');
    }

    if (index !== -1) {
      inMemoryStore.leads.splice(index, 1);
    }
    res.json({
      success: true,
      data: null,
    });
  }),
);

export default router;
