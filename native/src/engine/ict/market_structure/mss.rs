use crate::types::Candle;
use super::{SwingPoint, BreakOfStructure, MarketStructureShift};

pub fn detect_mss(candles: &[Candle], swings: &[SwingPoint], bos: &[BreakOfStructure]) -> Vec<MarketStructureShift> {
    let mut mss_list = Vec::new();
    // MSS se produit après un BOS significatif
    for b in bos {
        mss_list.push(MarketStructureShift { index: b.index, direction: b.direction.clone() });
    }
    mss_list
}