use crate::types::*;
use super::cross_validator;
use super::triple_filter;

/// Point d'entrée de la fusion : prend les signaux des 4 stratégies,
/// applique la validation croisée stricte et le triple filtre,
/// retourne les signaux finaux avec confiance combinée
pub fn cross_validate_and_filter(
    ict_signals: Vec<StrategySignal>,
    smc_signals: Vec<StrategySignal>,
    vsa_signals: Vec<StrategySignal>,
    fundamental_signals: Vec<StrategySignal>,
    config: &AnalysisConfig,
) -> Vec<Signal> {
    let mut final_signals = Vec::new();
    
    // Pour chaque signal ICT (obligatoire)
    for ict_signal in &ict_signals {
        // 1. Vérifier la confiance ICT ≥ seuil
        if ict_signal.confidence < config.ict_confidence_threshold {
            continue;
        }
        
        // 2. Validation croisée : ICT obligatoire + au moins 2 autres stratégies
        let cross_result = cross_validator::validate(
            ict_signal,
            &smc_signals,
            &vsa_signals,
            &fundamental_signals,
            config,
        );
        
        if !cross_result.is_valid {
            continue;
        }
        
        // 3. Alignement des directions
        if !cross_validator::check_direction_alignment(
            ict_signal,
            &cross_result.matching_signals,
        ) {
            continue;
        }
        
        // 4. Triple filtre
        let filter_result = triple_filter::apply(
            ict_signal,
            &cross_result.matching_signals,
            config,
        );
        
        if !filter_result.passed {
            continue;
        }
        
        // 5. Calcul de la confiance finale
        let final_confidence = calculate_final_confidence(
            ict_signal.confidence,
            &cross_result.matching_signals,
            &filter_result,
        );
        
        // 6. Déterminer le signal type (SCALP, DAY, SWING)
        let signal_type = determine_signal_type(ict_signal, &cross_result.matching_signals);
        
        // 7. Moyenner les niveaux (entry, SL, TP) des signaux concordants
        let (entry, stop_loss, take_profit) = average_levels(
            ict_signal,
            &cross_result.matching_signals,
        );
        
        // 8. Construire le signal final
        final_signals.push(Signal {
            instrument: config.instrument.clone(),
            direction: ict_signal.direction.clone(),
            entry,
            stop_loss,
            take_profit,
            confidence: final_confidence,
            signal_type,
            timestamp: chrono_now(), // timestamp actuel
            strategy: format!(
                "ICT+{}",
                cross_result.matching_signals
                    .iter()
                    .map(|(strat_name, _)| strat_name.as_str())
                    .collect::<Vec<_>>()
                    .join("+")
            ),
        });
    }
    
    // Trier par confiance décroissante
    final_signals.sort_by(|a, b| b.confidence.partial_cmp(&a.confidence).unwrap());
    
    final_signals
}

fn calculate_final_confidence(
    ict_confidence: f64,
    matching_signals: &[(String, &StrategySignal)],
    filter_result: &triple_filter::FilterResult,
) -> f64 {
    // Confiance moyenne des signaux concordants
    let avg_matching_conf: f64 = matching_signals
        .iter()
        .map(|(_, s)| s.confidence)
        .sum::<f64>() / (matching_signals.len() as f64).max(1.0);
    
    // Score de convergence (0-1)
    let convergence_score = filter_result.total_score / 100.0;
    
    // Confiance finale = convergence * (moyenne pondérée)
    let weighted_avg = ict_confidence * 0.4 + avg_matching_conf * 0.3 + convergence_score * 0.3;
    
    convergence_score * weighted_avg
}

fn determine_signal_type(
    ict_signal: &StrategySignal,
    matching_signals: &[(String, &StrategySignal)],
) -> String {
    // Compter les occurrences de chaque type
    let mut scalp_count = 0;
    let mut day_count = 0;
    let mut swing_count = 0;
    
    if ict_signal.signal_type == "SCALP" { scalp_count += 1; }
    else if ict_signal.signal_type == "DAY" { day_count += 1; }
    else if ict_signal.signal_type == "SWING" { swing_count += 1; }
    
    for (_, signal) in matching_signals {
        match signal.signal_type.as_str() {
            "SCALP" => scalp_count += 1,
            "DAY" => day_count += 1,
            "SWING" => swing_count += 1,
            _ => {}
        }
    }
    
    // Le type majoritaire
    if scalp_count >= day_count && scalp_count >= swing_count {
        "SCALP".into()
    } else if day_count >= scalp_count && day_count >= swing_count {
        "DAY".into()
    } else {
        "SWING".into()
    }
}

fn average_levels(
    ict_signal: &StrategySignal,
    matching_signals: &[(String, &StrategySignal)],
) -> (f64, f64, f64) {
    let mut total_entry = ict_signal.entry;
    let mut total_sl = ict_signal.stop_loss;
    let mut total_tp = ict_signal.take_profit;
    let mut count = 1.0;
    
    for (_, signal) in matching_signals {
        total_entry += signal.entry;
        total_sl += signal.stop_loss;
        total_tp += signal.take_profit;
        count += 1.0;
    }
    
    (
        total_entry / count,
        total_sl / count,
        total_tp / count,
    )
}

/// Simule l'obtention du timestamp actuel
/// En production, utiliser chrono::Utc::now().timestamp_millis()
fn chrono_now() -> i64 {
    // Placeholder - sera remplacé par l'horodatage réel
    0
}