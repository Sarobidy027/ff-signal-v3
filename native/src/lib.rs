#![deny(clippy::all)]

use napi_derive::napi;

mod types;
mod pipeline;
mod engine;

pub use types::*;
pub use pipeline::*;

#[napi]
pub fn analyze_instrument(candles: Vec<Candle>, config: AnalysisConfig) -> Vec<Signal> {
    pipeline::analyze_instrument(&candles, &config)
}