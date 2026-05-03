import axios from 'axios';
import { getConfig } from '../core/config';
import { cacheGet, cacheSet } from '../services/cache_service';
import { logger } from '../utils/logger';

/**
 * Événement économique (news)
 */
export interface EconomicEvent {
  id: string;
  time: number;           // timestamp en secondes
  currency: string;
  eventName: string;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  actual: number | null;
  forecast: number | null;
  previous: number | null;
}

/**
 * Résultat de la vérification des news
 */
export interface NewsCheckResult {
  isBlocked: boolean;
  blockedUntil: number | null;
  highImpactEvents: EconomicEvent[];
  affectedCurrencies: string[];
}

/**
 * Vérifie si un instrument est bloqué par des news majeures
 * Logique métier : blocage si une news majeure est prévue dans les 2 heures
 */
export async function checkNewsBlock(instrument: string): Promise<NewsCheckResult> {
  const cacheKey = `news:${instrument}`;
  const cached = cacheGet<NewsCheckResult>(cacheKey);
  if (cached) return cached;

  const result: NewsCheckResult = {
    isBlocked: false,
    blockedUntil: null,
    highImpactEvents: [],
    affectedCurrencies: [],
  };

  try {
    // Extraire les devises de l'instrument
    const currencies = instrument.split('/');
    if (currencies.length !== 2) return result;

    const events = await getEconomicEvents();
    const now = Math.floor(Date.now() / 1000);
    const twoHoursInSeconds = 2 * 60 * 60;

    // Filtrer les événements à fort impact dans les 2 prochaines heures
    const highImpactEvents = events.filter((event) => {
      const isRelevantCurrency = currencies.includes(event.currency);
      const isHighImpact = event.impact === 'HIGH';
      const isWithinWindow =
        event.time >= now - 300 && // 5 min de tolérance avant
        event.time <= now + twoHoursInSeconds;

      return isRelevantCurrency && isHighImpact && isWithinWindow;
    });

    if (highImpactEvents.length > 0) {
      result.isBlocked = true;
      result.highImpactEvents = highImpactEvents;
      result.affectedCurrencies = currencies.filter((c) =>
        highImpactEvents.some((e) => e.currency === c)
      );

      // Déterminer jusqu'à quand le blocage est effectif
      const maxTime = Math.max(...highImpactEvents.map((e) => e.time));
      result.blockedUntil = maxTime + 300; // 5 min après la dernière news
    }

    cacheSet(cacheKey, result, 60); // Cache 60 secondes
    return result;
  } catch (error) {
    logger.error(`❌ Erreur vérification news (${instrument}):`, error);
    return result;
  }
}

/**
 * Récupère les événements économiques depuis l'API
 * Dans cette version, on simule les données (à remplacer par une vraie API)
 */
async function getEconomicEvents(): Promise<EconomicEvent[]> {
  const cacheKey = 'economic_events';
  const cached = cacheGet<EconomicEvent[]>(cacheKey);
  if (cached) return cached;

  // Simulation de données (à remplacer par l'appel API réel)
  // Dans la version finale, on utiliserait ForexFactory API ou équivalent
  const now = Math.floor(Date.now() / 1000);
  const events: EconomicEvent[] = [
    // Événements simulés pour démonstration
    // Dans la vraie version, ces données viendraient de l'API
  ];

  cacheSet(cacheKey, events, 300); // Cache 5 minutes
  return events;
}

/**
 * Vérifie si des news majeures sont prévues pour un ensemble d'instruments
 */
export async function checkMultipleInstruments(
  instruments: string[]
): Promise<Map<string, NewsCheckResult>> {
  const results = new Map<string, NewsCheckResult>();
  const promises = instruments.map(async (instrument) => {
    const result = await checkNewsBlock(instrument);
    results.set(instrument, result);
  });

  await Promise.allSettled(promises);
  return results;
}