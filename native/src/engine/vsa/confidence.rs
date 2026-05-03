use crate::types::*;
use super::models::*;

/// Calcule le score de confiance VSA
/// Pondérations : Spread 15%, Volume 25%, Stopping 25%, Climax 20%, Effort 15%
pub fn calculate(
    spread: &SpreadAnalysis,
    volume: &VolumeAnalysisVsa,
    bar: &BarAnalysis,
    effort: &EffortResultAnalysis,
    confirmation: &ConfirmationAnalysis,
) -> f64 {
    let mut score = 0.0;
    
    // 1. Spread (15%)
    let spread_score = evaluate_spread_score(spread, bar);
    score += spread_score * 0.15;
    
    // 2. Volume (25%)
    let volume_score = evaluate_volume_score(volume, bar);
    score += volume_score * 0.25;
    
    // 3. Stopping/Bar type (25%)
    let bar_score = bar.strength;
    score += bar_score * 0.25;
    
    // 4. Effort/Result (15%)
    let effort_score = effort.strength;
    score += effort_score * 0.15;
    
    // 5. Confirmation (20% restant, ajusté)
    let conf_score = if confirmation.trend_confirmed { 0.7 } else { 0.3 };
    score += conf_score * 0.20;
    
    score.min(1.0)
}

/// Calcul du score pour les signaux de retournement
pub fn calculate_from_reversal(
    spread: &SpreadAnalysis,
    volume: &VolumeAnalysisVsa,
    reversal: &ReversalSignal,
    confirmation: &ConfirmationAnalysis,
) -> f64 {
    let mut score = 0.0;
    
    let spread_score = if spread.relative_spread > 1.5 { 0.8 } else { 0.4 };
    score += spread_score * 0.15;
    
    let volume_score = if volume.relative_volume > 1.5 { 0.9 } else { 0.5 };
    score += volume_score * 0.35;
    
    score += reversal.strength * 0.30;
    
    let conf_score = if confirmation.trend_confirmed { 0.6 } else { 0.4 };
    score += conf_score * 0.20;
    
    score.min(1.0)
}

fn evaluate_spread_score(spread: &SpreadAnalysis, bar: &BarAnalysis) -> f64 {
    match bar.bar_type.as_str() {
        "UPTHRUST" | "REVERSE_UPTHRUST" => {
            if spread.spread_type.contains("WIDE") { 0.8 } else { 0.5 }
        },
        "NO_DEMAND" | "NO_SUPPLY" => {
            if spread.spread_type.contains("NARROW") { 0.9 } else { 0.4 }
        },
        _ => 0.4,
    }
}

fn evaluate_volume_score(volume: &VolumeAnalysisVsa, bar: &BarAnalysis) -> f64 {
    match bar.bar_type.as_str() {
        "UPTHRUST" => {
            if volume.volume_type == "ULTRA_HIGH" { 0.9 }
            else if volume.volume_type == "HIGH" { 0.7 }
            else { 0.4 }
        },
        "NO_DEMAND" | "NO_SUPPLY" => {
            if volume.volume_type == "LOW" || volume.volume_type == "BELOW_AVERAGE" { 0.8 }
            else { 0.5 }
        },
        "REVERSE_UPTHRUST" => {
            if volume.volume_type == "ULTRA_HIGH" { 0.85 }
            else if volume.volume_type == "HIGH" { 0.7 }
            else { 0.4 }
        },
        _ => 0.4,
    }
}