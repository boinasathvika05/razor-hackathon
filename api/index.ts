import express from 'express';
import apiRouter from '../server/api/routes.js';

const app = express();
app.use(express.json());

// Handle health checks on both /api/health and /health
app.get(['/api/health', '/health'], (req, res) => {
  res.json({
    status: 'ok',
    service: 'Razorpay Re:Pay Engine',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Mount router on both '/api' and '/' to ensure compatibility with all Vercel rewrite patterns
app.use('/api', apiRouter);
app.use('/', apiRouter);

export default app;
