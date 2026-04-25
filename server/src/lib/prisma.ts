import { PrismaClient } from '@prisma/client';

// Single shared PrismaClient instance for the entire application.
// ES module caching guarantees this runs only once.
export const prisma = new PrismaClient();
