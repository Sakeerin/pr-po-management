import express from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import { validate } from '../lib/validate.js';
import { asyncHandler } from '../lib/asyncHandler.js';

const router = express.Router();

const createSupplierSchema = z.object({
  code: z.string().min(1, 'Supplier code is required'),
  name: z.string().min(1, 'Supplier name is required'),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  taxId: z.string().optional(),
  contactPerson: z.string().optional(),
});

const updateSupplierSchema = createSupplierSchema.partial().extend({
  isActive: z.boolean().optional(),
});

// Get all suppliers
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { isActive } = req.query;
  const where: any = {};
  if (isActive !== undefined) {
    where.isActive = isActive === 'true';
  }

  const suppliers = await prisma.supplier.findMany({ where, orderBy: { name: 'asc' } });
  res.json(suppliers);
}));

// Get single supplier
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const supplier = await prisma.supplier.findUnique({
    where: { id: req.params.id },
    include: {
      purchaseOrders: {
        select: { id: true, poNumber: true, status: true, orderDate: true },
      },
    },
  });

  if (!supplier) {
    return res.status(404).json({ message: 'Supplier not found' });
  }

  res.json(supplier);
}));

// Create supplier
router.post(
  '/',
  authenticate,
  authorize('PROCUREMENT', 'ADMIN'),
  validate(createSupplierSchema),
  asyncHandler(async (req, res) => {
    const { code, name, email, phone, address, taxId, contactPerson } = req.body;

    const supplier = await prisma.supplier.create({
      data: { code, name, email: email || null, phone, address, taxId, contactPerson },
    });

    res.status(201).json(supplier);
  }),
);

// Update supplier
router.put(
  '/:id',
  authenticate,
  authorize('PROCUREMENT', 'ADMIN'),
  validate(updateSupplierSchema),
  asyncHandler(async (req, res) => {
    const { code, name, email, phone, address, taxId, contactPerson, isActive } = req.body;

    const supplier = await prisma.supplier.update({
      where: { id: req.params.id },
      data: { code, name, email: email || null, phone, address, taxId, contactPerson, isActive },
    });

    res.json(supplier);
  }),
);

// Delete supplier (hard delete — FK violations handled by global error handler)
router.delete('/:id', authenticate, authorize('ADMIN'), asyncHandler(async (req, res) => {
  await prisma.supplier.delete({ where: { id: req.params.id } });
  res.json({ message: 'Supplier deleted successfully' });
}));

export default router;
