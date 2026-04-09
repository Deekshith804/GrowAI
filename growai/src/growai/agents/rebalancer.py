from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List


class RebalancerAgent:
    def __init__(self, state_path: str = "output/portfolio_state.json") -> None:
        self.state_path = Path(state_path)

    def _load_state(self) -> Dict[str, Any]:
        if not self.state_path.exists():
            return {}
        try:
            return json.loads(self.state_path.read_text(encoding="utf-8"))
        except Exception:
            return {}

    def _save_state(self, state: Dict[str, Any]) -> None:
        self.state_path.parent.mkdir(parents=True, exist_ok=True)
        self.state_path.write_text(json.dumps(state, indent=2), encoding="utf-8")

    @staticmethod
    def _portfolio_symbols(allocation: Dict[str, Any]) -> List[str]:
        """Canonical symbols: exactly those with an allocation (stable order)."""
        return sorted((k for k in allocation if float((allocation[k] or {}).get("weight", 0.0)) > 0), key=str)

    @staticmethod
    def _drift_threshold(risk_level: str) -> float:
        """Tighter threshold for low risk (react sooner); looser for high risk (avoid churn)."""
        return {"low": 0.05, "medium": 0.08, "high": 0.12}.get(
            str(risk_level).lower().strip(), 0.08
        )

    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        allocation = ((input_data.get("portfolio") or {}).get("allocation") or {})
        portfolio_symbols = self._portfolio_symbols(allocation)
        data = input_data.get("data") or {}
        features = input_data.get("features") or {}
        investment_amount = float(input_data.get("investment_amount", 0.0) or 0.0)
        eda = input_data.get("eda") or {}
        risk_level = str(input_data.get("risk_level", "medium")).lower().strip()
        drift_threshold = self._drift_threshold(risk_level)

        first_run = not self.state_path.exists()
        previous = self._load_state()
        prev_positions: Dict[str, Any] = dict((previous.get("positions") or {}))
        print("STATE_INITIALIZED" if first_run else "STATE_LOADED")

        if not portfolio_symbols:
            # Keep historical holdings state intact; no allocation in this run should not
            # erase prior portfolio tracking context.
            return {
                "symbols": list(input_data.get("symbols") or []),
                "rebalancer": {
                    "status": "NO_ACTION",
                    "actions": {},
                    "reason": "No portfolio allocation; nothing to track.",
                    "drift": {},
                    "state_symbols": [],
                    "risk_level": risk_level,
                    "drift_threshold": drift_threshold,
                },
            }

        if first_run:
            new_positions: Dict[str, Any] = {}
            for symbol in portfolio_symbols:
                alloc_row = allocation[symbol]
                weight = float(alloc_row.get("weight", 0.0))
                feat_close = (features.get(symbol) or {}).get("Close")
                close_series = (data.get(symbol) or {}).get("Close") or []
                if isinstance(feat_close, list) and feat_close:
                    latest_price = float(feat_close[-1])
                elif feat_close is not None:
                    latest_price = float(feat_close)
                elif close_series:
                    latest_price = float(close_series[-1])
                else:
                    raise RuntimeError(f"rebalancer: missing Close series for allocated symbol {symbol}")
                if latest_price <= 0:
                    raise RuntimeError(f"rebalancer: invalid price for {symbol}")
                qty = (
                    float((investment_amount * weight) / latest_price)
                    if investment_amount > 0
                    else 0.0
                )
                new_positions[symbol] = {
                    "target_weight": weight,
                    "buy_price": latest_price,
                    "quantity": qty,
                }
            self._save_state({"positions": new_positions})
            return {
                "symbols": list(input_data.get("symbols") or []),
                "rebalancer": {
                    "status": "INITIALIZED",
                    "actions": {},
                    "reason": "Portfolio baseline created",
                    "drift": {},
                    "state_symbols": list(new_positions.keys()),
                    "risk_level": risk_level,
                    "drift_threshold": drift_threshold,
                },
            }

        target_weights: Dict[str, float] = {}
        buy_prices: Dict[str, float] = {}
        quantities: Dict[str, float] = {}
        current_values: Dict[str, float] = {}

        for symbol in portfolio_symbols:
            alloc_row = allocation[symbol]
            tw = float(alloc_row.get("weight", 0.0))
            feat_close = (features.get(symbol) or {}).get("Close")
            close_series = (data.get(symbol) or {}).get("Close") or []
            if isinstance(feat_close, list) and feat_close:
                latest_price = float(feat_close[-1])
            elif feat_close is not None:
                latest_price = float(feat_close)
            elif close_series:
                latest_price = float(close_series[-1])
            else:
                raise RuntimeError(f"rebalancer: missing Close series for allocated symbol {symbol}")
            if latest_price <= 0:
                raise RuntimeError(f"rebalancer: invalid price for {symbol}")

            meta = prev_positions.get(symbol) or {}
            bp = float(meta.get("buy_price", latest_price))
            qty = float(meta.get("quantity", 0.0))

            # Source-of-truth for drift is mark-to-market holdings:
            # current_value = stored_quantity * latest_close.
            # Only onboard brand-new symbols that do not exist in saved state.
            if symbol not in prev_positions:
                bp = latest_price
                qty = (
                    float((investment_amount * tw) / latest_price)
                    if investment_amount > 0
                    else 0.0
                )

            target_weights[symbol] = tw
            buy_prices[symbol] = bp
            quantities[symbol] = qty
            current_values[symbol] = max(0.0, qty * latest_price)

        total_value = float(sum(current_values.values()))
        drift_map: Dict[str, float] = {}

        if total_value <= 0:
            return {
                "symbols": list(input_data.get("symbols") or []),
                "rebalancer": {
                    "status": "HOLD",
                    "actions": {},
                    "reason": "Insufficient portfolio state to rebalance.",
                    "drift": {sym: 0.0 for sym in portfolio_symbols},
                    "state_symbols": portfolio_symbols.copy(),
                    "risk_level": risk_level,
                    "drift_threshold": drift_threshold,
                },
            }

        for symbol in portfolio_symbols:
            cw = current_values[symbol] / total_value
            drift_map[symbol] = float(cw - target_weights[symbol])

        print(
            f"[rebalancer] risk_level={risk_level} drift_threshold={drift_threshold:.4f} "
            f"(|drift| must be >= {drift_threshold:.4f} to consider rebalance actions)"
        )
        drift_diagnostics: Dict[str, Dict[str, Any]] = {}
        for symbol in portfolio_symbols:
            d = drift_map[symbol]
            ad = abs(d)
            eligible = ad >= drift_threshold
            drift_diagnostics[symbol] = {
                "drift": d,
                "abs_drift": ad,
                "threshold": drift_threshold,
                "drift_amount": d * total_value,
                "eligible_for_action": eligible,
            }
            state = "eligible" if eligible else "below_threshold"
            print(
                f"[rebalancer] {symbol}: drift={d:+.4f} |drift|={ad:.4f} vs threshold={drift_threshold:.4f} -> {state}"
            )

        actions: Dict[str, str] = {}
        reasons: List[str] = []
        status = "NO_ACTION"
        max_abs_imbalance = max((abs(v) for v in drift_map.values()), default=0.0)

        for symbol in portfolio_symbols:
            current_value = current_values[symbol]
            drift = drift_map[symbol]
            abs_drift = abs(drift)

            if abs_drift < drift_threshold:
                continue

            close_series = (data.get(symbol) or {}).get("Close") or []
            current_price = float(close_series[-1]) if close_series else 0.0
            buy_price = buy_prices.get(symbol, current_price)
            in_profit = current_price > buy_price

            vol = float((eda.get(symbol) or {}).get("volatility", 0.0))
            action_scale = 0.5 if vol > 0.03 else 1.0
            drift_value = abs_drift * total_value

            if in_profit and drift > 0:
                sell_amount = drift_value * 0.5 * action_scale
                if sell_amount > 0:
                    actions[symbol] = (
                        f"{symbol} has grown more than expected by {abs_drift*100:.1f}% "
                        f"(about ₹{drift_value:.0f} above target). Suggested to reduce by ₹{sell_amount:.0f}."
                    )
                    status = "REBALANCE"
                    reasons.append(f"{symbol} has grown more than expected, so a small reduction is suggested.")
            elif not in_profit and drift > 0:
                actions[symbol] = (
                    f"{symbol} has grown more than expected by {abs_drift*100:.1f}% "
                    f"(about ₹{drift_value:.0f} above target), but is currently in loss -> avoid selling."
                )
                status = "HOLD"
                reasons.append(f"{symbol} is above target but in loss, so selling is avoided.")
            else:
                buy_amount = drift_value * 0.5 * action_scale
                if buy_amount > 0:
                    actions[symbol] = (
                        f"{symbol} is slightly lower than expected by {abs_drift*100:.1f}% "
                        f"(about ₹{drift_value:.0f} below target). Suggested to add ₹{buy_amount:.0f}."
                    )
                    if status != "REBALANCE":
                        status = "HOLD"
                    reasons.append(f"{symbol} is slightly lower than expected, so a small top-up is suggested.")

        updated_positions = {
            sym: {
                "target_weight": float(target_weights[sym]),
                "buy_price": float(buy_prices[sym]),
                "quantity": float(quantities[sym]),
            }
            for sym in portfolio_symbols
        }
        has_new_symbols = any(sym not in prev_positions for sym in portfolio_symbols)
        if has_new_symbols:
            merged_positions: Dict[str, Any] = dict(prev_positions)
            for sym in portfolio_symbols:
                if sym not in merged_positions:
                    merged_positions[sym] = updated_positions[sym]
            self._save_state({"positions": merged_positions})

        if set(drift_map.keys()) != set(portfolio_symbols):
            raise RuntimeError("rebalancer: drift keys must match portfolio symbols")
        state_keys = set((prev_positions if not has_new_symbols else merged_positions).keys())
        if not set(portfolio_symbols).issubset(state_keys):
            raise RuntimeError("rebalancer: saved state keys must match portfolio symbols")

        if reasons:
            reason = " ".join(reasons)
        elif max_abs_imbalance > 0:
            reason = "Minor imbalance detected, but not enough to act."
        else:
            reason = "Portfolio is well balanced. No changes needed."
        return {
            "symbols": list(input_data.get("symbols") or []),
            "rebalancer": {
                "status": status if actions else "NO_ACTION",
                "actions": actions,
                "reason": reason,
                "drift": drift_map,
                "state_symbols": portfolio_symbols.copy(),
                "risk_level": risk_level,
                "drift_threshold": drift_threshold,
                "drift_diagnostics": drift_diagnostics,
            },
        }
