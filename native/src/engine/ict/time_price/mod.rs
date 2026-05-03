pub mod killzone;
pub mod premium_discount;
pub mod fib_tools;

use crate::types::*;
use killzone::evaluate_killzone;
use premium_discount::evaluate_premium_discount;
use fib_tools::calculate_fib_levels;

#[derive(Clone, Debug)]
pub struct TimePriceInfo {
    pub killzone_active: bool,
    pub premium_discount_level: f64,
    pub fib_levels: Vec<(String, f64)>,
}

pub fn is_killzone_active(config: &AnalysisConfig) -> bool {
    evaluate_killzone(config)
}

pub fn premium_discount(candles: &[Candle]) -> f64 {
    evaluate_premium_discount(candles)
}

pub fn time_price_analysis(candles: &[Candle], config: &AnalysisConfig) -> TimePriceInfo {
    TimePriceInfo {
        killzone_active: evaluate_killzone(config),
        premium_discount_level: evaluate_premium_discount(candles),
        fib_levels: calculate_fib_levels(candles),
    }
}