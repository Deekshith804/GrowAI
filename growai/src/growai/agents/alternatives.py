from __future__ import annotations

from typing import Any, Dict, List, Tuple

import numpy as np
import pandas as pd
import yfinance as yf


class AlternativesAgent:
    UNIVERSE = ["NVDA", "META", "AMZN", "ORCL", "TSLA", "NFLX"]

    @staticmethod
    def _period_from_duration(duration: str) -> str:
        return {"3mo": "3mo", "6mo": "6mo", "1y": "1y"}.get(str(duration).strip().lower(), "6mo")

    @staticmethod
    def _normalize_rows(rows: Dict[str, List[float]]) -> Dict[str, np.ndarray]:
        if not rows:
            return {}
        symbols = list(rows.keys())
        mat = np.array([rows[s] for s in symbols], dtype=float)
        mins = mat.min(axis=0)
        maxs = mat.max(axis=0)
        denom = np.where((maxs - mins) == 0.0, 1.0, (maxs - mins))
        norm = (mat - mins) / denom
        return {sym: norm[i] for i, sym in enumerate(symbols)}

    @staticmethod
    def _cosine(a: np.ndarray, b: np.ndarray) -> float:
        an = float(np.linalg.norm(a))
        bn = float(np.linalg.norm(b))
        if an <= 0.0 or bn <= 0.0:
            return 0.0
        return float(np.dot(a, b) / (an * bn))

    @staticmethod
    def _from_state_feature(symbol: str, state: Dict[str, Any]) -> List[float] | None:
        eda = (state.get("eda") or {}).get(symbol) or {}
        feat = (state.get("features") or {}).get(symbol) or {}
        pred = (state.get("predictions") or {}).get(symbol) or {}
        rsi_series = feat.get("rsi") if isinstance(feat, dict) else None
        rsi = float(rsi_series[-1]) if isinstance(rsi_series, list) and rsi_series else None
        if rsi is None:
            return None
        return [
            float(eda.get("mean_return", 0.0)),
            float(eda.get("volatility", 0.0)),
            float(pred.get("predicted_return", 0.0)),
            rsi,
        ]

    @staticmethod
    def _from_market_data(df: pd.DataFrame) -> List[float] | None:
        if df is None or df.empty or "Close" not in df.columns:
            return None
        close = pd.to_numeric(df["Close"], errors="coerce").dropna()
        if len(close) < 20:
            return None
        returns = close.pct_change().dropna()
        if returns.empty:
            return None
        delta = close.diff()
        gain = delta.clip(lower=0).rolling(14).mean()
        loss = -delta.clip(upper=0).rolling(14).mean()
        rs = gain / (loss + 1e-9)
        rsi = 100.0 - (100.0 / (1.0 + rs))
        latest_rsi = float(rsi.dropna().iloc[-1]) if not rsi.dropna().empty else 50.0
        mean_return = float(returns.mean())
        vol = float(returns.std())
        predicted_return = mean_return
        return [mean_return, vol, predicted_return, latest_rsi]

    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        symbols = list(input_data.get("symbols") or [])
        duration = self._period_from_duration(str(input_data.get("duration", "6mo")))

        vectors: Dict[str, List[float]] = {}
        for sym in symbols:
            vec = self._from_state_feature(sym, input_data)
            if vec is not None:
                vectors[sym] = vec

        for sym in self.UNIVERSE:
            try:
                df = yf.download(sym, period=duration, progress=False, auto_adjust=True)
                if isinstance(df.columns, pd.MultiIndex):
                    df = df.xs(sym, level=1, axis=1)
                vec = self._from_market_data(df)
                if vec is not None:
                    vectors[sym] = vec
            except Exception:
                continue

        normalized = self._normalize_rows(vectors)
        alternatives: Dict[str, List[str]] = {}
        alternatives_reason: Dict[str, str] = {}

        for sym in symbols:
            if sym not in normalized:
                alternatives[sym] = []
                alternatives_reason[sym] = (
                    f"{sym} alternatives unavailable due to insufficient comparable data"
                )
                continue
            base = normalized[sym]
            scored: List[Tuple[str, float]] = []
            for cand in self.UNIVERSE:
                if cand == sym or cand not in normalized:
                    continue
                scored.append((cand, self._cosine(base, normalized[cand])))
            scored.sort(key=lambda x: x[1], reverse=True)
            alternatives[sym] = [name for name, _ in scored[:2]]
            alternatives_reason[sym] = (
                f"{sym} alternatives selected based on similar return-volatility profile"
            )

        return {
            "symbols": symbols,
            "alternatives": alternatives,
            "alternatives_reason": alternatives_reason,
        }
