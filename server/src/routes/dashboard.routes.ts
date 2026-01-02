import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middleware/auth.middleware.js';

const router = express.Router();
const prisma = new PrismaClient();

// Get dashboard stats
router.get('/stats', authenticate, async (req, res) => {
  try {
    const [
      totalPRs,
      pendingPRs,
      approvedPRs,
      totalPOs,
      pendingPOs,
      acceptedPOs,
      totalSuppliers,
      totalItems
    ] = await Promise.all([
      prisma.pR.count(),
      prisma.pR.count({ where: { status: 'PENDING_APPROVAL' } }),
      prisma.pR.count({ where: { status: 'APPROVED' } }),
      prisma.pO.count(),
      prisma.pO.count({ where: { status: 'SENT' } }),
      prisma.pO.count({ where: { status: 'ACCEPTED' } }),
      prisma.supplier.count({ where: { isActive: true } }),
      prisma.item.count({ where: { isActive: true } })
    ]);

    // Get recent PRs and POs
    const recentPRs = await prisma.pR.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        createdBy: { select: { name: true } },
        items: true
      }
    });

    const recentPOs = await prisma.pO.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        supplier: { select: { name: true } },
        items: true
      }
    });

    res.json({
      stats: {
        totalPRs,
        pendingPRs,
        approvedPRs,
        totalPOs,
        pendingPOs,
        acceptedPOs,
        totalSuppliers,
        totalItems
      },
      recentPRs,
      recentPOs
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
});

export default router;

