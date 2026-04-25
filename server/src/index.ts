import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { prisma } from './lib/prisma.js';
import prRoutes from './routes/pr.routes.js';
import poRoutes from './routes/po.routes.js';
import supplierRoutes from './routes/supplier.routes.js';
import itemRoutes from './routes/item.routes.js';
import userRoutes from './routes/user.routes.js';
import authRoutes from './routes/auth.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';

dotenv.config();

// Fail fast on missing critical environment variables
if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is not set. Server will not start.');
  process.exit(1);
}

const app = express();
const PORT = Number(process.env.PORT) || 3001;

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  : ['http://localhost:3000'];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/prs', prRoutes);
app.use('/api/pos', poRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'PR-PO Management API is running' });
});

// Global error handler — catches all errors forwarded via next(err)
app.use((err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // Prisma known error codes
  if (err?.code === 'P2002') {
    return res.status(409).json({ message: 'A record with that value already exists.' });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ message: 'Record not found.' });
  }
  if (err?.code === 'P2003') {
    return res.status(409).json({
      message: 'Cannot complete operation: a referenced record is missing or has dependent records.',
    });
  }

  console.error(err);
  res.status(err?.status || 500).json({
    message: err?.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err?.stack }),
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
