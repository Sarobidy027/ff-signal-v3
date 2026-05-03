import { FastifyInstance } from 'fastify';
import { WebSocket } from 'ws';
import { logger } from '../utils/logger';
import { WebSocketEvent, SignalActivatedEvent, SignalClosedEvent, PerformanceUpdateEvent, StatusUpdateEvent } from '../models/websocket_events';

/**
 * Gestionnaire de connexions WebSocket
 * Permet de broadcaster des événements à tous les clients connectés
 */
class WebSocketManager {
  private clients: Map < string, WebSocket > = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;
  
  constructor() {
    this.startHeartbeat();
  }
  
  /**
   * Ajoute un client WebSocket à la liste des connexions actives
   */
  addClient(clientId: string, ws: WebSocket): void {
    this.clients.set(clientId, ws);
    logger.info(`🔌 Client WebSocket connecté: ${clientId}. Total: ${this.clients.size}`);
    
    ws.on('close', () => {
      this.removeClient(clientId);
    });
    
    ws.on('error', (error) => {
      logger.error(`❌ Erreur WebSocket client ${clientId}:`, error);
      this.removeClient(clientId);
    });
    
    ws.on('pong', () => {
      // Le client est toujours vivant
    });
  }
  
  /**
   * Retire un client WebSocket de la liste
   */
  removeClient(clientId: string): void {
    this.clients.delete(clientId);
    logger.info(`🔌 Client WebSocket déconnecté: ${clientId}. Total: ${this.clients.size}`);
  }
  
  /**
   * Diffuse un événement à tous les clients connectés
   */
  broadcast(event: WebSocketEvent): void {
    const message = JSON.stringify(event);
    let sentCount = 0;
    
    this.clients.forEach((ws, clientId) => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(message);
          sentCount++;
        } catch (error) {
          logger.error(`❌ Erreur d'envoi WebSocket au client ${clientId}:`, error);
          this.removeClient(clientId);
        }
      } else if (ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
        this.removeClient(clientId);
      }
    });
    
    if (sentCount > 0) {
      logger.debug(`📡 Événement ${event.type} diffusé à ${sentCount} clients`);
    }
  }
  
  /**
   * Diffuse un événement de nouveau signal
   */
  broadcastSignalActivated(signal: SignalActivatedEvent['payload']): void {
    const event: SignalActivatedEvent = {
      type: 'signal_activated',
      payload: signal,
      timestamp: new Date().toISOString(),
    };
    this.broadcast(event);
  }
  
  /**
   * Diffuse un événement de clôture de signal
   */
  broadcastSignalClosed(signalId: string, result: string, pips: number): void {
    const event: SignalClosedEvent = {
      type: 'signal_closed',
      payload: {
        signalId,
        result,
        pips,
        closedAt: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    };
    this.broadcast(event);
  }
  
  /**
   * Diffuse une mise à jour des performances
   */
  broadcastPerformanceUpdate(performance: PerformanceUpdateEvent['payload']): void {
    const event: PerformanceUpdateEvent = {
      type: 'performance_update',
      payload: performance,
      timestamp: new Date().toISOString(),
    };
    this.broadcast(event);
  }
  
  /**
   * Diffuse un statut du système
   */
  broadcastStatusUpdate(status: StatusUpdateEvent['payload']): void {
    const event: StatusUpdateEvent = {
      type: 'status_update',
      payload: status,
      timestamp: new Date().toISOString(),
    };
    this.broadcast(event);
  }
  
  /**
   * Récupère le nombre de clients connectés
   */
  getClientCount(): number {
    return this.clients.size;
  }
  
  /**
   * Démarre le heartbeat pour maintenir les connexions actives
   */
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      this.clients.forEach((ws, clientId) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.ping();
        } else if (ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
          this.removeClient(clientId);
        }
      });
    }, 30000); // 30 secondes
    
    logger.info('💓 Heartbeat WebSocket démarré');
  }
  
  /**
   * Arrête le heartbeat
   */
  stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }
  
  /**
   * Ferme toutes les connexions
   */
  closeAll(): void {
    this.stopHeartbeat();
    this.clients.forEach((ws) => {
      ws.close(1000, 'Serveur en cours d\'arrêt');
    });
    this.clients.clear();
    logger.info('🔌 Toutes les connexions WebSocket fermées');
  }
}

// Singleton
export const websocketManager = new WebSocketManager();