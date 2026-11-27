import cors from 'cors';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import swaggerUi from 'swagger-ui-express';
import appointmentRoutes from './routes/appointmentRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import openapi from './config/openapi.js';

export const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));
app.get('/api-docs.json', (_request, response) => response.json(openapi));

app.get('/', (_request, response) => {
  return response.status(200).json({
    message: 'AgendaPro API',
    version: '1.0.0',
  });
});

app.get('/health', (_request, response) => {
  return response.status(200).json({ message: 'API está funcionando.' });
});

app.use('/categories', categoryRoutes);
app.use('/services', serviceRoutes);
app.use('/appointments', appointmentRoutes);

app.use((_request, response) => {
  return response.status(404).json({
    success: false,
    message: 'Rota não encontrada.',
  });
});

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  const status = typeof error === 'object' && error !== null && 'status' in error
    && typeof (error as { status: unknown }).status === 'number'
    ? (error as { status: number }).status
    : 500;
  return response.status(status).json({
    success: false,
    message: status === 400 ? 'JSON inválido na requisição.' : 'Erro interno do servidor.',
  });
});
