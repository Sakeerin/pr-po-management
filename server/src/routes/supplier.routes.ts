import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/auth.middleware.js';

const router = express.Router();
const prisma = new PrismaClient();

// Get all suppliers
router.get('/', authenticate, async (req, res) => {
  try {
    const { isActive } = req.query;
    const where: any = {};
    if (isActive !== undefined) {
      where.isActive = isActive === 'true';
    }

    const suppliers = await prisma.supplier.findMany({
      where,
      orderBy: { name: 'asc' }
    });

    res.json(suppliers);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get single supplier
router.get('/:id', authenticate, async (req, res) => {
  try {
    const supplier = await prisma.supplier.findUnique({
      where: { id: req.params.id },
      include: {
        purchaseOrders: {
          select: { id: true, poNumber: true, status: true, orderDate: true }
        }
      }
    });

    if (!supplier) {
      return res.status(404).json({ message: 'Supplier not found' });
    }

    res.json(supplier);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Create supplier
router.post('/', authenticate, authorize('PROCUREMENT', 'ADMIN'), async (req, res) => {
  try {
    const { code, name, email, phone, address, taxId, contactPerson } = req.body;

    const supplier = await prisma.supplier.create({
      data: {
        code,
        name,
        email,
        phone,
        address,
        taxId,
        contactPerson
      }
    });

    res.status(201).json(supplier);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(400).json({ message: 'Supplier code already exists' });
    }
    res.status(500).json({ message: error.message });
  }
});

// Update supplier
router.put('/:id', authenticate, authorize('PROCUREMENT', 'ADMIN'), async (req, res) => {
  try {
    const { code, name, email, phone, address, taxId, contactPerson, isActive } = req.body;

    const supplier = await prisma.supplier.update({
      where: { id: req.params.id },
      data: {
        code,
        name,
        email,
        phone,
        address,
        taxId,
        contactPerson,
        isActive
      }
    });

    res.json(supplier);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(400).json({ message: 'Supplier code already exists' });
    }
    res.status(500).json({ message: error.message });
  }
});

// Delete supplier
router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    await prisma.supplier.delete({
      where: { id: req.params.id }
    });

    res.json({ message: 'Supplier deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

