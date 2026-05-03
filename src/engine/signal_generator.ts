import { getMarketProvider } from '../data/market_providers/provider_factory';
import { getActiveSymbols, getInstrumentConfig } from '../data/instruments';
import { checkNewsBlock } from '../data/news';
import { getConfig } from '../core/config';
import { logger } from '../utils/logger';
import { processNativeSignal, checkAndCloseSignals } from '../services/signal_service';
import { websocketManager } from '../core/websocket_manager';
import { NativeSignal } from '../models/signal';
import { nowMillis, nowSeconds, isKillzoneActive, getActiveKillzone } from '../utils/time_utils';

/**
 * Générateur de signaux
 * Récupère les données, appelle le module natif, traite les signaux
 */

let isRunning = false;
let lastAnalysisTime = 0;
let analysisCount = 0;

/**
 * Lance une analyse complète sur tous les instruments actifs
 */
export async function runAnalysis(): Promise<void> {
  if (isRunning) {
    logger.debug('⏭️ Analyse déjà en cours, ignorée');
    return;
  }

  isRunning = true;
  const startTime = nowMillis();

  try {
    const config = getConfig();
    const provider = await getMarketProvider();
    const activeSymbols = getActiveSymbols();

    logger.debug(`🔍 Début analyse sur ${activeSymbols.length} instruments`);

    // 1. Récupérer les prix actuels pour la clôture des signaux
    const quotes = await provider.getQuotes(activeSymbols);
    const currentPrices = new Map<string, number>();
    quotes.forEach((quote, symbol) => {
      currentPrices.set(symbol, quote.price);
    });

    // 2. Clôturer les signaux si les niveaux sont touchés
    await checkAndCloseSignals(currentPrices);

    // 3. Analyser chaque instrument
    for (const symbol of activeSymbols) {
      try {
        // Vérifier les news
        const newsCheck = await checkNewsBlock(symbol);

        if (newsCheck.isBlocked) {
          logger.info(`🚫 ${symbol} bloqué par news majeures jusqu'à ${new Date((newsCheck.blockedUntil || 0) * 1000).toISOString()}`);
          continue;
        }

        // Récupérer les bougies pour différentes périodes
        const candles5m = await provider.getCandles(symbol, '5m', 200);
        const candles15m = await provider.getCandles(symbol, '15m', 200);
        const candles1h = await provider.getCandles(symbol, '1h', 200);
        const candles4h = await provider.getCandles(symbol, '4h', 200);

        if (candles5m.length < 50) {
          logger.debug(`⚠️ Pas assez de bougies pour ${symbol} (${candles5m.length})`);
          continue;
        }

        // TODO: Appeler le module natif Rust pour l'analyse
        // Pour l'instant, on log l'activité
        const instrumentConfig = getInstrumentConfig(symbol);
        const killzoneActive = isKillzoneActive();
        const activeKillzone = getActiveKillzone();

        logger.debug(
          `📊 ${symbol}: ${candles5m.length} bougies 5m, ${candles15m.length} bougies 15m, ` +
          `${candles1h.length} bougies 1h, ${candles4h.length} bougies 4h, ` +
          `killzone: ${activeKillzone || 'inactive'}`
        );

        // En production, ici on appellerait le module natif :
        // const nativeSignals = nativeModule.analyzeInstrument(candles5m, config);
        // for (const signal of nativeSignals) {
        //   await processNativeSignal(signal);
        // }

      } catch (error) {
        logger.error(`❌ Erreur analyse ${symbol}:`, error);
      }
    }

    analysisCount++;
    lastAnalysisTime = nowMillis() - startTime;

    logger.info(
      `✅ Analyse #${analysisCount} terminée en ${lastAnalysisTime}ms ` +
      `(${activeSymbols.length} instruments analysés)`
    );

    // 4. Notifier le statut
    websocketManager.broadcastStatusUpdate({
      status: 'RUNNING',
      message: `Analyse #${analysisCount} terminée en ${lastAnalysisTime}ms`,
      nextAnalysisIn: config.analysisIntervalSeconds,
      activeSignals: 0, // Sera mis à jour par le service
      connectedClients: websocketManager.getClientCount(),
    });

  } catch (error) {
    logger.error('❌ Erreur lors de l\'analyse:', error);

    websocketManager.broadcastStatusUpdate({
      status: 'ERROR',
      message: `Erreur d'analyse: ${error}`,
      nextAnalysisIn: 0,
      activeSignals: 0,
      connectedClients: websocketManager.getClientCount(),
    });
  } finally {
    isRunning = false;
  }
}

/**
 * Récupère les statistiques du générateur
 */
export function getGeneratorStats() {
  return {
    isRunning,
    lastAnalysisTime,
    analysisCount,
    lastAnalysisTimestamp: lastAnalysisTime > 0 ? new Date().toISOString() : null,
  };
}