import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/auth.middleware.js';

const router = express.Router();
const prisma = new PrismaClient();

// Get all items
router.get('/', authenticate, async (req, res) => {
  try {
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
        { code: { contains: search as string } },
        { name: { contains: search as string } }
      ];
    }

    const items = await prisma.item.findMany({
      where,
      orderBy: { name: 'asc' }
    });

    res.json(items);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Get single item
router.get('/:id', authenticate, async (req, res) => {
  try {
    const item = await prisma.item.findUnique({
      where: { id: req.params.id }
    });

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    res.json(item);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

// Create item
router.post('/', authenticate, authorize('PROCUREMENT', 'ADMIN'), async (req, res) => {
  try {
    const { code, name, description, unit, category } = req.body;

    const item = await prisma.item.create({
      data: {
        code,
        name,
        description,
        unit,
        category
      }
    });

    res.status(201).json(item);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(400).json({ message: 'Item code already exists' });
    }
    res.status(500).json({ message: error.message });
  }
});

// Update item
router.put('/:id', authenticate, authorize('PROCUREMENT', 'ADMIN'), async (req, res) => {
  try {
    const { code, name, description, unit, category, isActive } = req.body;

    const item = await prisma.item.update({
      where: { id: req.params.id },
      data: {
        code,
        name,
        description,
        unit,
        category,
        isActive
      }
    });

    res.json(item);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return res.status(400).json({ message: 'Item code already exists' });
    }
    res.status(500).json({ message: error.message });
  }
});

// Delete item
router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res) => {
  try {
    await prisma.item.update({
      where: { id: req.params.id },
      data: { isActive: false }
    });

    res.json({ message: 'Item deactivated successfully' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

