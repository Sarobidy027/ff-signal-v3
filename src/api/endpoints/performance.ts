import { FastifyRequest, FastifyReply } from 'fastify';
import { getPerformance, getGlobalPerformance, getInstrumentHeatmap } from '../../services/persistence_service';
import { validateInput, performanceQuerySchema } from '../../utils/validation_utils';
import { PerformanceQuery } from '../../models/performance';
import { logger } from '../../utils/logger';

/**
 * GET /api/performance
 * Récupère les métriques de performance
 */
export async function getPerformanceHandler(
  request: FastifyRequest,
  reply: FastifyReply
): Promise < void > {
  try {
    const query = request.query as any;
    
    // Si pas de paramètres, retourner les performances globales
    if (!query.startDate && !query.endDate && !query.instrument) {
      const globalPerf = getGlobalPerformance();
      reply.status(200).send({
        success: true,
        data: globalPerf,
      });
      return;
    }
    
    // Valider les paramètres
    const perfQuery: PerformanceQuery = validateInput(performanceQuerySchema, query);
    const performances = getPerformance(perfQuery);
    
    reply.status(200).send({
      success: true,
      data: performances,
      count: performances.length,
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
    
    logger.error('❌ Erreur getPerformance:', error);
    reply.status(500).send({
      error: 'INTERNAL_ERROR',
      message: 'Erreur lors de la récupération des performances',
    });
  }
}

/**
 * GET /api/performance/heatmap
 * Récupère la heatmap par instrument
 */
export async function getHeatmapHandler(
  request: FastifyRequest,
  reply: FastifyReply
): Promise < void > {
  try {
    const heatmap = getInstrumentHeatmap();
    
    reply.status(200).send({
      success: true,
      data: heatmap,
    });
  } catch (error) {
    logger.error('❌ Erreur getHeatmap:', error);
    reply.status(500).send({
      error: 'INTERNAL_ERROR',
      message: 'Erreur lors de la récupération de la heatmap',
    });
  }
}