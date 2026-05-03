// mod.rs
pub mod base_ob;
pub mod breaker;
pub mod mitigation;
pub mod rejection;
pub mod vacuum;

use crate::types::Candle;
use base_ob::find_base_obs;

#[derive(Clone, Debug)]
pub struct OrderBlock {
    pub index: usize,
    pub high: f64,
    pub low: f64,
    pub ob_type: String, // "BASE", "BREAKER", etc.
}

pub fn find(candles: &[Candle]) -> Vec<OrderBlock> {
    find_base_obs(candles) // only base OB for simplicity; extend with others
}