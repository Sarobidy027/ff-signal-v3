use crate::types::*;
use super::models::*;
use super::wyckoff::phases::WyckoffPhase;
use super::volume::analysis::VolumeAnalysis;

/// Calcule le score de confiance SMC
/// Pondérations : Wyckoff 30%, Patterns 40%, Supply/Demand 30%
pub fn calculate(
    wyckoff_phases: &[WyckoffPhase],
    volume_analysis: &VolumeAnalysis,
    pattern: &PatternInfo,
    mm_models: &[MarketMakerModel],
    sd_zones: &[SupplyDemandZone],
) -> f64 {
    let mut score = 0.0;
    
    // 1. Wyckoff (30%)
    let wyckoff_score = evaluate_wyckoff_score(wyckoff_phases);
    score += wyckoff_score * 0.30;
    
    // 2. Patterns (40%)
    let pattern_score = evaluate_pattern_score(pattern, volume_analysis);
    score += pattern_score * 0.40;
    
    // 3. Supply/Demand (30%)
    let sd_score = evaluate_sd_score(sd_zones, pattern);
    score += sd_score * 0.30;
    
    score.min(1.0)
}

fn evaluate_wyckoff_score(phases: &[WyckoffPhase]) -> f64 {
    if phases.is_empty() { return 0.3; }
    
    let last_phase = phases.last().unwrap();
    
    match last_phase.phase_type.as_str() {
        "ACCUMULATION" => 0.7,
        "MARKUP" => 0.8,
        "DISTRIBUTION" => 0.5,
        "MARKDOWN" => 0.3,
        _ => 0.4,
    }
}

fn evaluate_pattern_score(pattern: &PatternInfo, volume: &VolumeAnalysis) -> f64 {
    let mut score = pattern.strength;
    
    // Bonus si confirmation par le volume
    if volume.has_climax {
        match volume.climax_type.as_str() {
            "BUYING" => {
                if pattern.pattern_type.contains("BULLISH") || pattern.pattern_type == "SPRING" {
                    score += 0.1;
                }
            },
            "SELLING" => {
                if pattern.pattern_type.contains("BEARISH") || pattern.pattern_type == "UPTHRUST" {
                    score += 0.1;
                }
            },
            _ => {}
        }
    }
    
    if volume.has_divergence {
        score += 0.1;
    }
    
    // Bonus selon le type de pattern
    match pattern.pattern_type.as_str() {
        "SPRING" => score += 0.05,
        "UPTHRUST" => score += 0.05,
        "TERMINAL_SHAKEOUT_BULLISH" | "TERMINAL_SHAKEOUT_BEARISH" => score += 0.1,
        _ => {}
    }
    
    score.min(1.0)
}

fn evaluate_sd_score(sd_zones: &[SupplyDemandZone], pattern: &PatternInfo) -> f64 {
    if sd_zones.is_empty() { return 0.4; }
    
    let relevant_zones: Vec<&SupplyDemandZone> = sd_zones.iter()
        .filter(|z| {
            match pattern.pattern_type.as_str() {
                "SPRING" | "TERMINAL_SHAKEOUT_BULLISH" => z.zone_type == "DEMAND",
                "UPTHRUST" | "TERMINAL_SHAKEOUT_BEARISH" => z.zone_type == "SUPPLY",
                _ => true,
            }
        })
        .collect();
    
    if relevant_zones.is_empty() { return 0.4; }
    
    let avg_strength = relevant_zones.iter()
        .map(|z| z.strength)
        .sum::<f64>() / relevant_zones.len() as f64;
    
    // Bonus pour zone fraîche
    let has_fresh = relevant_zones.iter().any(|z| z.is_fresh);
    let fresh_bonus = if has_fresh { 0.15 } else { 0.0 };
    
    (avg_strength + fresh_bonus).min(1.0)
}