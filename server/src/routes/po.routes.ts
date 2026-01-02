import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/auth.middleware.js';

const router = express.Router();
const prisma = new PrismaClient();

// Generate PO Number
const generatePONumber = async (): Promise<string> => {
  const year = new Date().getFullYear();
  const count = await prisma.pO.count({
    where: {
      poNumber: {
        startsWith: `PO-${year}-`
      }
    }
  });
  return `PO-${year}-${String(count + 1).padStart(4, '0')}`;
};

// Get all POs
router.get('/', authenticate, async (req, res) => {
  try {
    const { status, supplierId, prId } = req.query;
    
    const where: any = {};
    if (status) where.status = status;
    if (supplierId) where.supplierId = supplierId;
    if (prId) where.prId = prId;

    const pos = await prisma.pO.findMany({
      where,
      include: {
        supplier: { select: { id: true, name: true, code: true } },
        createdBy: { select: { id: true, name: true, email: true } },
        pr: { select: { id: true, prNumber: true, status: true } },
        items: {
          include: {
            item: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(pos);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get single PO
router.get('/:id', authenticate, async (req, res) => {
  try {
    const po = await prisma.pO.findUnique({
      where: { id: req.params.id },
      include: {
        supplier: true,
        createdBy: { select: { id: true, name: true, email: true } },
        pr: {
          include: {
            createdBy: { select: { id: true, name: true } },
            items: { include: { item: true } }
          }
        },
        items: {
          include: {
            item: true
          }
        }
      }
    });

    if (!po) {
      return res.status(404).json({ message: 'PO not found' });
    }

    res.json(po);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Create PO
router.post('/', authenticate, authorize('PROCUREMENT', 'ADMIN'), async (req: AuthRequest, res) => {
  try {
    const { prId, supplierId, expectedDate, deliveryAddress, terms, notes, items } = req.body;

    const poNumber = await generatePONumber();

    const po = await prisma.pO.create({
      data: {
        poNumber,
        prId: prId || null,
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
            description: item.description || null
          }))
        }
      },
      include: {
        supplier: true,
        createdBy: { select: { id: true, name: true, email: true } },
        pr: { select: { id: true, prNumber: true } },
        items: { include: { item: true } }
      }
    });

    res.status(201).json(po);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Update PO
router.put('/:id', authenticate, authorize('PROCUREMENT', 'ADMIN'), async (req, res) => {
  try {
    const { supplierId, expectedDate, deliveryAddress, terms, notes, items, status } = req.body;
    const poId = req.params.id;

    const existingPO = await prisma.pO.findUnique({
      where: { id: poId }
    });

    if (!existingPO) {
      return res.status(404).json({ message: 'PO not found' });
    }

    // Can only edit if status is DRAFT
    if (existingPO.status !== 'DRAFT' && status !== existingPO.status) {
      return res.status(400).json({ message: 'Cannot edit PO that is not in DRAFT status' });
    }

    // Delete existing items and create new ones
    await prisma.pOItem.deleteMany({ where: { poId } });

    const po = await prisma.pO.update({
      where: { id: poId },
      data: {
        supplierId: supplierId || existingPO.supplierId,
        expectedDate: expectedDate ? new Date(expectedDate) : existingPO.expectedDate,
        deliveryAddress: deliveryAddress !== undefined ? deliveryAddress : existingPO.deliveryAddress,
        terms: terms !== undefined ? terms : existingPO.terms,
        notes: notes !== undefined ? notes : existingPO.notes,
        status: status || existingPO.status,
        items: {
          create: items.map((item: any) => ({
            itemId: item.itemId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
            description: item.description || null
          }))
        }
      },
      include: {
        supplier: true,
        createdBy: { select: { id: true, name: true, email: true } },
        pr: { select: { id: true, prNumber: true } },
        items: { include: { item: true } }
      }
    });

    res.json(po);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Send PO to supplier
router.post('/:id/send', authenticate, authorize('PROCUREMENT', 'ADMIN'), async (req, res) => {
  try {
    const po = await prisma.pO.findUnique({
      where: { id: req.params.id }
    });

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
        items: { include: { item: true } }
      }
    });

    res.json(updatedPO);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Accept/Reject PO (simulating supplier acceptance)
router.post('/:id/accept', authenticate, authorize('PROCUREMENT', 'ADMIN'), async (req, res) => {
  try {
    const { action } = req.body; // action: 'accept' or 'reject'

    const po = await prisma.pO.findUnique({
      where: { id: req.params.id }
    });

    if (!po) {
      return res.status(404).json({ message: 'PO not found' });
    }

    if (po.status !== 'SENT') {
      return res.status(400).json({ message: 'PO is not in SENT status' });
    }

    const updatedPO = await prisma.pO.update({
      where: { id: req.params.id },
      data: {
        status: action === 'accept' ? 'ACCEPTED' : 'REJECTED'
      },
      include: {
        supplier: true,
        createdBy: { select: { id: true, name: true, email: true } },
        items: { include: { item: true } }
      }
    });

    res.json(updatedPO);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

