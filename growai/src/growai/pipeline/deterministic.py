from __future__ import annotations

from typing import Any, Dict, List

from growai.tools.custom_tool import IngestionTool
from growai.tools.validation_tool import ValidationTool
from growai.tools.feature_tool import FeatureTool
from growai.tools.eda_tool import EDATool
from growai.tools.insight_tool import InsightTool
from growai.tools.prediction_tool import PredictionTool
from growai.tools.alternatives_tool import AlternativesTool
from growai.tools.finance_tool import FinanceTool
from growai.tools.portfolio_tool import PortfolioTool
from growai.tools.rebalancer_tool import RebalancerTool
from growai.tools.decision_tool import DecisionTool
from growai.tools.crash_proof_tool import CrashProofTool
from growai.tools.trust_tool import TrustTool
from growai.tools.meta_tool import MetaTool

from growai.pipeline.validation import validate_pipeline_state


PipelineState = Dict[str, Any]


def _summarize_assets(state: PipelineState) -> Dict[str, Any]:
    preds = state.get("predictions") or {}
    acc = state.get("prediction_accuracy") or {}
    if not isinstance(preds, dict) or not preds:
        return {}

    per_sym: Dict[str, float] = {}
    for sym, payload in preds.items():
        if isinstance(payload, dict):
            per_sym[sym] = float(payload.get("predicted_return", 0.0))

    if not per_sym:
        return {}

    top_asset = max(per_sym.items(), key=lambda kv: kv[1])[0]
    worst_asset = min(per_sym.items(), key=lambda kv: kv[1])[0]

    # Also expose most/least accurate symbols (if available)
    most_accurate = None
    least_accurate = None
    if isinstance(acc, dict) and acc:
        most_accurate = max(acc.items(), key=lambda kv: kv[1])[0]
        least_accurate = min(acc.items(), key=lambda kv: kv[1])[0]

    return {
        "top_asset": top_asset,
        "worst_asset": worst_asset,
        "most_accurate_asset": most_accurate,
        "least_accurate_asset": least_accurate,
    }


def run_deterministic_pipeline(
    *,
    symbols: List[str],
    investment_amount: float | int = 0,
    risk_level: str = "medium",
    duration: str = "6mo",
) -> PipelineState:
    """Run the full pipeline deterministically by calling tools directly.

    This bypasses CrewAI's agent executor entirely (no internal LLM calls).
    """
    state: PipelineState = {
        "symbols": symbols,
        "investment_amount": investment_amount,
        "risk_level": risk_level,
        "duration": duration,
    }

    # 1) Ingestion (signature differs: accepts symbols list directly)
    state.update(IngestionTool()._run(symbols, duration=duration))  # pylint: disable=protected-access
    # Ensure all downstream stages operate only on successfully fetched symbols.
    state["symbols"] = list(state.get("data", {}).keys())

    # 2) Validation
    state.update(ValidationTool()._run(state))  # pylint: disable=protected-access

    # 3) Feature engineering
    state.update(FeatureTool()._run(state))  # pylint: disable=protected-access

    # 4) EDA
    state.update(EDATool()._run(state))  # pylint: disable=protected-access

    # 5) Insights
    state.update(InsightTool()._run(state))  # pylint: disable=protected-access

    # 6) Prediction
    state.update(PredictionTool()._run(state))  # pylint: disable=protected-access
    state.update(AlternativesTool()._run(state))  # pylint: disable=protected-access
    state["summary"] = _summarize_assets(state)

    # 7) Finance metrics
    state.update(FinanceTool()._run(state))  # pylint: disable=protected-access

    # 8) Portfolio optimization
    state.update(PortfolioTool()._run(state))  # pylint: disable=protected-access
    # 8.1) Intelligent portfolio rebalancer
    state.update(RebalancerTool()._run(state))  # pylint: disable=protected-access

    # Optional what-if: simulate alternative risk levels without changing core result.
    current_alloc = (state.get("portfolio") or {}).get("allocation", {}) or {}
    what_if: Dict[str, Any] = {"current_risk_level": state.get("risk_level"), "allocations": {}}
    for alt in ("low", "medium", "high"):
        if alt == state.get("risk_level"):
            what_if["allocations"][alt] = current_alloc
            continue
        alt_state = dict(state)
        alt_state["risk_level"] = alt
        alt_port = PortfolioTool()._run(alt_state)  # pylint: disable=protected-access
        what_if["allocations"][alt] = (alt_port.get("portfolio") or {}).get("allocation", {}) or {}

    # Deltas vs current (per-symbol weight difference)
    deltas: Dict[str, Dict[str, float]] = {}
    for alt, alloc in what_if["allocations"].items():
        if alt == state.get("risk_level"):
            continue
        per_sym: Dict[str, float] = {}
        for sym, cur in current_alloc.items():
            cur_w = float((cur or {}).get("weight", 0.0))
            alt_w = float((alloc.get(sym) or {}).get("weight", 0.0)) if isinstance(alloc, dict) else 0.0
            per_sym[sym] = alt_w - cur_w
        deltas[alt] = per_sym
    what_if["weight_deltas_vs_current"] = deltas
    state["what_if"] = what_if

    # 9) Decisioning
    state.update(DecisionTool()._run(state))  # pylint: disable=protected-access
    state.update(CrashProofTool()._run(state))  # pylint: disable=protected-access

    # 10) Trust scoring
    state.update(TrustTool()._run(state))  # pylint: disable=protected-access

    # 11) Meta evaluation
    state.update(MetaTool()._run(state))  # pylint: disable=protected-access

    errors = validate_pipeline_state(state)
    if errors:
        raise RuntimeError("Pipeline validation failed:\n- " + "\n- ".join(errors))

    return state

