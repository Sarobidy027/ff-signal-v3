use crate::types::Candle;

#[derive(Clone, Debug)]
pub struct ReversalSignal {
    pub index: usize,
    pub reversal_direction: String, // "BULLISH_REVERSAL", "BEARISH_REVERSAL"
    pub price: f64,
    pub strength: f64,
}

/// Détection des signaux de retournement VSA
pub fn detect(candles: &[Candle]) -> Vec<ReversalSignal> {
    let mut reversals = Vec::new();
    if candles.len() < 15 { return reversals; }
    
    for i in 5..candles.len() - 5 {
        let prev_5 = &candles[i - 5..i];
        let curr = &candles[i];
        let next_5 = &candles[i + 1..(i + 6).min(candles.len())];
        
        if next_5.len() < 3 { continue; }
        
        let prev_high = prev_5.iter().map(|c| c.high).fold(f64::MIN, f64::max);
        let prev_low = prev_5.iter().map(|c| c.low).fold(f64::MAX, f64::min);
        let prev_trend = prev_5[4].close - prev_5[0].close;
        
        let range = curr.high - curr.low;
        if range <= 0.0 { continue; }
        
        let body = (curr.close - curr.open).abs();
        let upper_wick = curr.high - curr.close.max(curr.open);
        let lower_wick = curr.close.min(curr.open) - curr.low;
        
        // Retournement haussier dans une tendance baissière
        if prev_trend < 0.0 {
            // Stopping volume ou longue mèche basse avec clôture haute
            if lower_wick > body * 1.5 && curr.close > curr.open {
                let next_trend = next_5.last().unwrap().close - next_5[0].close;
                
                if next_trend > 0.0 {
                    reversals.push(ReversalSignal {
                        index: i,
                        reversal_direction: "BULLISH_REVERSAL".into(),
                        price: curr.low,
                        strength: 0.7,
                    });
                }
            }
        }
        
        // Retournement baissier dans une tendance haussière
        if prev_trend > 0.0 {
            if upper_wick > body * 1.5 && curr.close < curr.open {
                let next_trend = next_5.last().unwrap().close - next_5[0].close;
                
                if next_trend < 0.0 {
                    reversals.push(ReversalSignal {
                        index: i,
                        reversal_direction: "BEARISH_REVERSAL".into(),
                        price: curr.high,
                        strength: 0.7,
                    });
                }
            }
        }
    }
    
    reversals
}