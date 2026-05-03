use crate::types::*;
use super::*;

pub fn analyze(candles: &[Candle], config: &AnalysisConfig) -> Vec<StrategySignal> {
    let mut signals = Vec::new();
    
    // 1. Analyse Wyckoff
    let wyckoff_phases = wyckoff::phases::detect_phases(candles);
    let wyckoff_schematics = wyckoff::schematics::detect_schematics(candles);
    let wyckoff_vol = wyckoff::volume_confirmation::confirm(candles);
    
    // 2. Analyse du volume
    let vol_analysis = volume::analysis::analyze_volume(candles);
    let vol_climax = volume::climax::detect_climax(candles);
    let vol_div = volume::divergence::detect_divergence(candles);
    
    // 3. Patterns
    let springs = patterns::spring::detect(candles);
    let upthrusts = patterns::upthrust::detect(candles);
    let shakeouts = patterns::terminal_shakeout::detect(candles);
    let absorptions = patterns::absorption::detect(candles);
    
    // 4. Order Flow
    let delta = order_flow::delta::calculate(candles);
    let footprint = order_flow::footprint::analyze(candles);
    let poc = order_flow::poc::find(candles);
    
    // 5. Market Maker Models
    let mm_models = market_maker::models::detect(candles);
    let stop_hunts = market_maker::stop_hunts::detect(candles);
    let liquidity_grabs = market_maker::liquidity_grabs::detect(candles);
    
    // 6. Supply/Demand
    let sd_zones = supply_demand::zones::find_zones(candles);
    let fresh_zones = supply_demand::fresh_zones::identify(&sd_zones, candles);
    let zone_strengths = supply_demand::zone_strength::evaluate(&fresh_zones, candles);
    
    // Assembler les signaux
    let all_patterns = [springs, upthrusts, shakeouts, absorptions].concat();
    
    for pattern in &all_patterns {
        let conf = confidence::calculate(
            &wyckoff_phases,
            &vol_analysis,
            pattern,
            &mm_models,
            &sd_zones,
        );
        
        if conf >= config.smc_confidence_threshold {
            if let Some(signal) = signal_builder::build(
                candles, pattern, &sd_zones, &vol_analysis, &wyckoff_phases
            ) {
                signals.push(StrategySignal {
                    direction: signal.direction.clone(),
                    entry: signal.entry,
                    stop_loss: signal.stop_loss,
                    take_profit: signal.take_profit,
                    confidence: conf,
                    signal_type: signal.signal_type,
                    metadata: format!("{{\"pattern\":\"{}\"}}", pattern.pattern_type),
                });
            }
        }
    }
    
    signals
}