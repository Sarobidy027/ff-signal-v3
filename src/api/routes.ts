import { FastifyInstance } from 'fastify';
import { authMiddleware } from './dependencies';
import { loginHandler } from './endpoints/auth';
import { getSignalsHandler, getSignalByIdHandler } from './endpoints/signals';
import { getPerformanceHandler, getHeatmapHandler } from './endpoints/performance';
import { websocketHandler } from './endpoints/ws';

/**
 * Enregistre toutes les routes de l'API
 */
export async function registerRoutes(app: FastifyInstance): Promise < void > {
  // ============================================================
  // AUTH
  // ============================================================
  app.post('/api/auth/login', {
    config: {
      rateLimit: {
        max: 5,
        timeWindow: '1 minute',
      },
    },
  }, loginHandler);
  
  // ============================================================
  // SIGNALS (protégé par JWT)
  // ============================================================
  app.get('/api/signals', {
    preHandler: [authMiddleware],
  }, getSignalsHandler);
  
  app.get('/api/signals/:id', {
    preHandler: [authMiddleware],
  }, getSignalByIdHandler);
  
  // ============================================================
  // PERFORMANCE (protégé par JWT)
  // ============================================================
  app.get('/api/performance', {
    preHandler: [authMiddleware],
  }, getPerformanceHandler);
  
  app.get('/api/performance/heatmap', {
    preHandler: [authMiddleware],
  }, getHeatmapHandler);
  
  // ============================================================
  // WEBSOCKET
  // ============================================================
  app.get('/ws', { websocket: true }, websocketHandler);
  
  // ============================================================
  // HEALTH (public)
  // ============================================================
  app.get('/health', async () => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: '1.0.0',
    };
  });
}