import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { prisma } from '../lib/prisma.js';
import { validate } from '../lib/validate.js';
import { asyncHandler } from '../lib/asyncHandler.js';

const router = express.Router();

const USER_ROLES = ['EMPLOYEE', 'MANAGER', 'PROCUREMENT', 'ADMIN'] as const;

const createUserSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1, 'Name is required'),
  role: z.enum(USER_ROLES, {
    errorMap: () => ({ message: `role must be one of: ${USER_ROLES.join(', ')}` }),
  }).default('EMPLOYEE'),
  department: z.string().optional(),
});

// Get all users
router.get('/', authenticate, authorize('ADMIN', 'MANAGER'), asyncHandler(async (_req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      department: true,
      createdAt: true,
    },
  });
  res.json(users);
}));

// Create user (ADMIN only)
router.post('/', authenticate, authorize('ADMIN'), validate(createUserSchema), asyncHandler(async (req, res) => {
  const { email, password, name, role, department } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: { email, password: hashedPassword, name, role, department },
    select: { id: true, email: true, name: true, role: true, department: true },
  });

  res.status(201).json(user);
}));

export default router;
