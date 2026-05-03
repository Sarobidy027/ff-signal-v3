import { FastifyRequest, FastifyReply } from 'fastify';

/**
 * Middleware d'authentification par JWT
 */
export async function authMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
): Promise < void > {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.status(401).send({
      error: 'UNAUTHORIZED',
      message: 'Token JWT invalide ou expiré. Veuillez vous reconnecter.',
    });
  }
}

/**
 * Gestionnaire d'erreurs global
 */
export function errorHandler(
  error: Error,
  request: FastifyRequest,
  reply: FastifyReply
): void {
  const statusCode = (error as any).statusCode || 500;
  
  const errorResponse = {
    error: error.name || 'INTERNAL_ERROR',
    message: error.message || 'Une erreur est survenue',
    statusCode,
    path: request.url,
    timestamp: new Date().toISOString(),
  };
  
  if (statusCode === 500) {
    console.error('❌ Erreur 500:', error);
  }
  
  reply.status(statusCode).send(errorResponse);
}

/**
 * Middleware de logging des requêtes
 */
export async function requestLogger(request: FastifyRequest, reply: FastifyReply): Promise < void > {
  const start = Date.now();
  
  reply.header('X-Request-Id', crypto.randomUUID());
  
  // Log après la réponse
  // Note : Fastify ne supporte pas onSend comme Express, on log dans le handler
}