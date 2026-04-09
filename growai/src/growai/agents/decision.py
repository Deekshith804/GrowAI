from __future__ import annotations

from typing import Any, Dict

class DecisionAgent:
    @staticmethod
    def _aggregate_status(decisions: Dict[str, Dict[str, Any]]) -> str:
        statuses = [str((v or {}).get("action", "")) for v in decisions.values()]
        if any(s == "FULL_INVEST" for s in statuses):
            return "FULL_INVEST"
        if any(s == "PARTIAL_INVEST" for s in statuses):
            return "PARTIAL_INVEST"
        return "NO_ACTION"

    @staticmethod
    def _simple_decision_explanation(final_status: str) -> str:
        if final_status == "FULL_INVEST":
            return "Strong signals. Good time to invest."
        if final_status == "PARTIAL_INVEST":
            return "Some opportunities found. Invest gradually."
        return "No strong opportunity. Better to wait and preserve capital."

    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        portfolio = input_data["portfolio"]["allocation"]
        risk_level = str(input_data.get("risk_level", "medium")).lower()

        decisions: Dict[str, Dict[str, Any]] = {}
        total_confidence = 0.0
        count = 0

        full_th, partial_th = {
            "low": (0.8, 0.7),
            "medium": (0.7, 0.5),
            "high": (0.6, 0.4),
        }.get(risk_level, (0.7, 0.5))

        for symbol, data in portfolio.items():
            weight = float(data["weight"])
            # Portfolio now uses prediction-driven fields; keep backward compatibility.
            ret = float(data.get("expected_return", data.get("predicted_return", 0.0)))
            vol = float(data.get("risk", data.get("volatility", 0.0)))

            # Base confidence proxy: higher weight and higher return relative to volatility.
            score = weight * (ret / (vol + 1e-6) + 1)
            sym_conf = float(max(0.0, min(1.0, score)))

            if ret <= 0:
                action = "NO_ACTION"
                size = "none"
            elif sym_conf >= full_th:
                action = "FULL_INVEST"
                size = "full"
            elif sym_conf >= partial_th:
                action = "PARTIAL_INVEST"
                size = "partial"
            else:
                action = "NO_ACTION"
                size = "none"

            reason = {
                "expected_return": ret,
                "volatility": vol,
                "weight": weight,
                "logic": f"thresholds by risk_level={risk_level} (full={full_th}, partial={partial_th})",
            }

            confidence = sym_conf

            decisions[symbol] = {
                "action": action,
                "reason": reason,
                "size": size,
                "confidence": float(confidence),
            }

            total_confidence += confidence
            count += 1

        avg_confidence = float(total_confidence / (count + 1e-6))

        final_status = self._aggregate_status(decisions)
        llm_explanation = self._simple_decision_explanation(final_status)
        llm_used = False
        llm_model = ""

        return {
            "symbols": input_data["symbols"],
            "decision": {
                "actions": decisions,
                "overall_confidence": avg_confidence,
                "llm_explanation": llm_explanation,
                "llm_used": llm_used,
                "llm_model": llm_model,
            },
        }