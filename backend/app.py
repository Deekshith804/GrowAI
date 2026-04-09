"""
GrowAI Flask API Server
========================
POST /api/run-analysis  — run the full AI pipeline, return fresh JSON
GET  /api/latest        — return last saved output.json
GET  /api/state         — return portfolio_state.json
"""

import json
import os
import sys
import traceback
from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv

# ── Resolve paths ──────────────────────────────────────────────────────────────
BASE_DIR    = Path(__file__).resolve().parent.parent          # d:\crew_ai
GROWAI_ROOT = BASE_DIR / "growai"
GROWAI_SRC  = GROWAI_ROOT / "src"
OUTPUT_DIR  = GROWAI_ROOT / "output"
OUTPUT_FILE = OUTPUT_DIR / "output.json"
STATE_FILE  = OUTPUT_DIR / "portfolio_state.json"

# Ensure growai package is importable
sys.path.insert(0, str(GROWAI_SRC))

# Load .env from growai (has API keys etc.)
load_dotenv(GROWAI_ROOT / ".env")

# ── Flask app ──────────────────────────────────────────────────────────────────
app = Flask(__name__)
CORS(app)

# Fixed market universe
SYMBOLS = ["AAPL", "MSFT", "GOOG"]


def _json_default(obj):
    """Fallback serializer for numpy/pandas types."""
    if hasattr(obj, "item"):          # numpy scalar
        return obj.item()
    if hasattr(obj, "isoformat"):     # datetime / Timestamp
        return obj.isoformat()
    if hasattr(obj, "tolist"):        # numpy array
        return obj.tolist()
    return str(obj)


def _load_json(path: Path) -> dict:
    """Load a JSON file, return empty dict on failure."""
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return {}


# ── Import pipeline lazily (heavy imports) ─────────────────────────────────────
_pipeline_loaded = False
_run_deterministic = None
_save_full_result = None


def _ensure_pipeline():
    """Lazy-import so Flask starts fast even if growai deps are slow."""
    global _pipeline_loaded, _run_deterministic, _save_full_result
    if _pipeline_loaded:
        return
    from growai.pipeline.deterministic import run_deterministic_pipeline
    from growai.main import _save_full_result as save_fn
    _run_deterministic = run_deterministic_pipeline
    _save_full_result = save_fn
    _pipeline_loaded = True


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
# ENDPOINTS
# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

@app.route("/api/run-analysis", methods=["POST"])
def run_analysis():
    """
    Run the full deterministic pipeline with user inputs.
    Body: { "amount": number, "risk": "low"|"medium"|"high", "duration": "3mo"|"6mo"|"1y" }
    """
    try:
        body = request.get_json(force=True) or {}
        amount   = float(body.get("amount", 100000))
        risk     = body.get("risk", "medium").lower().strip()
        duration = body.get("duration", "6mo").lower().strip()

        # Validate
        if risk not in ("low", "medium", "high"):
            risk = "medium"
        if duration not in ("3mo", "6mo", "1y"):
            duration = "6mo"

        _ensure_pipeline()

        # Run the actual AI pipeline
        raw_result = _run_deterministic(
            symbols=SYMBOLS,
            investment_amount=amount,
            risk_level=risk,
            duration=duration,
        )

        # Save compact version to disk (same location growai CLI uses)
        saved_path = _save_full_result(raw_result, str(OUTPUT_FILE))

        # Read back the compact analytics
        output = _load_json(OUTPUT_FILE)

        # ── Inject historical time-series (`data`) for charts + history ──
        # The compact format strips this; the frontend needs it for line charts
        # and the Asset History sidebar.
        raw_data = raw_result.get("data") or {}
        if raw_data:
            serializable_data = {}
            for sym, sym_data in raw_data.items():
                if not isinstance(sym_data, dict):
                    continue
                serializable_data[sym] = {}
                for key, values in sym_data.items():
                    if isinstance(values, list):
                        clean = []
                        for v in values:
                            # Convert numpy/datetime to JSON-safe types
                            item_fn = getattr(v, "item", None)
                            if callable(item_fn):
                                try: v = item_fn()
                                except: pass
                            if hasattr(v, "isoformat"):
                                v = v.isoformat()
                            clean.append(v)
                        serializable_data[sym][key] = clean
                    else:
                        serializable_data[sym][key] = values
            output["data"] = serializable_data

            # Also persist the enriched version so /api/latest returns full data
            OUTPUT_FILE.write_text(
                json.dumps(output, indent=2, default=_json_default),
                encoding="utf-8",
            )

        return jsonify({"status": "ok", "data": output}), 200

    except Exception as exc:
        traceback.print_exc()
        return jsonify({
            "status": "error",
            "message": str(exc),
            "trace": traceback.format_exc(),
        }), 500


