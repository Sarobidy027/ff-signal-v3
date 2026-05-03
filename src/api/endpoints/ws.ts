import { FastifyRequest } from 'fastify';
import { WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { websocketManager } from '../../core/websocket_manager';
import { logger } from '../../utils/logger';
import { getSignalSummary } from '../../services/persistence_service';
import { getGlobalPerformance } from '../../services/persistence_service';

/**
 * Gestionnaire WebSocket
 * Établit une connexion temps réel avec le client
 */
export async function websocketHandler(
  socket: WebSocket,
  request: FastifyRequest
): Promise < void > {
  const clientId = uuidv4();
  
  logger.info(`🔌 Nouvelle connexion WebSocket: ${clientId}`);
  
  // Ajouter le client
  websocketManager.addClient(clientId, socket);
  
  // Envoyer les données initiales
  try {
    const summary = getSignalSummary();
    const performance = getGlobalPerformance();
    
    socket.send(JSON.stringify({
      type: 'initial_data',
      payload: {
        summary,
        performance,
      },
      timestamp: new Date().toISOString(),
    }));
  } catch (error) {
    logger.error('❌ Erreur envoi données initiales WebSocket:', error);
  }
  
  // Gérer les messages entrants
  socket.on('message', (data: Buffer) => {
    try {
      const message = JSON.parse(data.toString());
      
      switch (message.type) {
        case 'ping':
          socket.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
          break;
          
        case 'subscribe':
          // Le client peut s'abonner à des événements spécifiques
          logger.debug(`📡 Client ${clientId} s'abonne à: ${message.channels}`);
          break;
          
        default:
          logger.debug(`📨 Message inconnu du client ${clientId}: ${message.type}`);
      }
    } catch (error) {
      logger.error(`❌ Erreur parsing message WebSocket client ${clientId}:`, error);
    }
  });
  
  // Gérer les erreurs
  socket.on('error', (error) => {
    logger.error(`❌ Erreur WebSocket client ${clientId}:`, error);
  });
  
  // Gérer la fermeture
  socket.on('close', (code, reason) => {
    logger.info(`🔌 Connexion WebSocket fermée: ${clientId} (code: ${code})`);
  });
}