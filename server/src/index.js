import express from 'express';
import cors from 'cors';
import { api } from './routes/api.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ ok: true }));
app.use('/api', api);

// Centralized error handler so route handlers can stay terse.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`TripTrade API listening on http://localhost:${PORT}`);
});
