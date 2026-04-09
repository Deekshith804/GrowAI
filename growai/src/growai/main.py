import os
import json
from datetime import date, datetime
from pathlib import Path
from typing import Any, Dict

from dotenv import load_dotenv

from growai.pipeline.deterministic import run_deterministic_pipeline

load_dotenv()


def _json_default(o: Any) -> Any:
    # Handle common non-JSON-native types without modifying the underlying result.
    if isinstance(o, (datetime, date)):
        return o.isoformat()
    # pandas.Timestamp is a datetime subclass; numpy scalars often have .item()
    item = getattr(o, "item", None)
    if callable(item):
        try:
            return item()
        except Exception:
            pass
    return str(o)


def _rows_per_symbol(result: Dict[str, Any]) -> Dict[str, int]:
    data = result.get("data") or {}
    out: Dict[str, int] = {}
    for sym, sym_data in data.items():
        if not isinstance(sym_data, dict):
            continue
        # Prefer Date/Datetime columns if present; otherwise pick any column length.
        for key in ("Date", "Datetime", "date", "datetime"):
            v = sym_data.get(key)
            if isinstance(v, list):
                out[sym] = len(v)
                break
        else:
            first_list_len = None
            for v in sym_data.values():
                if isinstance(v, list):
                    first_list_len = len(v)
                    break
            out[sym] = int(first_list_len or 0)
    return out


def _print_summary(result: Dict[str, Any]) -> None:
    symbols = result.get("symbols", [])
    failed = result.get("failed_symbols", {}) or {}
    rows = _rows_per_symbol(result)

    portfolio = (result.get("portfolio") or {}).get("allocation", {}) or {}
    decision = (result.get("decision") or {}).get("actions", {}) or {}
    trust_score = result.get("trust_score")
    final = (result.get("final_decision") or {}).get("status")

    print("=== GrowAI run summary ===")
    print(f"symbols_processed: {symbols}")
    if failed:
        print(f"failed_symbols: {list(failed.keys())}")
    if rows:
        print("rows_per_symbol:")
        for sym in symbols:
            if sym in rows:
                print(f"  - {sym}: {rows[sym]}")
    print(f"portfolio_allocations: {len(portfolio)}")
    print(f"decision_actions: {len(decision)}")
    print(f"trust_score: {trust_score}")
    print(f"final_status: {final}")


def _save_full_result(result: Dict[str, Any], path: str = "output/output.json") -> str:
    def _round_recursive(value: Any) -> Any:
        if isinstance(value, float):
            return round(value, 6)
        if isinstance(value, dict):
            return {k: _round_recursive(v) for k, v in value.items()}
        if isinstance(value, list):
            return [_round_recursive(v) for v in value]
        return value

    def _compact_result(full: Dict[str, Any]) -> Dict[str, Any]:
        eda = full.get("eda") or {}
        predictions = full.get("predictions") or {}
        summary = full.get("summary") or {}
        decision = full.get("decision") or {}
        alternatives = full.get("alternatives") or {}
        alternatives_reason = full.get("alternatives_reason") or {}
        crash_proof = full.get("crash_proof") or {}
        crash_summary = full.get("crash_summary") or {}
        trust_score = full.get("trust_score")
        trust_components = full.get("components") or {}
        final_decision = full.get("final_decision") or {}
        rebalancer = full.get("rebalancer") or {}
        backtest = full.get("backtest") or {}
        prediction_accuracy = full.get("prediction_accuracy") or {}
        features = full.get("features") or {}
        feature_snapshot: Dict[str, Any] = {}
        for sym, payload in features.items():
            if not isinstance(payload, dict):
                continue
            snapshot: Dict[str, Any] = {}
            for key, values in payload.items():
                if isinstance(values, list) and values:
                    snapshot[key] = values[-1]
            feature_snapshot[sym] = snapshot

        prediction_summary = {
            "mean_predicted_return": (
                sum(float((v or {}).get("predicted_return", 0.0)) for v in predictions.values()) / (len(predictions) or 1)
            ),
            "mean_prediction_accuracy": (
                sum(float(v) for v in prediction_accuracy.values()) / (len(prediction_accuracy) or 1)
            ),
        }

        system_summary = {
            "symbols_processed": full.get("symbols", []),
            "failed_symbols": list((full.get("failed_symbols") or {}).keys()),
            "risk_level": full.get("risk_level"),
            "duration": full.get("duration"),
            "final_status": final_decision.get("status"),
            "trust_score": trust_score,
            "rebalancer_status": rebalancer.get("status"),
        }

        return {
            "symbols": full.get("symbols", []),
            "inputs": {
                "investment_amount": full.get("investment_amount"),
                "risk_level": full.get("risk_level"),
                "duration": full.get("duration"),
            },
            "summary_stats": eda,
            "features": feature_snapshot,
            "predictions": predictions,
            "backtest": backtest,
            "prediction_accuracy": prediction_accuracy,
            "prediction_summary": prediction_summary,
            "top_asset": summary.get("top_asset"),
            "worst_asset": summary.get("worst_asset"),
            "portfolio": full.get("portfolio"),
            "decision": decision,
            "alternatives": alternatives,
            "alternatives_reason": alternatives_reason,
            "trust": {
                "trust_score": trust_score,
                "components": trust_components,
            },
            "rebalancer": rebalancer,
            "crash_proof": crash_proof,
            "crash_summary": crash_summary,
            "final_decision": final_decision,
            "system_summary": system_summary,
        }

    out_path = Path(path)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    compact = _round_recursive(_compact_result(result))
    out_path.write_text(json.dumps(compact, indent=2, default=_json_default), encoding="utf-8")
    return str(out_path)


def _prompt_inputs() -> Dict[str, Any]:
    raw_symbols = input("Symbols (comma-separated) [AAPL,MSFT,GOOG]: ").strip()
    if not raw_symbols:
        symbols = ["AAPL", "MSFT", "GOOG"]
    else:
        symbols = [s.strip().upper() for s in raw_symbols.split(",") if s.strip()]

    raw_amount = input("Investment amount [100000]: ").strip()
    investment_amount = float(raw_amount) if raw_amount else 100000.0

    raw_risk = input("Risk level (low/medium/high) [medium]: ").strip().lower()
    risk_level = raw_risk if raw_risk in {"low", "medium", "high"} else "medium"

    valid_durations = {"3mo", "6mo", "1y"}
    while True:
        raw_duration = input("Duration (3mo, 6mo, 1y) [6mo]: ").strip().lower()
        duration = raw_duration or "6mo"
        if duration in valid_durations:
            break
        print("Invalid duration. Please enter one of: 3mo, 6mo, 1y")

    return {
        "symbols": symbols,
        "investment_amount": investment_amount,
        "risk_level": risk_level,
        "duration": duration,
    }


def run():
    inputs = _prompt_inputs()
    print("Using duration:", inputs["duration"])

    mode = os.getenv("GROWAI_EXECUTION_MODE", "deterministic").lower().strip()
    if mode != "deterministic":
        # Intentionally importing here to make accidental CrewAI usage explicit.
        from growai.crew import create_crew

        crew = create_crew()
        return crew.kickoff(inputs=inputs)

    return run_deterministic_pipeline(**inputs)


if __name__ == "__main__":
    output = run()
    _print_summary(output)
    saved_to = _save_full_result(output)
    print(f"full_result_saved_to: {saved_to}")