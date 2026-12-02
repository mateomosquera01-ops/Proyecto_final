import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/database.js';
import { n8nService } from '../../integrations/n8n/n8n.service.js';
import {
  authMiddleware,
  requireRoles,
  type AuthenticatedRequest,
} from '../../middlewares/auth.middleware.js';
import { leadRateLimiter } from '../../middlewares/rateLimit.middleware.js';
import { validateBody } from '../../middlewares/validation.middleware.js';
import { ApiError } from '../../shared/exceptions/ApiError.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

const router = Router();

const leadSchema = z.object({
  fullName: z.string().min(2).max(150),
  email: z.string().email(),
  roleId: z.string().uuid().optional(),
  message: z.string().min(1).max(2000),
  consentGiven: z.boolean(),
});

const leadStatusSchema = z.object({
  status: z.string().min(2).max(40),
});

// Captación pública de leads: registra el lead, guarda el consentimiento y
// dispara el webhook de n8n para enviar el catálogo por correo.
router.post(
  '/',
  leadRateLimiter,
  validateBody(leadSchema),
  asyncHandler(async (req, res) => {
    const { fullName, email, roleId, message, consentGiven } = req.body as z.infer<
      typeof leadSchema
    >;

    if (!consentGiven) {
      throw ApiError.badRequest('Se requiere el consentimiento para procesar la solicitud');
    }

    if (roleId) {
      const role = await prisma.orm.public.Role.first({ id: roleId });
      if (!role) {
        throw ApiError.badRequest('El rol indicado no existe');
      }
    }

    const lead = await prisma.orm.public.Lead.create({
      id: randomUUID(),
      fullName,
      email,
      roleId: roleId ?? null,
      message,
    });

    await prisma.orm.public.ConsentLog.create({
      id: randomUUID(),
      leadId: lead.id,
      consentGiven: true,
      ipAddress: req.ip ?? null,
      userAgent:
        typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null,
    });

    const catalog = await prisma.orm.public.Catalog
      .where({ isActive: true })
      .orderBy((candidate) => candidate.createdAt.desc())
      .first();

    const dispatch = await n8nService.sendLeadCatalogWebhook({
      leadId: lead.id,
      fullName,
      email,
      interestRole: roleId ?? 'BUYER',
      message,
      catalogTitle: catalog?.title ?? 'Catálogo Textech',
      catalogPdfUrl: catalog?.pdfUrl ?? null,
      requestedAt: new Date().toISOString(),
    });

    await prisma.orm.public.EmailLog.create({
      id: randomUUID(),
      leadId: lead.id,
      catalogId: catalog?.id ?? null,
      recipientEmail: email,
      subject: `Catálogo Textech — ${catalog?.title ?? 'colección actual'}`,
      status: dispatch.status,
      providerReference: dispatch.providerReference ?? null,
      errorMessage: dispatch.errorMessage ?? null,
      sentAt: dispatch.dispatched ? new Date() : null,
    });

    res.status(201).json({
      success: true,
      data: {
        leadId: lead.id,
        status: lead.status,
        catalog: catalog
          ? { id: catalog.id, title: catalog.title, slug: catalog.slug, pdfUrl: catalog.pdfUrl }
          : null,
        notification: dispatch,
      },
    });
  }),
);

router.get(
  '/',
  authMiddleware,
  requireRoles('ADMIN'),
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const base = status ? prisma.orm.public.Lead.where({ status }) : prisma.orm.public.Lead;
    const leads = await base
      .select(
        'id',
        'fullName',
        'email',
        'roleId',
        'message',
        'status',
        'source',
        'createdAt',
      )
      .orderBy((lead) => lead.createdAt.desc())
      .limit(100)
      .all();

    res.json({ success: true, data: leads });
  }),
);

router.patch(
  '/:id/status',
  authMiddleware,
  requireRoles('ADMIN'),
  validateBody(leadStatusSchema),
  asyncHandler(async (req, res) => {
    const { status } = req.body as z.infer<typeof leadStatusSchema>;
    const updated = await prisma.orm.public.Lead
      .where({ id: req.params.id as string })
      .select('id', 'status')
      .update({ status });

    if (!updated) {
      throw ApiError.notFound('Lead no encontrado');
    }

    res.json({ success: true, data: updated });
  }),
);

export default router;
