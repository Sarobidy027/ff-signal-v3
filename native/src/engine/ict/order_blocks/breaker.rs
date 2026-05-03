use crate::types::Candle;
use super::OrderBlock;

/// Un Breaker Block est un ancien Order Block qui a été cassé puis retesté
/// Il se forme quand le prix traverse un OB puis revient le toucher
pub fn find_breakers(candles: &[Candle], base_obs: &[OrderBlock]) -> Vec<OrderBlock> {
    let mut breakers = Vec::new();
    if candles.len() < 5 { return breakers; }
    
    for ob in base_obs.iter().filter(|o| o.ob_type == "BASE") {
        // Vérifier si le prix a cassé cet OB (passé au-dessus pour un OB haussier, ou en-dessous pour un OB baissier)
        let ob_high = ob.high;
        let ob_low = ob.low;
        
        // Chercher une bougie qui casse l'OB
        for i in (ob.index + 1)..candles.len() {
            let curr_candle = &candles[i];
            let prev_candle = &candles[i - 1];
            
            // Cassure baissière d'un OB haussier
            if curr_candle.close < ob_low && prev_candle.close >= ob_low {
                // Chercher un retest
                for j in (i + 1)..candles.len() {
                    if candles[j].high >= ob_low && candles[j].low <= ob_low {
                        breakers.push(OrderBlock {
                            index: j,
                            high: ob_high,
                            low: ob_low,
                            ob_type: "BREAKER".into(),
                        });
                        break;
                    }
                }
                break;
            }
            
            // Cassure haussière d'un OB baissier
            if curr_candle.close > ob_high && prev_candle.close <= ob_high {
                for j in (i + 1)..candles.len() {
                    if candles[j].high >= ob_high && candles[j].low <= ob_high {
                        breakers.push(OrderBlock {
                            index: j,
                            high: ob_high,
                            low: ob_low,
                            ob_type: "BREAKER".into(),
                        });
                        break;
                    }
                }
                break;
            }
        }
    }
    
    breakers
}