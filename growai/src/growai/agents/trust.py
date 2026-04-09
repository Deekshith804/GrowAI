from typing import Any, Dict


def _sign(x: float, eps: float = 1e-9) -> int:
    if x > eps:
        return 1
    if x < -eps:
        return -1
    return 0


def _pair_agree(a: int, b: int) -> float:
    if a == b:
        return 1.0
    if a == 0 or b == 0:
        return 0.5
    return 0.0


class TrustAgent:
    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        decision = input_data["decision"]["actions"]
        overall_decision_conf = float(input_data["decision"]["overall_confidence"])

        predictions = input_data.get("predictions") or {}
        backtest = input_data.get("backtest") or {}

        validation_report = input_data.get("validation_report", {})
        data_quality_scores = []

        for sym, rep in validation_report.items():
            if rep.get("status") == "clean":
                initial = rep.get("initial_rows", 1)
                final = rep.get("final_rows", 1)
                score = final / (initial + 1e-6)
            else:
                score = 0.5
            data_quality_scores.append(score)

        data_quality = (
            sum(data_quality_scores) / (len(data_quality_scores) + 1e-6)
            if data_quality_scores
            else 0.7
        )
        data_quality = float(max(1e-6, min(1.0, data_quality)))

        # Model confidence: mean of per-symbol prediction confidences (0,1).
        conf_map = input_data.get("confidence") or {}
        conf_vals = [float(conf_map[s]) for s in predictions if s in conf_map]
        model_conf = float(sum(conf_vals) / (len(conf_vals) + 1e-6)) if conf_vals else overall_decision_conf
        model_conf = float(max(1e-6, min(1.0 - 1e-6, model_conf)))

        invest = {"FULL_INVEST", "PARTIAL_INVEST"}
        sym_scores = []
        for sym, d in decision.items():
            action = str(d.get("action", "NO_ACTION"))
            pred = float((predictions.get(sym) or {}).get("predicted_return", 0.0))
            actual = float((backtest.get(sym) or {}).get("actual_recent_return", 0.0))
            sp = _sign(pred)
            sa = _sign(actual)
            sd = 1 if action in invest else -1

            c_sym = (
                _pair_agree(sp, sa) + _pair_agree(sp, sd) + _pair_agree(sa, sd)
            ) / 3.0
            sym_scores.append(c_sym)

        signal_consistency = float(sum(sym_scores) / (len(sym_scores) + 1e-6)) if sym_scores else 0.5
        signal_consistency = float(max(1e-6, min(1.0, signal_consistency)))

        trust_score = float(
            0.4 * data_quality + 0.4 * model_conf + 0.2 * signal_consistency
        )

        return {
            "symbols": input_data["symbols"],
            "trust_score": trust_score,
            "components": {
                "data_quality": data_quality,
                "model_confidence": model_conf,
                "signal_consistency": signal_consistency,
            },
        }
