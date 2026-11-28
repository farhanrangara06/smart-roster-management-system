import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rosterRoutes from './routes/roster.routes.js';
import metaRoutes from './routes/meta.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: '*' }));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Smart Roster Management API', timestamp: new Date().toISOString() });
});

// Mount Routes
app.use('/api/rosters', rosterRoutes);
app.use('/api/meta', metaRoutes);

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => {
    console.log(`[API Server] Running on http://localhost:${PORT}`);
  });
}

export default app;
