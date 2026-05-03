use crate::types::Candle;
use super::OrderBlock;

/// Un Mitigation Block est un OB qui a été partiellement touché mais pas entièrement traversé
/// Le prix "mitige" l'OB en le touchant sans le casser complètement
pub fn find_mitigations(candles: &[Candle], base_obs: &[OrderBlock]) -> Vec<OrderBlock> {
    let mut mitigations = Vec::new();
    
    for ob in base_obs.iter().filter(|o| o.ob_type == "BASE") {
        let ob_high = ob.high;
        let ob_low = ob.low;
        let ob_range = ob_high - ob_low;
        
        // Si la range est trop petite, ignorer
        if ob_range <= 0.0 { continue; }
        
        // Chercher les bougies qui touchent au moins 50% de l'OB sans le casser
        for i in (ob.index + 1)..candles.len() {
            let candle = &candles[i];
            
            // Le prix entre dans l'OB mais ne le traverse pas
            let penetration = if ob_low < ob_high {
                // OB normal
                if candle.low <= ob_high && candle.low > ob_low && candle.close > ob_low {
                    Some("PARTIAL_UPPER")
                } else if candle.high >= ob_low && candle.high < ob_high && candle.close < ob_high {
                    Some("PARTIAL_LOWER")
                } else {
                    None
                }
            } else {
                None
            };
            
            if let Some(mit_type) = penetration {
                // Vérifier la profondeur de mitigation (> 50% de la range)
                let depth = if mit_type == "PARTIAL_UPPER" {
                    (ob_high - candle.low) / ob_range
                } else {
                    (candle.high - ob_low) / ob_range
                };
                
                if depth >= 0.5 {
                    mitigations.push(OrderBlock {
                        index: i,
                        high: ob_high,
                        low: ob_low,
                        ob_type: "MITIGATION".into(),
                    });
                }
            }
            
            // Si le prix a complètement traversé, arrêter la recherche pour cet OB
            if candle.low < ob_low || candle.high > ob_high {
                break;
            }
        }
    }
    
    mitigations
}