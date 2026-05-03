import { MarketDataProvider } from './base_provider';
import { YahooFinanceProvider } from './yahoo_finance';
import { AlphaVantageProvider } from './alpha_vantage';
import { ForexProvider } from './forex_provider';
import { getConfig } from '../../core/config';
import { logger } from '../../utils/logger';

let activeProvider: MarketDataProvider | null = null;

/**
 * Factory pour obtenir le fournisseur de données de marché configuré
 * avec fallback automatique en cas d'indisponibilité
 */
export async function getMarketProvider(): Promise < MarketDataProvider > {
  if (activeProvider) {
    return activeProvider;
  }
  
  const config = getConfig();
  
  // Essayer le provider configuré
  const primaryProviders: MarketDataProvider[] = [];
  
  switch (config.dataProvider) {
    case 'yahoo':
      primaryProviders.push(new YahooFinanceProvider());
      break;
    case 'alpha_vantage':
      primaryProviders.push(new AlphaVantageProvider());
      break;
  }
  
  // Ajouter les fallbacks
  primaryProviders.push(new ForexProvider());
  
  // Tester chaque provider
  for (const provider of primaryProviders) {
    const isAvailable = await provider.isAvailable();
    if (isAvailable) {
      activeProvider = provider;
      logger.info(`✅ Provider de marché actif: ${provider.name}`);
      return provider;
    } else {
      logger.warn(`⚠️ Provider ${provider.name} indisponible`);
    }
  }
  
  // Fallback ultime : utiliser le provider forex (même si pas idéal)
  logger.error('❌ Aucun provider disponible, utilisation du provider forex par défaut');
  activeProvider = new ForexProvider();
  return activeProvider;
}

/**
 * Réinitialise le provider (pour les tests ou changement de config)
 */
export function resetProvider(): void {
  activeProvider = null;
}