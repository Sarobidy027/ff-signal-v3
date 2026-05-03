import axios from 'axios';
import { MarketDataProvider, Candle, normalizeSymbol } from './base_provider';
import { getConfig } from '../../core/config';
import { cacheGet, cacheSet } from '../../services/cache_service';
import { logger } from '../../utils/logger';

/**
 * Provider Forex générique pour les paires de devises
 * Utilise l'API gratuite exchangerate.host (ou similaire)
 */
export class ForexProvider implements MarketDataProvider {
  name = 'forex';
  private baseUrl = 'https://api.exchangerate.host';

  async getCandles(
    symbol: string,
    interval: string = '5m',
    limit: number = 100
  ): Promise<Candle[]> {
    const cacheKey = `fx_candles:${symbol}:${interval}:${limit}`;
    const cached = cacheGet<Candle[]>(cacheKey);
    if (cached) return cached;

    try {
      const [base, quote] = symbol.split('/');
      if (!base || !quote) return [];

      // exchangerate.host ne fournit pas de vraies bougies forex
      // On utilise les taux de change historiques pour construire des bougies approximatives
      const response = await axios.get(`${this.baseUrl}/timeseries`, {
        params: {
          start_date: this.getStartDate(limit),
          end_date: new Date().toISOString().split('T')[0],
          base: base,
          symbols: quote,
        },
        timeout: 10000,
      });

      const rates = response.data?.rates || {};
      const entries = Object.entries(rates).slice(-limit);

      const candles: Candle[] = [];
      for (let i = 0; i < entries.length; i++) {
        const [date, rateData] = entries[i] as [string, any];
        const rate = rateData[quote] || 0;

        candles.push({
          time: Math.floor(new Date(date + 'T12:00:00Z').getTime() / 1000),
          open: rate,
          high: rate * 1.001,
          low: rate * 0.999,
          close: rate,
          volume: 1000,
        });
      }

      cacheSet(cacheKey, candles, 3600);
      return candles;
    } catch (error) {
      logger.error(`❌ Erreur ForexProvider getCandles (${symbol}):`, error);
      return [];
    }
  }

  async getQuote(symbol: string): Promise<{
    symbol: string;
    price: number;
    bid: number;
    ask: number;
    timestamp: number;
  }> {
    const cacheKey = `fx_quote:${symbol}`;
    const cached = cacheGet<any>(cacheKey);
    if (cached) return cached;

    try {
      const [base, quote] = symbol.split('/');
      if (!base || !quote) {
        return {
          symbol,
          price: 0,
          bid: 0,
          ask: 0,
          timestamp: Math.floor(Date.now() / 1000),
        };
      }

      const response = await axios.get(`${this.baseUrl}/latest`, {
        params: {
          base: base,
          symbols: quote,
        },
        timeout: 5000,
      });

      const rate = response.data?.rates?.[quote] || 0;
      const spread = 0.0001;

      const result = {
        symbol,
        price: rate,
        bid: rate - spread,
        ask: rate + spread,
        timestamp: Math.floor(Date.now() / 1000),
      };

      cacheSet(cacheKey, result, 10);
      return result;
    } catch (error) {
      logger.error(`❌ Erreur ForexProvider getQuote (${symbol}):`, error);
      return {
        symbol,
        price: 0,
        bid: 0,
        ask: 0,
        timestamp: Math.floor(Date.now() / 1000),
      };
    }
  }

  async getQuotes(symbols: string[]): Promise<
    Map<string, { price: number; bid: number; ask: number; timestamp: number }>
  > {
    const quotes = new Map();
    const promises = symbols.map(async (symbol) => {
      const quote = await this.getQuote(symbol);
      quotes.set(symbol, {
        price: quote.price,
        bid: quote.bid,
        ask: quote.ask,
        timestamp: quote.timestamp,
      });
    });

    await Promise.allSettled(promises);
    return quotes;
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseUrl}/latest`, {
        params: { base: 'EUR', symbols: 'USD' },
        timeout: 5000,
      });
      return response.status === 200 && response.data?.rates?.USD > 0;
    } catch {
      return false;
    }
  }

  private getStartDate(limit: number): string {
    const date = new Date();
    date.setDate(date.getDate() - Math.ceil(limit / 24));
    return date.toISOString().split('T')[0];
  }
}