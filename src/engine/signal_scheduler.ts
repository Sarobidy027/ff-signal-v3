import { getConfig } from '../core/config';
import { logger } from '../utils/logger';
import { runAnalysis } from './signal_generator';
import { calculateDailyPerformance } from '../services/persistence_service';
import { today } from '../utils/time_utils';

let schedulerInterval: NodeJS.Timeout | null = null;
let dailyTaskInterval: NodeJS.Timeout | null = null;

/**
 * Démarre le scheduler de génération de signaux
 */
export function startScheduler(): void {
  const config = getConfig();
  
  // Analyse périodique
  const intervalMs = config.analysisIntervalSeconds * 1000;
  
  logger.info(`⏰ Scheduler configuré avec intervalle de ${config.analysisIntervalSeconds}s`);
  
  // Première analyse immédiate
  runAnalysis().catch((err) => {
    logger.error('❌ Erreur première analyse:', err);
  });
  
  // Analyses suivantes
  schedulerInterval = setInterval(() => {
    runAnalysis().catch((err) => {
      logger.error('❌ Erreur analyse programmée:', err);
    });
  }, intervalMs);
  
  // Tâches quotidiennes (calcul des performances, nettoyage)
  dailyTaskInterval = setInterval(() => {
    runDailyTasks().catch((err) => {
      logger.error('❌ Erreur tâches quotidiennes:', err);
    });
  }, 60 * 60 * 1000); // Toutes les heures
  
  logger.info('✅ Scheduler démarré');
}

/**
 * Arrête le scheduler
 */
export function stopScheduler(): void {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
  
  if (dailyTaskInterval) {
    clearInterval(dailyTaskInterval);
    dailyTaskInterval = null;
  }
  
  logger.info('🛑 Scheduler arrêté');
}

/**
 * Tâches quotidiennes de maintenance
 */
async function runDailyTasks(): Promise < void > {
  try {
    // Calculer les performances du jour
    const currentDate = today();
    const performance = calculateDailyPerformance(currentDate);
    
    logger.info(
      `📊 Performance ${currentDate}: ` +
      `${performance.totalSignals} signaux, ${performance.winRate}% win rate, ` +
      `${performance.netPips} pips nets`
    );
    
    // Nettoyer les vieux logs (optionnel)
    // cleanupOldLogs();
    
  } catch (error) {
    logger.error('❌ Erreur tâches quotidiennes:', error);
  }
}

/**
 * Force une analyse immédiate
 */
export async function forceAnalysis(): Promise < void > {
  logger.info('🔧 Analyse forcée demandée');
  await runAnalysis();
}

/**
 * Récupère l'état du scheduler
 */
export function getSchedulerStatus() {
  return {
    isRunning: schedulerInterval !== null,
    nextAnalysisIn: schedulerInterval ? getConfig().analysisIntervalSeconds : 0,
    dailyTaskRunning: dailyTaskInterval !== null,
  };
}