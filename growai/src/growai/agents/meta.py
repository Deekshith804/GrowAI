from copy import deepcopy
from typing import Any, Dict


def _aggregate_action_status(actions: Dict[str, Dict[str, Any]]) -> str:
    statuses = [str(v.get("action", "")) for v in actions.values()]
    if any(s == "FULL_INVEST" for s in statuses):
        return "FULL_INVEST"
    if any(s == "PARTIAL_INVEST" for s in statuses):
        return "PARTIAL_INVEST"
    return "NO_ACTION"


class MetaAgent:
    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        trust = float(input_data["trust_score"])
        portfolio = input_data["portfolio"]["allocation"]
        actions = (input_data.get("decision") or {}).get("actions") or {}

        final_status = _aggregate_action_status(actions)

        # Preserve portfolio weights exactly (sum == 1); no secondary scaling.
        adjusted = deepcopy(portfolio)

        trust_note = ""
        if trust >= 0.75:
            trust_note = "Trust is high; execution aligns with aggregated actions."
        elif trust >= 0.5:
            trust_note = "Trust is moderate; consider sizing down live execution if needed."
        else:
            trust_note = "Trust is low; review data quality and signals before executing."

        reason = (
            f"Aggregated from per-asset actions: {final_status}. "
            f"trust_score={trust:.3f}. {trust_note}"
        )

        return {
            "symbols": input_data["symbols"],
            "final_decision": {
                "status": final_status,
                "adjusted_allocation": adjusted,
                "reason": reason,
                "trust_score": trust,
            },
        }
