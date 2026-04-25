import express from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import { validate } from '../lib/validate.js';
import { asyncHandler } from '../lib/asyncHandler.js';

const router = express.Router();

const createItemSchema = z.object({
  code: z.string().min(1, 'Item code is required'),
  name: z.string().min(1, 'Item name is required'),
  unit: z.string().min(1, 'Unit is required'),
  description: z.string().optional(),
  category: z.string().optional(),
});

const updateItemSchema = createItemSchema.partial().extend({
  isActive: z.boolean().optional(),
});

// Get all items
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { isActive, category, search } = req.query;
  const where: any = {};

  if (isActive !== undefined) {
    where.isActive = isActive === 'true';
  }
  if (category) {
    where.category = category;
  }
  if (search) {
    where.OR = [
      { code: { contains: search as string, mode: 'insensitive' } },
      { name: { contains: search as string, mode: 'insensitive' } },
    ];
  }

  const items = await prisma.item.findMany({ where, orderBy: { name: 'asc' } });
  res.json(items);
}));

// Get single item
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const item = await prisma.item.findUnique({ where: { id: req.params.id } });

  if (!item) {
    return res.status(404).json({ message: 'Item not found' });
  }

  res.json(item);
}));

// Create item
router.post(
  '/',
  authenticate,
  authorize('PROCUREMENT', 'ADMIN'),
  validate(createItemSchema),
  asyncHandler(async (req, res) => {
    const { code, name, description, unit, category } = req.body;
    const item = await prisma.item.create({ data: { code, name, description, unit, category } });
    res.status(201).json(item);
  }),
);

// Update item
router.put(
  '/:id',
  authenticate,
  authorize('PROCUREMENT', 'ADMIN'),
  validate(updateItemSchema),
  asyncHandler(async (req, res) => {
    const { code, name, description, unit, category, isActive } = req.body;

    const item = await prisma.item.update({
      where: { id: req.params.id },
      data: { code, name, description, unit, category, isActive },
    });

    res.json(item);
  }),
);

// Soft delete (deactivate) item
router.delete('/:id', authenticate, authorize('ADMIN'), asyncHandler(async (req, res) => {
  await prisma.item.update({
    where: { id: req.params.id },
    data: { isActive: false },
  });

  res.json({ message: 'Item deactivated successfully' });
}));

export default router;
