import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/auth.middleware.js';

const router = express.Router();
const prisma = new PrismaClient();

// Generate PR Number
const generatePRNumber = async (): Promise<string> => {
  const year = new Date().getFullYear();
  const count = await prisma.pR.count({
    where: {
      prNumber: {
        startsWith: `PR-${year}-`
      }
    }
  });
  return `PR-${year}-${String(count + 1).padStart(4, '0')}`;
};

// Get all PRs
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { status, createdBy } = req.query;
    
    const where: any = {};
    if (status) where.status = status;
    if (createdBy && req.userRole !== 'ADMIN' && req.userRole !== 'MANAGER') {
      where.createdById = req.userId;
    }

    const prs = await prisma.pR.findMany({
      where,
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
        items: {
          include: {
            item: true
          }
        },
        purchaseOrders: { select: { id: true, poNumber: true, status: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(prs);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get single PR
router.get('/:id', authenticate, async (req, res) => {
  try {
    const pr = await prisma.pR.findUnique({
      where: { id: req.params.id },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
        items: {
          include: {
            item: true
          }
        },
        purchaseOrders: {
          include: {
            supplier: { select: { id: true, name: true } },
            items: { include: { item: true } }
          }
        }
      }
    });

    if (!pr) {
      return res.status(404).json({ message: 'PR not found' });
    }

    res.json(pr);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Create PR
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { purpose, requiredDate, items } = req.body;

    const prNumber = await generatePRNumber();

    const pr = await prisma.pR.create({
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
            unitPrice: item.unitPrice || null,
            totalPrice: item.totalPrice,
            description: item.description || null
          }))
        }
      },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        items: { include: { item: true } }
      }
    });

    res.status(201).json(pr);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Update PR
router.put('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const { purpose, requiredDate, items, status } = req.body;
    const prId = req.params.id;

    // Check if user owns this PR
    const existingPR = await prisma.pR.findUnique({
      where: { id: prId }
    });

    if (!existingPR) {
      return res.status(404).json({ message: 'PR not found' });
    }

    if (existingPR.createdById !== req.userId && req.userRole !== 'ADMIN') {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Can only edit if status is DRAFT
    if (existingPR.status !== 'DRAFT' && status !== existingPR.status) {
      return res.status(400).json({ message: 'Cannot edit PR that is not in DRAFT status' });
    }

    // Delete existing items and create new ones
    await prisma.pRItem.deleteMany({ where: { prId } });

    const pr = await prisma.pR.update({
      where: { id: prId },
      data: {
        purpose,
        requiredDate: requiredDate ? new Date(requiredDate) : null,
        status: status || existingPR.status,
        items: {
          create: items.map((item: any) => ({
            itemId: item.itemId,
            quantity: item.quantity,
            unitPrice: item.unitPrice || null,
            totalPrice: item.totalPrice,
            description: item.description || null
          }))
        }
      },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        items: { include: { item: true } }
      }
    });

    res.json(pr);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Submit PR for approval
router.post('/:id/submit', authenticate, async (req: AuthRequest, res) => {
  try {
    const pr = await prisma.pR.findUnique({
      where: { id: req.params.id }
    });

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
        items: { include: { item: true } }
      }
    });

    res.json(updatedPR);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Approve/Reject PR
router.post('/:id/approve', authenticate, authorize('MANAGER', 'ADMIN'), async (req: AuthRequest, res) => {
  try {
    const { action, rejectionReason } = req.body; // action: 'approve' or 'reject'

    const pr = await prisma.pR.findUnique({
      where: { id: req.params.id }
    });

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
        rejectionReason: action === 'reject' ? rejectionReason : null
      },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
        items: { include: { item: true } }
      }
    });

    res.json(updatedPR);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

