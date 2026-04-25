import express from 'express';
import { authenticate, AuthRequest } from '../middleware/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import { asyncHandler } from '../lib/asyncHandler.js';

const router = express.Router();

// Get dashboard stats — scoped by role
router.get('/stats', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const isEmployee = req.userRole === 'EMPLOYEE';

  // EMPLOYEE only sees their own PR data
  const prWhere = isEmployee ? { createdById: req.userId } : {};

  const [totalPRs, pendingPRs, approvedPRs] = await Promise.all([
    prisma.pR.count({ where: prWhere }),
    prisma.pR.count({ where: { ...prWhere, status: 'PENDING_APPROVAL' } }),
    prisma.pR.count({ where: { ...prWhere, status: 'APPROVED' } }),
  ]);

  // PO / supplier / item stats are not relevant for EMPLOYEE
  let totalPOs = 0;
  let pendingPOs = 0;
  let acceptedPOs = 0;
  let totalSuppliers = 0;
  let totalItems = 0;

  if (!isEmployee) {
    [totalPOs, pendingPOs, acceptedPOs, totalSuppliers, totalItems] = await Promise.all([
      prisma.pO.count(),
      prisma.pO.count({ where: { status: 'SENT' } }),
      prisma.pO.count({ where: { status: 'ACCEPTED' } }),
      prisma.supplier.count({ where: { isActive: true } }),
      prisma.item.count({ where: { isActive: true } }),
    ]);
  }

  const recentPRs = await prisma.pR.findMany({
    take: 5,
    where: prWhere,
    orderBy: { createdAt: 'desc' },
    include: {
      createdBy: { select: { name: true } },
      items: true,
    },
  });

  const recentPOs = isEmployee
    ? []
    : await prisma.pO.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          supplier: { select: { name: true } },
          items: true,
        },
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
      totalItems,
    },
    recentPRs,
    recentPOs,
  });
}));

export default router;
