import express from 'express';
import cors from 'cors';
import { documentsRouter } from './routes/documents';
import { errorHandlingMiddleware, ErrorFactory, createErrorResponse } from '../utils/errorHandler';

const app = express();

// CORS middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// JSON parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/documents', documentsRouter);

// Centralized error handling middleware
app.use(errorHandlingMiddleware);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    code: 'ENDPOINT_NOT_FOUND',
    path: req.path,
    method: req.method
  });
});

export { app };