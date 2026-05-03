use crate::types::Candle;
use super::OrderBlock;

/// Un Vacuum Block est une zone où le prix "aspire" les ordres
/// Pattern où le prix traverse rapidement une zone puis revient la chercher
pub fn find_vacuums(candles: &[Candle], base_obs: &[OrderBlock]) -> Vec<OrderBlock> {
    let mut vacuums = Vec::new();
    
    for ob in base_obs.iter().filter(|o| o.ob_type == "BASE") {
        let ob_high = ob.high;
        let ob_low = ob.low;
        let ob_mid = (ob_high + ob_low) / 2.0;
        
        // Chercher une traversée rapide de l'OB suivie d'un retour
        let mut crossed = false;
        let mut cross_index = 0;
        
        for i in (ob.index + 1)..candles.len() {
            if !crossed {
                // Détection de traversée rapide (en 1-3 bougies)
                if candles[i].close < ob_low || candles[i].close > ob_high {
                    crossed = true;
                    cross_index = i;
                }
            } else {
                // Chercher le retour vers le milieu de l'OB
                if (i - cross_index) <= 5 {
                    let distance_to_mid = (candles[i].close - ob_mid).abs();
                    let ob_range = ob_high - ob_low;
                    
                    if distance_to_mid < ob_range * 0.3 {
                        vacuums.push(OrderBlock {
                            index: i,
                            high: ob_high,
                            low: ob_low,
                            ob_type: "VACUUM".into(),
                        });
                        break;
                    }
                }
            }
        }
    }
    
    vacuums
}