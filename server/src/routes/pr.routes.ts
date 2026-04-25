import express from 'express';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import { validate } from '../lib/validate.js';
import { asyncHandler } from '../lib/asyncHandler.js';

const router = express.Router();

// ── Zod Schemas ─────────────────────────────────────────────────────────────

const prItemSchema = z.object({
  itemId: z.string().min(1, 'itemId is required'),
  quantity: z.number().positive('quantity must be positive'),
  unitPrice: z.number().nonnegative().optional(),
  totalPrice: z.number().nonnegative('totalPrice must be non-negative'),
  description: z.string().optional(),
});

const createPRSchema = z.object({
  purpose: z.string().optional(),
  requiredDate: z.string().optional(),
  items: z.array(prItemSchema).min(1, 'At least one item is required'),
});

const updatePRSchema = z.object({
  purpose: z.string().optional(),
  requiredDate: z.string().optional(),
  items: z.array(prItemSchema).min(1).optional(),
  status: z.string().optional(),
});

const approveActionSchema = z.object({
  action: z.enum(['approve', 'reject'], {
    errorMap: () => ({ message: 'action must be "approve" or "reject"' }),
  }),
  rejectionReason: z.string().optional(),
});

// ── Helpers ──────────────────────────────────────────────────────────────────

// Generates a unique PR number atomically within a transaction.
const generatePRNumber = async (tx: Prisma.TransactionClient): Promise<string> => {
  const year = new Date().getFullYear();
  const prefix = `PR-${year}-`;
  const last = await tx.pR.findFirst({
    where: { prNumber: { startsWith: prefix } },
    orderBy: { prNumber: 'desc' },
    select: { prNumber: true },
  });
  const next = last ? parseInt(last.prNumber.slice(prefix.length), 10) + 1 : 1;
  return `${prefix}${String(next).padStart(4, '0')}`;
};

// ── Routes ───────────────────────────────────────────────────────────────────

// Get all PRs
router.get('/', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { status, createdBy } = req.query;
  const where: any = {};

  if (status) where.status = status;

  // EMPLOYEE always sees only their own PRs
  if (req.userRole === 'EMPLOYEE') {
    where.createdById = req.userId;
  } else if (createdBy) {
    where.createdById = createdBy;
  }

  const prs = await prisma.pR.findMany({
    where,
    include: {
      createdBy: { select: { id: true, name: true, email: true } },
      approvedBy: { select: { id: true, name: true, email: true } },
      items: { include: { item: true } },
      purchaseOrders: { select: { id: true, poNumber: true, status: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json(prs);
}));

// Get single PR
router.get('/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const pr = await prisma.pR.findUnique({
    where: { id: req.params.id },
    include: {
      createdBy: { select: { id: true, name: true, email: true } },
      approvedBy: { select: { id: true, name: true, email: true } },
      items: { include: { item: true } },
      purchaseOrders: {
        include: {
          supplier: { select: { id: true, name: true } },
          items: { include: { item: true } },
        },
      },
    },
  });

  if (!pr) {
    return res.status(404).json({ message: 'PR not found' });
  }

  if (req.userRole === 'EMPLOYEE' && pr.createdById !== req.userId) {
    return res.status(403).json({ message: 'Access denied' });
  }

  res.json(pr);
}));

// Create PR
router.post('/', authenticate, validate(createPRSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { purpose, requiredDate, items } = req.body;

  const pr = await prisma.$transaction(async (tx) => {
    const prNumber = await generatePRNumber(tx);
    return tx.pR.create({
      data: {
        prNumber,
        createdById: req.userId!,
        purpose,
        requiredDate: requiredDate ? new Date(requiredDate) : null,
        status: 'DRAFT',
        items: {
          create: items.map((item: any) => ({
            itemId: item.itemId,
            quantity: item.quantity,
            unitPrice: item.unitPrice ?? null,
            totalPrice: item.totalPrice,
            description: item.description ?? null,
          })),
        },
      },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        items: { include: { item: true } },
      },
    });
  });

  res.status(201).json(pr);
}));

// Update PR
router.put('/:id', authenticate, validate(updatePRSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { purpose, requiredDate, items, status } = req.body;
  const prId = req.params.id;

  const existingPR = await prisma.pR.findUnique({ where: { id: prId } });
  if (!existingPR) {
    return res.status(404).json({ message: 'PR not found' });
  }

  if (existingPR.createdById !== req.userId && req.userRole !== 'ADMIN') {
    return res.status(403).json({ message: 'Access denied' });
  }

  if (existingPR.status !== 'DRAFT' && status !== existingPR.status) {
    return res.status(400).json({ message: 'Cannot edit PR that is not in DRAFT status' });
  }

  const updateData: any = {
    purpose,
    requiredDate: requiredDate ? new Date(requiredDate) : null,
    status: status || existingPR.status,
  };

  if (items) {
    await prisma.pRItem.deleteMany({ where: { prId } });
    updateData.items = {
      create: items.map((item: any) => ({
        itemId: item.itemId,
        quantity: item.quantity,
        unitPrice: item.unitPrice ?? null,
        totalPrice: item.totalPrice,
        description: item.description ?? null,
      })),
    };
  }

  const pr = await prisma.pR.update({
    where: { id: prId },
    data: updateData,
    include: {
      createdBy: { select: { id: true, name: true, email: true } },
      items: { include: { item: true } },
    },
  });

  res.json(pr);
}));

// Submit PR for approval
router.post('/:id/submit', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const pr = await prisma.pR.findUnique({ where: { id: req.params.id } });

  if (!pr) {
    return res.status(404).json({ message: 'PR not found' });
  }

  if (pr.createdById !== req.userId && req.userRole !== 'ADMIN') {
    return res.status(403).json({ message: 'Access denied' });
  }

  if (pr.status !== 'DRAFT') {
    return res.status(400).json({ message: 'PR is already submitted' });
  }

  const updatedPR = await prisma.pR.update({
    where: { id: req.params.id },
    data: { status: 'PENDING_APPROVAL' },
    include: {
      createdBy: { select: { id: true, name: true, email: true } },
      items: { include: { item: true } },
    },
  });

  res.json(updatedPR);
}));

// Approve / Reject PR
router.post(
  '/:id/approve',
  authenticate,
  authorize('MANAGER', 'ADMIN'),
  validate(approveActionSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const { action, rejectionReason } = req.body;

    const pr = await prisma.pR.findUnique({ where: { id: req.params.id } });
    if (!pr) {
      return res.status(404).json({ message: 'PR not found' });
    }

    if (pr.status !== 'PENDING_APPROVAL') {
      return res.status(400).json({ message: 'PR is not pending approval' });
    }

    const updatedPR = await prisma.pR.update({
      where: { id: req.params.id },
      data: {
        status: action === 'approve' ? 'APPROVED' : 'REJECTED',
        approvedById: action === 'approve' ? req.userId : null,
        approvalDate: action === 'approve' ? new Date() : null,
        rejectionReason: action === 'reject' ? (rejectionReason ?? null) : null,
      },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
        items: { include: { item: true } },
      },
    });

    res.json(updatedPR);
  }),
);

export default router;
