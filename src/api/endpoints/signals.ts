import { FastifyRequest, FastifyReply } from 'fastify';
import { getSignals, getSignalById } from '../../services/persistence_service';
import { validateInput, signalQuerySchema } from '../../utils/validation_utils';
import { SignalFilters } from '../../models/signal';
import { logger } from '../../utils/logger';

/**
 * GET /api/signals
 * Récupère la liste des signaux avec filtres optionnels
 */
export async function getSignalsHandler(
  request: FastifyRequest,
  reply: FastifyReply
): Promise < void > {
  try {
    const query = request.query as any;
    
    // Valider les paramètres de requête
    const filters: SignalFilters = validateInput(signalQuerySchema, {
      status: query.status,
      type: query.type,
      instrument: query.instrument,
      limit: query.limit || '50',
      offset: query.offset || '0',
      sort: query.sort || 'activated_at',
      order: query.order || 'desc',
    });
    
    const { signals, total } = getSignals(filters);
    
    reply.status(200).send({
      success: true,
      data: signals,
      pagination: {
        total,
        limit: filters.limit,
        offset: filters.offset,
        hasMore: filters.offset + filters.limit < total,
      },
    });
  } catch (error: any) {
    if (error.name === 'ValidationError') {
      reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: error.message,
        details: error.errors,
      });
      return;
    }
    
    logger.error('❌ Erreur getSignals:', error);
    reply.status(500).send({
      error: 'INTERNAL_ERROR',
      message: 'Erreur lors de la récupération des signaux',
    });
  }
}

/**
 * GET /api/signals/:id
 * Récupère un signal spécifique par son ID
 */
export async function getSignalByIdHandler(
  request: FastifyRequest < { Params: { id: string } } > ,
  reply: FastifyReply
): Promise < void > {
  try {
    const { id } = request.params;
    const signal = getSignalById(id);
    
    if (!signal) {
      reply.status(404).send({
        error: 'NOT_FOUND',
        message: `Signal ${id} introuvable`,
      });
      return;
    }
    
    reply.status(200).send({
      success: true,
      data: signal,
    });
  } catch (error) {
    logger.error('❌ Erreur getSignalById:', error);
    reply.status(500).send({
      error: 'INTERNAL_ERROR',
      message: 'Erreur lors de la récupération du signal',
    });
  }
}