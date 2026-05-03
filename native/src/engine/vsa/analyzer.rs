use crate::types::*;
use super::*;

pub fn analyze(candles: &[Candle], config: &AnalysisConfig) -> Vec<StrategySignal> {
    let mut signals = Vec::new();
    
    // 1. Analyse du spread
    let spread_analysis = spread::analysis::analyze_spread(candles);
    let narrow_spreads = spread::narrow_spread::detect_narrow(candles);
    let wide_spreads = spread::wide_spread::detect_wide(candles);
    
    // 2. Analyse du volume
    let vol_relative = volume::relative::calculate_relative(candles);
    let stopping_volumes = volume::stopping::detect_stopping(candles);
    let climaxes = volume::climax::detect_climax(candles);
    
    // 3. Analyse des bars
    let upthrusts = bars::upthrust::detect(candles);
    let reverse_upthrusts = bars::reverse_upthrust::detect(candles);
    let no_demands = bars::no_demand::detect(candles);
    let no_supplies = bars::no_supply::detect(candles);
    
    // 4. Effort vs Result
    let wyckoff_law = effort_result::wyckoff_law::evaluate(candles);
    let absorptions = effort_result::absorption::detect(candles);
    
    // 5. Confirmation
    let trend_conf = confirmation::trend_confirmation::confirm(candles);
    let reversals = confirmation::reversal_signals::detect(candles);
    
    // Assembler les signaux à partir des bars significatifs
    let all_bars = [
        upthrusts.clone(),
        reverse_upthrusts.clone(),
        no_demands.clone(),
        no_supplies.clone(),
    ].concat();
    
    for bar in &all_bars {
        let conf = confidence::calculate(
            &spread_analysis,
            &vol_relative,
            bar,
            &wyckoff_law,
            &trend_conf,
        );
        
        if conf >= config.vsa_confidence_threshold {
            if let Some(signal) = signal_builder::build(
                candles, bar, &spread_analysis, &vol_relative, &trend_conf
            ) {
                signals.push(StrategySignal {
                    direction: signal.direction.clone(),
                    entry: signal.entry,
                    stop_loss: signal.stop_loss,
                    take_profit: signal.take_profit,
                    confidence: conf,
                    signal_type: signal.signal_type,
                    metadata: format!("{{\"bar_type\":\"{}\"}}", bar.bar_type),
                });
            }
        }
    }
    
    // Ajouter les signaux de retournement
    for reversal in &reversals {
        let conf = confidence::calculate_from_reversal(
            &spread_analysis,
            &vol_relative,
            reversal,
            &trend_conf,
        );
        
        if conf >= config.vsa_confidence_threshold {
            if let Some(signal) = signal_builder::build_from_reversal(
                candles, reversal, &spread_analysis, &vol_relative
            ) {
                signals.push(StrategySignal {
                    direction: signal.direction.clone(),
                    entry: signal.entry,
                    stop_loss: signal.stop_loss,
                    take_profit: signal.take_profit,
                    confidence: conf,
                    signal_type: signal.signal_type,
                    metadata: format!("{{\"reversal\":\"{}\"}}", reversal.reversal_direction),
                });
            }
        }
    }
    
    signals
}