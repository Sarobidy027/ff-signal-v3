use crate::types::Candle;
use super::OrderBlock;

pub fn find_base_obs(candles: &[Candle]) -> Vec<OrderBlock> {
    let mut obs = Vec::new();
    if candles.len() < 3 { return obs; }
    for i in 1..candles.len()-1 {
        if candles[i].close > candles[i].open { // bullish candle
            // candidate base OB at low
            obs.push(OrderBlock {
                index: i,
                high: candles[i].high,
                low: candles[i].low,
                ob_type: "BASE".into(),
            });
        }
    }
    obs
}