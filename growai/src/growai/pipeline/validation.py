"""Post-pipeline invariant checks for deterministic runs."""

from __future__ import annotations

from typing import Any, Dict, List


def validate_pipeline_state(state: Dict[str, Any]) -> List[str]:
    errors: List[str] = []

    alloc = (state.get("portfolio") or {}).get("allocation") or {}
    if alloc:
        s = sum(float((a or {}).get("weight", 0.0)) for a in alloc.values())
        if abs(s - 1.0) > 1e-5:
            errors.append(f"portfolio weights sum to {s!r}, expected 1.0")

    preds = state.get("predictions") or {}
    conf = state.get("confidence") or {}
    for sym in preds:
        c = float(conf.get(sym, -1.0))
        if c <= 0.0 or c >= 1.0:
            errors.append(f"confidence for {sym}={c} not in (0,1)")

    actions = (state.get("decision") or {}).get("actions") or {}
    agg = _aggregate_final_status(actions)
    final = (state.get("final_decision") or {}).get("status")
    if final != agg:
        errors.append(f"final_decision.status={final!r} != aggregated {agg!r} from actions")

    tc = (state.get("components") or {}).get("signal_consistency")
    if tc is not None and float(tc) <= 1e-9:
        errors.append(f"signal_consistency is non-meaningful: {tc!r}")

    comps = state.get("components") or {}
    for key in ("data_quality", "model_confidence", "signal_consistency"):
        v = comps.get(key)
        if v is None:
            continue
        if float(v) <= 0.0:
            errors.append(f"trust component {key}={v!r} should be > 0")

    reb = state.get("rebalancer") or {}
    reb_status = reb.get("status")
    drift = reb.get("drift")
    state_syms = reb.get("state_symbols")
    if alloc and reb_status == "INITIALIZED":
        alloc_keys = set(alloc.keys())
        if isinstance(state_syms, list) and set(state_syms) != alloc_keys:
            errors.append(
                f"rebalancer state_symbols {set(state_syms)!r} != portfolio keys {alloc_keys!r} on INITIALIZED"
            )
    if alloc and reb_status not in ("INITIALIZED", None):
        alloc_keys = set(alloc.keys())
        if isinstance(drift, dict) and alloc_keys != set(drift.keys()):
            errors.append(
                f"rebalancer drift keys {set(drift.keys())!r} != portfolio keys {alloc_keys!r}"
            )
        if isinstance(state_syms, list) and set(state_syms) != alloc_keys:
            errors.append(
                f"rebalancer state_symbols {set(state_syms)!r} != portfolio keys {alloc_keys!r}"
            )

    return errors


def _aggregate_final_status(actions: Dict[str, Any]) -> str:
    statuses = [str((v or {}).get("action", "")) for v in actions.values()]
    if any(s == "FULL_INVEST" for s in statuses):
        return "FULL_INVEST"
    if any(s == "PARTIAL_INVEST" for s in statuses):
        return "PARTIAL_INVEST"
    return "NO_ACTION"
