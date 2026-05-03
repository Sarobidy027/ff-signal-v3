import { FastifyRequest, FastifyReply } from 'fastify';
import { verifyPin, generateToken } from '../../core/security';
import { logger } from '../../utils/logger';
import { loginRateLimiter } from '../rate_limiter';

/**
 * POST /api/auth/login
 * Authentifie l'utilisateur avec son PIN
 */
export async function loginHandler(
  request: FastifyRequest < { Body: { pin: string } } > ,
  reply: FastifyReply
): Promise < void > {
  try {
    // Appliquer le rate limiting spécifique au login
    await loginRateLimiter(request, reply);
    if (reply.sent) return;
    
    const { pin } = request.body as { pin: string };
    
    if (!pin) {
      reply.status(400).send({
        error: 'BAD_REQUEST',
        message: 'Le PIN est requis',
      });
      return;
    }
    
    // Vérifier le PIN
    if (!verifyPin(pin)) {
      logger.warn(`❌ Tentative de connexion avec PIN invalide depuis ${request.ip}`);
      reply.status(401).send({
        error: 'INVALID_PIN',
        message: 'PIN incorrect',
      });
      return;
    }
    
    // Générer le token JWT
    const token = generateToken(request.server, pin);
    
    logger.info(`✅ Connexion réussie depuis ${request.ip}`);
    
    reply.status(200).send({
      success: true,
      token,
      expiresIn: '24h',
      message: 'Authentification réussie',
    });
  } catch (error) {
    logger.error('❌ Erreur login:', error);
    reply.status(500).send({
      error: 'INTERNAL_ERROR',
      message: 'Erreur lors de l\'authentification',
    });
  }
}