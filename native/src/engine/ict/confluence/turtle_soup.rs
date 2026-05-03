use crate::types::Candle;
use super::super::market_structure::StructureInfo;

#[derive(Clone, Debug)]
pub struct TurtleSoupResult {
    pub direction: String,
    pub strength: f64,
}

/// Turtle Soup : fausse cassure d'un niveau clé suivie d'un retournement rapide
pub fn detect(candles: &[Candle], structure: &StructureInfo) -> Option<TurtleSoupResult> {
    if candles.len() < 10 { return None; }
    if structure.swings.len() < 2 { return None; }
    
    let last_swing = structure.swings.last()?;
    let current_candle = candles.last()?;
    let prev_candle = &candles[candles.len() - 2];
    
    // Turtle Soup haussier : fausse cassure sous un low suivi d'une clôture au-dessus
    if !last_swing.is_high {
        let swing_low = last_swing.price;
        
        // Le prix est passé sous le swing low
        if current_candle.low < swing_low * 0.999 {
            // Mais clôture au-dessus = rejet
            if current_candle.close > swing_low {
                let wick_size = swing_low - current_candle.low;
                let body_size = (current_candle.close - current_candle.open).abs();
                let strength = (wick_size / body_size.max(wick_size)).min(1.0);
                
                return Some(TurtleSoupResult {
                    direction: "BULLISH".into(),
                    strength: strength * 0.8, // pénalité car pattern risqué
                });
            }
        }
    }
    
    // Turtle Soup baissier : fausse cassure au-dessus d'un high suivi d'une clôture en-dessous
    if last_swing.is_high {
        let swing_high = last_swing.price;
        
        if current_candle.high > swing_high * 1.001 {
            if current_candle.close < swing_high {
                let wick_size = current_candle.high - swing_high;
                let body_size = (current_candle.close - current_candle.open).abs();
                let strength = (wick_size / body_size.max(wick_size)).min(1.0);
                
                return Some(TurtleSoupResult {
                    direction: "BEARISH".into(),
                    strength: strength * 0.8,
                });
            }
        }
    }
    
    None
}