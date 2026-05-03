pub mod multi_tf_alignment;
pub mod smr;
pub mod turtle_soup;

use crate::types::Candle;
use super::market_structure::StructureInfo;

#[derive(Clone, Debug)]
pub struct ConfluenceInfo {
    pub multi_tf_aligned: bool,
    pub smr_detected: bool,
    pub turtle_soup_detected: bool,
    pub direction: String,
    pub strength: f64, // 0-1
}

pub fn evaluate(candles: &[Candle], structure: &StructureInfo) -> Vec<ConfluenceInfo> {
    let mut confluences = Vec::new();
    
    let tf_aligned = multi_tf_alignment::check(candles);
    let smr = smr::detect(candles, structure);
    let ts = turtle_soup::detect(candles, structure);
    
    // Combiner les signaux de confluence
    if tf_aligned {
        confluences.push(ConfluenceInfo {
            multi_tf_aligned: true,
            smr_detected: false,
            turtle_soup_detected: false,
            direction: tf_aligned.direction.clone(),
            strength: tf_aligned.strength,
        });
    }
    
    if let Some(s) = smr {
        confluences.push(ConfluenceInfo {
            multi_tf_aligned: false,
            smr_detected: true,
            turtle_soup_detected: false,
            direction: s.direction.clone(),
            strength: s.strength,
        });
    }
    
    if let Some(t) = ts {
        confluences.push(ConfluenceInfo {
            multi_tf_aligned: false,
            smr_detected: false,
            turtle_soup_detected: true,
            direction: t.direction,
            strength: t.strength,
        });
    }
    
    confluences
}