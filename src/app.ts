import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyJwt from '@fastify/jwt';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifyWebsocket from '@fastify/websocket';

import { getConfig } from './core/config';
import { registerRoutes } from './api/routes';
import { websocketManager } from './core/websocket_manager';
import { errorHandler } from './api/dependencies';
import { logger } from './utils/logger';

export async function buildApp() {
  const config = getConfig();
  
  const app = Fastify({
    logger: false,
    trustProxy: true,
  });
  
  // CORS
  await app.register(fastifyCors, {
    origin: config.corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });
  
  // JWT
  await app.register(fastifyJwt, {
    secret: config.jwtSecret,
    sign: {
      expiresIn: config.jwtExpiry,
    },
  });
  
  // Rate Limiting
  await app.register(fastifyRateLimit, {
    max: 100,
    timeWindow: '1 minute',
    keyGenerator: (request) => {
      return request.ip;
    },
  });
  
  // WebSocket
  await app.register(fastifyWebsocket);
  
  // Gestionnaire d'erreurs global
  app.setErrorHandler(errorHandler);
  
  // Enregistrer les routes
  await registerRoutes(app);
  
  // Health check
  app.get('/health', async () => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: '1.0.0',
    };
  });
  
  return app;
}