import { buildApp } from './app';
import { initializeDatabase } from './core/database';
import { initializeCache } from './services/cache_service';
import { startScheduler } from './engine/signal_scheduler';
import { logger } from './utils/logger';
import { getConfig } from './core/config';

async function main() {
  const config = getConfig();
  
  logger.info('🚀 Démarrage de FF SIGNALS MINI Backend');
  logger.info(`📡 Port: ${config.port}`);
  logger.info(`🔌 Data Provider: ${config.dataProvider}`);
  logger.info(`📊 Intervalle d'analyse: ${config.analysisIntervalSeconds}s`);
  
  // 1. Initialiser la base de données
  logger.info('🗄️ Initialisation de la base de données...');
  await initializeDatabase();
  logger.info('✅ Base de données prête');
  
  // 2. Initialiser le cache
  logger.info('💾 Initialisation du cache...');
  initializeCache();
  logger.info('✅ Cache prêt');
  
  // 3. Construire l'application Fastify
  const app = await buildApp();
  
  // 4. Démarrer le scheduler de signaux
  logger.info('⏰ Démarrage du scheduler...');
  startScheduler();
  logger.info('✅ Scheduler démarré');
  
  // 5. Démarrer le serveur HTTP
  try {
    await app.listen({
      port: config.port,
      host: '0.0.0.0',
    });
    logger.info(`🌐 Serveur HTTP démarré sur le port ${config.port}`);
  } catch (err) {
    logger.error('❌ Erreur au démarrage du serveur:', err);
    process.exit(1);
  }
  
  // Gestion des signaux d'arrêt
  const gracefulShutdown = async (signal: string) => {
    logger.info(`🛑 Signal ${signal} reçu, arrêt gracieux...`);
    await app.close();
    process.exit(0);
  };
  
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

main().catch((err) => {
  console.error('❌ Erreur fatale au démarrage:', err);
  process.exit(1);
});