import { Candle } from '../../models/signal';

/**
 * Interface générique pour tous les fournisseurs de données de marché
 */
export interface MarketDataProvider {
  /** Nom du fournisseur */
  name: string;
  
  /** Récupère les bougies (candlesticks) pour un instrument */
  getCandles(
    symbol: string,
    interval: string,
    limit: number
  ): Promise < Candle[] > ;
  
  /** Récupère le prix actuel (quote) pour un instrument */
  getQuote(symbol: string): Promise < {
    symbol: string;
    price: number;
    bid: number;
    ask: number;
    timestamp: number;
  } > ;
  
  /** Récupère les prix actuels pour plusieurs instruments */
  getQuotes(symbols: string[]): Promise <
    Map <
    string,
  {
    price: number;
    bid: number;
    ask: number;
    timestamp: number;
  } >
  >
  ;
  
  /** Vérifie si le fournisseur est disponible */
  isAvailable(): Promise < boolean > ;
}

/**
 * Interface Candle partagée pour les providers
 */
export interface Candle {
  time: number; // timestamp en secondes
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/**
 * Convertit un symbole au format du fournisseur
 */
export function normalizeSymbol(symbol: string, provider: string): string {
  switch (provider) {
    case 'yahoo':
      // Yahoo Finance utilise le format avec =X pour les forex
      if (['EUR/USD', 'GBP/USD', 'AUD/USD', 'NZD/USD', 'EUR/GBP', 'EUR/JPY', 'EUR/CHF', 'GBP/JPY', 'AUD/NZD'].includes(symbol)) {
        return symbol.replace('/', '') + '=X';
      }
      // Pour les crypto, Yahoo utilise le format XXX-USD
      if (['BTC/USD', 'ETH/USD', 'XRP/USD', 'LTC/USD'].includes(symbol)) {
        return symbol.replace('/', '-');
      }
      return symbol;
    case 'alpha_vantage':
      return symbol.replace('/', '');
    default:
      return symbol;
  }
}