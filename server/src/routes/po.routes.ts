import express from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import { validate } from '../lib/validate.js';
import { asyncHandler } from '../lib/asyncHandler.js';

const router = express.Router();

// ── Zod Schemas ─────────────────────────────────────────────────────────────

const poItemSchema = z.object({
  itemId: z.string().min(1, 'itemId is required'),
  quantity: z.number().positive('quantity must be positive'),
  unitPrice: z.number().nonnegative('unitPrice must be non-negative'),
  totalPrice: z.number().nonnegative('totalPrice must be non-negative'),
  description: z.string().optional(),
});

const createPOSchema = z.object({
  prId: z.string().optional(),
  supplierId: z.string().min(1, 'supplierId is required'),
  expectedDate: z.string().optional(),
  deliveryAddress: z.string().optional(),
  terms: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(poItemSchema).min(1, 'At least one item is required'),
});

const updatePOSchema = z.object({
  supplierId: z.string().optional(),
  expectedDate: z.string().optional(),
  deliveryAddress: z.string().optional(),
  terms: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(poItemSchema).min(1).optional(),
  status: z.string().optional(),
});

const acceptActionSchema = z.object({
  action: z.enum(['accept', 'reject'], {
    errorMap: () => ({ message: 'action must be "accept" or "reject"' }),
  }),
});

// ── Helpers ──────────────────────────────────────────────────────────────────

// Generates a unique PO number atomically within a transaction.
const generatePONumber = async (tx: Prisma.TransactionClient): Promise<string> => {
  const year = new Date().getFullYear();
  const prefix = `PO-${year}-`;
  const last = await tx.pO.findFirst({
    where: { poNumber: { startsWith: prefix } },
    orderBy: { poNumber: 'desc' },
    select: { poNumber: true },
  });
  const next = last ? parseInt(last.poNumber.slice(prefix.length), 10) + 1 : 1;
  return `${prefix}${String(next).padStart(4, '0')}`;
};

// ── Routes ───────────────────────────────────────────────────────────────────

// Get all POs
router.get('/', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { status, supplierId, prId } = req.query;
  const where: any = {};

  if (status) where.status = status;
  if (supplierId) where.supplierId = supplierId;
  if (prId) where.prId = prId;

  // EMPLOYEE sees only POs linked to their own PRs
  if (req.userRole === 'EMPLOYEE') {
    where.pr = { createdById: req.userId };
  }

  const pos = await prisma.pO.findMany({
    where,
    include: {
      supplier: { select: { id: true, name: true, code: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      pr: { select: { id: true, prNumber: true, status: true } },
      items: { include: { item: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json(pos);
}));

// Get single PO
router.get('/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const po = await prisma.pO.findUnique({
    where: { id: req.params.id },
    include: {
      supplier: true,
      createdBy: { select: { id: true, name: true, email: true } },
      pr: {
        include: {
          createdBy: { select: { id: true, name: true } },
          items: { include: { item: true } },
        },
      },
      items: { include: { item: true } },
    },
  });

  if (!po) {
    return res.status(404).json({ message: 'PO not found' });
  }

  // EMPLOYEE can only view POs linked to their own PRs
  if (req.userRole === 'EMPLOYEE') {
    const ownerId = po.pr?.createdBy?.id ?? po.createdById;
    if (ownerId !== req.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }
  }

  res.json(po);
}));

// Create PO
router.post(
  '/',
  authenticate,
  authorize('PROCUREMENT', 'ADMIN'),
  validate(createPOSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const { prId, supplierId, expectedDate, deliveryAddress, terms, notes, items } = req.body;

    const po = await prisma.$transaction(async (tx) => {
      const poNumber = await generatePONumber(tx);
      return tx.pO.create({
        data: {
          poNumber,
          prId: prId ?? null,
          supplierId,
          createdById: req.userId!,
          expectedDate: expectedDate ? new Date(expectedDate) : null,
          deliveryAddress,
          terms,
          notes,
          status: 'DRAFT',
          items: {
            create: items.map((item: any) => ({
              itemId: item.itemId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
              description: item.description ?? null,
            })),
          },
        },
        include: {
          supplier: true,
          createdBy: { select: { id: true, name: true, email: true } },
          pr: { select: { id: true, prNumber: true } },
          items: { include: { item: true } },
        },
      });
    });

    res.status(201).json(po);
  }),
);

// Update PO
router.put(
  '/:id',
  authenticate,
  authorize('PROCUREMENT', 'ADMIN'),
  validate(updatePOSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const { supplierId, expectedDate, deliveryAddress, terms, notes, items, status } = req.body;
    const poId = req.params.id;

    const existingPO = await prisma.pO.findUnique({ where: { id: poId } });
    if (!existingPO) {
      return res.status(404).json({ message: 'PO not found' });
    }

    if (existingPO.status !== 'DRAFT' && status !== existingPO.status) {
      return res.status(400).json({ message: 'Cannot edit PO that is not in DRAFT status' });
    }

    const updateData: any = {
      supplierId: supplierId ?? existingPO.supplierId,
      expectedDate: expectedDate ? new Date(expectedDate) : existingPO.expectedDate,
      deliveryAddress: deliveryAddress !== undefined ? deliveryAddress : existingPO.deliveryAddress,
      terms: terms !== undefined ? terms : existingPO.terms,
      notes: notes !== undefined ? notes : existingPO.notes,
      status: status ?? existingPO.status,
    };

    if (items) {
      await prisma.pOItem.deleteMany({ where: { poId } });
      updateData.items = {
        create: items.map((item: any) => ({
          itemId: item.itemId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
          description: item.description ?? null,
        })),
      };
    }

    const po = await prisma.pO.update({
      where: { id: poId },
      data: updateData,
      include: {
        supplier: true,
        createdBy: { select: { id: true, name: true, email: true } },
        pr: { select: { id: true, prNumber: true } },
        items: { include: { item: true } },
      },
    });

    res.json(po);
  }),
);

// Send PO to supplier
router.post(
  '/:id/send',
  authenticate,
  authorize('PROCUREMENT', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const po = await prisma.pO.findUnique({ where: { id: req.params.id } });
    if (!po) {
      return res.status(404).json({ message: 'PO not found' });
    }

    if (po.status !== 'DRAFT') {
      return res.status(400).json({ message: 'PO is already sent' });
    }

    const updatedPO = await prisma.pO.update({
      where: { id: req.params.id },
      data: { status: 'SENT' },
      include: {
        supplier: true,
        createdBy: { select: { id: true, name: true, email: true } },
        items: { include: { item: true } },
      },
    });

    res.json(updatedPO);
  }),
);

// Accept / Reject PO (simulating supplier acceptance)
router.post(
  '/:id/accept',
  authenticate,
  authorize('PROCUREMENT', 'ADMIN'),
  validate(acceptActionSchema),
  asyncHandler(async (req, res) => {
    const { action } = req.body;

    const po = await prisma.pO.findUnique({ where: { id: req.params.id } });
    if (!po) {
      return res.status(404).json({ message: 'PO not found' });
    }

    if (po.status !== 'SENT') {
      return res.status(400).json({ message: 'PO is not in SENT status' });
    }

    const updatedPO = await prisma.pO.update({
      where: { id: req.params.id },
      data: { status: action === 'accept' ? 'ACCEPTED' : 'REJECTED' },
      include: {
        supplier: true,
        createdBy: { select: { id: true, name: true, email: true } },
        items: { include: { item: true } },
      },
    });

    res.json(updatedPO);
  }),
);

export default router;