@app.route("/api/latest", methods=["GET"])
def get_latest():
    """Return the most recent output.json."""
    if not OUTPUT_FILE.exists():
        return jsonify({"status": "error", "message": "No analysis run yet"}), 404
    return jsonify(_load_json(OUTPUT_FILE)), 200


@app.route("/api/state", methods=["GET"])
def get_state():
    """Return the current portfolio_state.json."""
    if not STATE_FILE.exists():
        return jsonify({"status": "error", "message": "No portfolio state"}), 404
    return jsonify(_load_json(STATE_FILE)), 200


@app.route("/api/rebalancer", methods=["GET"])
def get_rebalancer():
    """
    Return enriched rebalancer data for the Rebalancer page:
    - rebalancer block (drift, diagnostics, actions, status)
    - per-symbol positions enriched with: current_price, current_value,
      pnl, pnl_pct, current_weight, target_weight
    - total_portfolio_value, drift_history (from Close series in output.json)
    """
    output  = _load_json(OUTPUT_FILE)
    state   = _load_json(STATE_FILE)

    if not output or not state:
        return jsonify({"status": "error", "message": "No data yet"}), 404

    rebalancer  = output.get("rebalancer", {})
    positions   = state.get("positions", {})
    data        = output.get("data", {})       # Close series per symbol
    allocation  = (output.get("portfolio") or {}).get("allocation", {})
    symbols     = list(positions.keys())

    enriched = {}
    total_current_value = 0.0

    for sym in symbols:
        pos      = positions[sym]
        close_s  = (data.get(sym) or {}).get("Close") or []
        if not close_s:
            continue
        # Build a mini price history (last 30 points) for the drift timeline
        prices = close_s[-30:]
        dates  = ((data.get(sym) or {}).get("Date") or [])[-30:]

        buy_price    = float(pos.get("buy_price", prices[-1] if prices else 1))
        qty          = float(pos.get("quantity", 0))
        target_w     = float(pos.get("target_weight", 0))
        current_p    = float(prices[-1]) if prices else buy_price
        current_val  = current_p * qty
        pnl          = (current_p - buy_price) * qty
        pnl_pct      = ((current_p - buy_price) / buy_price * 100) if buy_price > 0 else 0

        total_current_value += current_val
        enriched[sym] = {
            "buy_price":      round(buy_price, 4),
            "quantity":       round(qty, 4),
            "target_weight":  round(target_w, 4),
            "current_price":  round(current_p, 4),
            "current_value":  round(current_val, 2),
            "pnl":            round(pnl, 2),
            "pnl_pct":        round(pnl_pct, 4),
            "price_history":  [round(float(p), 4) for p in prices],
            "date_history":   [str(d) for d in dates],
        }

    # Compute current weights now total_current_value is known
    drift_timeline = []
    for sym in symbols:
        if sym in enriched:
            cw = (enriched[sym]["current_value"] / total_current_value) if total_current_value > 0 else 0
            enriched[sym]["current_weight"] = round(cw, 4)
            enriched[sym]["drift"] = round(cw - enriched[sym]["target_weight"], 4)

    # Build drift timeline: for each of last 30 dates, compute hypothetical current weight
    # using each day's close vs buy_price (simulates how drift evolved over time)
    max_len = max((len(enriched[s]["price_history"]) for s in enriched), default=0)
    for i in range(max_len):
        day_vals   = {}
        day_date   = None
        for sym in symbols:
            e = enriched.get(sym, {})
            ph = e.get("price_history", [])
            qty = e.get("quantity", 0)
            if i < len(ph):
                day_vals[sym] = ph[i] * qty
                if not day_date and e.get("date_history") and i < len(e["date_history"]):
                    day_date = e["date_history"][i]
        day_total = sum(day_vals.values()) or 1
        pt = {"date": str(day_date)[:10] if day_date else f"D-{max_len - i}"}
        for sym in symbols:
            tw = enriched.get(sym, {}).get("target_weight", 0)
            cw = day_vals.get(sym, 0) / day_total
            pt[f"{sym}_drift"] = round(cw - tw, 4)
            pt[f"{sym}_weight"] = round(cw, 4)
        drift_timeline.append(pt)

    return jsonify({
        "status":               "ok",
        "rebalancer":           rebalancer,
        "positions":            enriched,
        "total_current_value":  round(total_current_value, 2),
        "investment_amount":    float((output.get("inputs") or {}).get("investment_amount", 0)),
        "risk_level":           rebalancer.get("risk_level", "medium"),
        "drift_threshold":      rebalancer.get("drift_threshold", 0.08),
        "drift_timeline":       drift_timeline,
        "symbols":              symbols,
    }), 200


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "symbols": SYMBOLS}), 200


# ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

if __name__ == "__main__":
    print(f"[GrowAI API] Output dir: {OUTPUT_DIR}")
    print(f"[GrowAI API] Starting on http://localhost:5050")
    app.run(host="0.0.0.0", port=5050, debug=True)

