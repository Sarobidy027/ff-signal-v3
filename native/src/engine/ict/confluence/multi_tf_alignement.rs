use crate::types::Candle;

#[derive(Clone, Debug)]
pub struct TfAlignmentResult {
    pub direction: String,
    pub strength: f64,
}

/// Vérifie l'alignement multi-timeframe
/// Normalement on compare plusieurs timeframes, ici simplifié avec
/// des calculs de tendance sur différentes fenêtres de la même série
pub fn check(candles: &[Candle]) -> Option<TfAlignmentResult> {
    if candles.len() < 50 { return None; }
    
    // Simuler différents timeframes avec des SMA de périodes différentes
    let sma_short = calculate_sma(candles, 10);
    let sma_medium = calculate_sma(candles, 20);
    let sma_long = calculate_sma(candles, 50);
    
    let current_price = candles.last()?.close;
    
    // Alignement haussier : prix > SMA10 > SMA20 > SMA50
    if current_price > sma_short && sma_short > sma_medium && sma_medium > sma_long {
        let strength = calculate_alignment_strength(
            current_price, sma_short, sma_medium, sma_long, "BULLISH"
        );
        return Some(TfAlignmentResult {
            direction: "BULLISH".into(),
            strength,
        });
    }
    
    // Alignement baissier : prix < SMA10 < SMA20 < SMA50
    if current_price < sma_short && sma_short < sma_medium && sma_medium < sma_long {
        let strength = calculate_alignment_strength(
            current_price, sma_short, sma_medium, sma_long, "BEARISH"
        );
        return Some(TfAlignmentResult {
            direction: "BEARISH".into(),
            strength,
        });
    }
    
    None
}

fn calculate_sma(candles: &[Candle], period: usize) -> f64 {
    let len = candles.len();
    if len < period { return candles.last().map(|c| c.close).unwrap_or(0.0); }
    
    let sum: f64 = candles[len - period..].iter().map(|c| c.close).sum();
    sum / period as f64
}

fn calculate_alignment_strength(
    price: f64, sma_short: f64, sma_medium: f64, sma_long: f64, direction: &str
) -> f64 {
    let total_range = (price - sma_long).abs();
    if total_range <= 0.0 { return 0.5; }
    
    match direction {
        "BULLISH" => {
            let separation = (sma_short - sma_long) / total_range;
            separation.min(1.0).max(0.0)
        },
        "BEARISH" => {
            let separation = (sma_long - sma_short) / total_range;
            separation.min(1.0).max(0.0)
        },
        _ => 0.0,
    }
}