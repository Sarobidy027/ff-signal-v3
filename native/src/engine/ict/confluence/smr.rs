use crate::types::Candle;
use super::super::market_structure::StructureInfo;

#[derive(Clone, Debug)]
pub struct SmrResult {
    pub direction: String,
    pub strength: f64,
}

/// Smart Money Reversal (SMR)
/// Détecte les retournements de smart money basés sur la structure
pub fn detect(candles: &[Candle], structure: &StructureInfo) -> Option<SmrResult> {
    if structure.swings.len() < 3 { return None; }
    if candles.len() < 10 { return None; }
    
    let last_swings = &structure.swings[structure.swings.len() - 3..];
    
    // SMR haussier : Higher Low après Higher High, puis Lower High ?
    // Pattern classique de retournement SMC/ICT
    if last_swings.len() >= 3 {
        let s1 = &last_swings[0];
        let s2 = &last_swings[1];
        let s3 = &last_swings[2];
        
        // SMR Bearish : Lower High, Lower Low, Higher High (piège haussier)
        if s2.price < s1.price && s3.price > s2.price && s3.is_high {
            let strength = calculate_smr_strength(candles, "BEARISH");
            return Some(SmrResult {
                direction: "BEARISH".into(),
                strength,
            });
        }
        
        // SMR Bullish : Higher High, Higher Low, Lower Low (piège baissier)
        if s2.price > s1.price && s3.price < s2.price && !s3.is_high {
            let strength = calculate_smr_strength(candles, "BULLISH");
            return Some(SmrResult {
                direction: "BULLISH".into(),
                strength,
            });
        }
    }
    
    None
}

fn calculate_smr_strength(candles: &[Candle], direction: &str) -> f64 {
    if candles.len() < 5 { return 0.5; }
    
    let last_candle = &candles[candles.len() - 1];
    let prev_candle = &candles[candles.len() - 2];
    let body = (last_candle.close - last_candle.open).abs();
    let range = last_candle.high - last_candle.low;
    
    if range <= 0.0 { return 0.5; }
    
    // Force basée sur le ratio corps/range et la direction
    let body_ratio = body / range;
    
    match direction {
        "BULLISH" => {
            if last_candle.close > last_candle.open {
                body_ratio.min(1.0)
            } else {
                body_ratio.min(1.0) * 0.7
            }
        },
        "BEARISH" => {
            if last_candle.close < last_candle.open {
                body_ratio.min(1.0)
            } else {
                body_ratio.min(1.0) * 0.7
            }
        },
        _ => 0.5,
    }
}