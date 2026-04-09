from __future__ import annotations

from typing import Any, Dict, List, Tuple

import numpy as np
import pandas as pd
import yfinance as yf


class CrashProofAgent:
    CRASH_PERIODS: Dict[str, Tuple[str, str]] = {
        "covid_2020": ("2020-02-15", "2020-04-01"),
        "financial_crisis_2008": ("2008-01-01", "2009-03-01"),
        "dotcom_bust": ("2000-03-01", "2002-10-01"),
        "tech_crash_2022": ("2022-01-01", "2022-10-01"),
    }
    FIXED_SYMBOLS = ["AAPL", "MSFT", "GOOG"]

    @staticmethod
    def _risk_threshold(risk_level: str) -> float:
        base = 0.08
        return {
            "low": base * 0.7,
            "medium": base,
            "high": base * 1.2,
        }.get(str(risk_level).lower().strip(), base)

    @staticmethod
    def _trade_fraction(risk_level: str) -> float:
        return {"low": 0.4, "medium": 0.6, "high": 0.7}.get(str(risk_level).lower().strip(), 0.6)

    @staticmethod
    def _impact_level(improvement: float) -> str:
        if improvement <= 0.0:
            return "NO_IMPACT"
        if improvement > 0.02:
            return "HIGH"
        if improvement > 0.005:
            return "MEDIUM"
        return "LOW"

    @staticmethod
    def _crash_label(crash_name: str) -> str:
        return {
            "covid_2020": "2020 crash",
            "financial_crisis_2008": "2008 crash",
            "dotcom_bust": "dot-com crash",
            "tech_crash_2022": "2022 tech crash",
        }.get(crash_name, crash_name.replace("_", " "))

    @staticmethod
    def _insight(improvement: float, nrp_return: float, market_return: float) -> str:
        if improvement > 0:
            return f"System reduced losses by ~{improvement * 100:.1f}%."
        if improvement == 0:
            if nrp_return > market_return:
                return "Portfolio was already resilient; rebalancing added limited benefit"
            return "Rebalancer maintained similar performance during this crash"
        return "Rebalancer slightly underperformed in this scenario"

    @staticmethod
    def _volatility(prices: pd.DataFrame) -> Dict[str, float]:
        vols: Dict[str, float] = {}
        for sym in prices.columns:
            rets = prices[sym].pct_change().dropna()
            vols[sym] = float(rets.std()) if not rets.empty else 0.0
        return vols

    @staticmethod
    def _nrp_return(prices: pd.DataFrame, weights: Dict[str, float]) -> float:
        if prices.empty:
            return 0.0
        start = prices.iloc[0]
        end = prices.iloc[-1]
        ratio = (end / start).replace([np.inf, -np.inf], np.nan).fillna(1.0)
        return float(sum(weights[s] * float(ratio[s]) for s in prices.columns) - 1.0)

    def _rp_return(
        self,
        prices: pd.DataFrame,
        target_weights: Dict[str, float],
        risk_level: str,
    ) -> float:
        if prices.empty or len(prices) < 2:
            return 0.0
        symbols = list(prices.columns)
        total_value = 1.0
        holdings = {
            s: (total_value * target_weights[s]) / float(prices.iloc[0][s])
            for s in symbols
        }
        threshold = self._risk_threshold(risk_level) * 0.6
        base_trade = self._trade_fraction(risk_level)
        vol_map = self._volatility(prices)

        for i in range(1, len(prices)):
            row = prices.iloc[i]
            values = {s: holdings[s] * float(row[s]) for s in symbols}
            total_value = float(sum(values.values()))
            if total_value <= 0:
                continue
            current_w = {s: values[s] / total_value for s in symbols}
            for s in symbols:
                drift = float(current_w[s] - target_weights[s])
                if abs(drift) < threshold:
                    continue
                vol = float(vol_map.get(s, 0.0))
                vol_boost = 1.0
                if vol > 0.03:
                    vol_boost = min(1.25, 1.0 + ((vol - 0.03) / 0.03) * 0.25)
                trade_fraction = min(1.0, base_trade * vol_boost)
                trade_value = abs(drift) * total_value * trade_fraction
                price = float(row[s])
                if price <= 0:
                    continue
                qty_delta = trade_value / price
                if drift > 0:
                    holdings[s] = max(0.0, holdings[s] - qty_delta)
                else:
                    holdings[s] = holdings[s] + qty_delta

        final_row = prices.iloc[-1]
        final_value = float(sum(holdings[s] * float(final_row[s]) for s in symbols))
        return float(final_value - 1.0)

    @staticmethod
    def _market_return(prices: pd.DataFrame) -> float:
        if prices.empty:
            return 0.0
        eq_w = 1.0 / float(len(prices.columns))
        start = prices.iloc[0]
        end = prices.iloc[-1]
        ratio = (end / start).replace([np.inf, -np.inf], np.nan).fillna(1.0)
        return float(sum(eq_w * float(ratio[s]) for s in prices.columns) - 1.0)

    def _fetch_prices(self, start: str, end: str) -> Tuple[pd.DataFrame, List[str], List[str]]:
        series: Dict[str, pd.Series] = {}
        excluded: List[str] = []
        for sym in self.FIXED_SYMBOLS:
            try:
                df = yf.download(sym, start=start, end=end, progress=False, auto_adjust=True)
                if df is None or df.empty:
                    excluded.append(sym)
                    continue
                if isinstance(df.columns, pd.MultiIndex):
                    df = df.xs(sym, level=1, axis=1)
                if "Close" not in df.columns:
                    excluded.append(sym)
                    continue
                close = pd.to_numeric(df["Close"], errors="coerce").dropna()
                if close.empty:
                    excluded.append(sym)
                    continue
                series[sym] = close
            except Exception:
                excluded.append(sym)
        prices = pd.DataFrame(series).dropna()
        symbols_used = list(prices.columns)
        return prices, symbols_used, excluded

    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        risk_level = str(input_data.get("risk_level", "medium")).lower().strip()
        alloc = ((input_data.get("portfolio") or {}).get("allocation") or {})

        crash_proof: Dict[str, Dict[str, Any]] = {}
        for crash_name, (start, end) in self.CRASH_PERIODS.items():
            prices, symbols_used, excluded = self._fetch_prices(start, end)
            result = {
                "symbols_used": symbols_used,
                "excluded_symbols": excluded,
                "nrp_return": 0.0,
                "rp_return": 0.0,
                "market_return": 0.0,
                "improvement": 0.0,
                "impact_level": "NO_IMPACT",
                "insight": "Rebalancer maintained similar performance during this crash",
                "note": "",
            }

            if len(symbols_used) < 2:
                result["note"] = "Skipped: fewer than 2 valid symbols for this crash period."
                crash_proof[crash_name] = result
                continue

            raw_weights = {}
            for s in symbols_used:
                raw_weights[s] = float(((alloc.get(s) or {}).get("weight", 0.0)))
            if sum(raw_weights.values()) <= 0:
                eq = 1.0 / float(len(symbols_used))
                weights = {s: eq for s in symbols_used}
            else:
                denom = float(sum(raw_weights.values()))
                weights = {s: float(raw_weights[s] / denom) for s in symbols_used}

            nrp = self._nrp_return(prices, weights)
            rp = self._rp_return(prices, weights, risk_level)
            market = self._market_return(prices)
            improvement = float(rp - nrp)

            result.update(
                {
                    "nrp_return": nrp,
                    "rp_return": rp,
                    "market_return": market,
                    "improvement": improvement,
                    "impact_level": self._impact_level(improvement),
                    "insight": self._insight(improvement, nrp, market),
                    "note": "Evaluated with daily rebalance simulation using crash-specific overrides.",
                }
            )
            if improvement > 0:
                result["insight"] = (
                    f"During {self._crash_label(crash_name)}, system reduced losses by ~{improvement * 100:.1f}%."
                )
            crash_proof[crash_name] = result

        improvements = {
            name: float((payload or {}).get("improvement", 0.0))
            for name, payload in crash_proof.items()
        }
        best_case = max(improvements.items(), key=lambda kv: kv[1])[0] if improvements else ""
        worst_case = min(improvements.items(), key=lambda kv: kv[1])[0] if improvements else ""
        avg_improvement = (
            float(sum(improvements.values()) / len(improvements)) if improvements else 0.0
        )

        return {
            "symbols": input_data.get("symbols", []),
            "crash_proof": crash_proof,
            "crash_summary": {
                "best_case": best_case,
                "max_improvement": float(improvements.get(best_case, 0.0)),
                "worst_case": worst_case,
                "avg_improvement": avg_improvement,
            },
        }
