import NodeCache from 'node-cache';
import { getConfig } from '../core/config';
import { logger } from '../utils/logger';

let cache: NodeCache | null = null;

/**
 * Initialise le cache en mémoire
 */
export function initializeCache(): void {
  const config = getConfig();
  
  cache = new NodeCache({
    stdTTL: config.cacheTtlSeconds,
    checkperiod: Math.floor(config.cacheTtlSeconds * 0.2),
    useClones: false,
  });
  
  // Écouter les événements du cache
  cache.on('expired', (key: string) => {
    logger.debug(`🗑️ Cache expiré: ${key}`);
  });
  
  cache.on('del', (key: string) => {
    logger.debug(`🗑️ Cache supprimé: ${key}`);
  });
  
  cache.on('flush', () => {
    logger.debug('🗑️ Cache vidé');
  });
  
  logger.info(`💾 Cache initialisé avec TTL de ${config.cacheTtlSeconds}s`);
}

/**
 * Récupère l'instance du cache
 */
function getCache(): NodeCache {
  if (!cache) {
    throw new Error('Cache non initialisé. Appeler initializeCache() d\'abord.');
  }
  return cache;
}

/**
 * Récupère une valeur du cache
 */
export function cacheGet < T > (key: string): T | undefined {
  try {
    return getCache().get < T > (key);
  } catch (error) {
    logger.error(`❌ Erreur lecture cache (${key}):`, error);
    return undefined;
  }
}

/**
 * Stocke une valeur dans le cache
 */
export function cacheSet < T > (key: string, value: T, ttl ? : number): void {
  try {
    if (ttl) {
      getCache().set(key, value, ttl);
    } else {
      getCache().set(key, value);
    }
  } catch (error) {
    logger.error(`❌ Erreur écriture cache (${key}):`, error);
  }
}

/**
 * Supprime une valeur du cache
 */
export function cacheDel(key: string): void {
  try {
    getCache().del(key);
  } catch (error) {
    logger.error(`❌ Erreur suppression cache (${key}):`, error);
  }
}

/**
 * Vérifie si une clé existe dans le cache
 */
export function cacheHas(key: string): boolean {
  try {
    return getCache().has(key);
  } catch (error) {
    return false;
  }
}

/**
 * Récupère ou calcule et stocke une valeur
 */
export function cacheGetOrSet < T > (key: string, factory: () => T, ttl ? : number): T {
  const cached = cacheGet < T > (key);
  if (cached !== undefined) {
    return cached;
  }
  
  const value = factory();
  cacheSet(key, value, ttl);
  return value;
}

/**
 * Vide complètement le cache
 */
export function cacheFlush(): void {
  try {
    getCache().flushAll();
  } catch (error) {
    logger.error('❌ Erreur vidage cache:', error);
  }
}

/**
 * Retourne les statistiques du cache
 */
export function cacheStats(): { keys: number;hits: number;misses: number } {
  try {
    const c = getCache();
    return {
      keys: c.keys().length,
      hits: c.getStats().hits,
      misses: c.getStats().misses,
    };
  } catch {
    return { keys: 0, hits: 0, misses: 0 };
  }
}