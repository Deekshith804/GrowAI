import numpy as np
from typing import Dict, Any


class PortfolioAgent:
    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        metrics = input_data["finance_metrics"]
        risk_level = str(input_data.get("risk_level", "medium")).lower()
        investment_amount = float(input_data.get("investment_amount", 0.0) or 0.0)
        predictions = input_data.get("predictions") or {}
        confidence = input_data.get("confidence") or {}

        symbols = [s for s in metrics.keys() if s in predictions]
        if not symbols:
            return {
                "symbols": input_data.get("symbols", []),
                "portfolio": {"allocation": {}, "expected_return": 0.0, "volatility": 0.0},
            }

        pred_returns = np.array([float(predictions[s]["predicted_return"]) for s in symbols], dtype=float)
        confs = np.array([float(confidence.get(s, 0.0)) for s in symbols], dtype=float)
        vols = np.array([float(metrics[s]["risk"]) for s in symbols], dtype=float)

        alpha = {"low": 1.8, "medium": 1.2, "high": 0.8}.get(risk_level, 1.2)
        raw_scores = pred_returns / np.power((vols + 1e-6), alpha)
        shifted = raw_scores - float(np.min(raw_scores)) + 1e-6
        scores = shifted * (0.5 + 0.5 * np.clip(confs, 0.0, 1.0))

        # No long allocation where expected return is not positive (aligns with decision).
        long_mask = pred_returns > 0
        if not np.any(long_mask):
            return {
                "symbols": input_data["symbols"],
                "portfolio": {"allocation": {}, "expected_return": 0.0, "volatility": 0.0},
            }

        scores = np.where(long_mask, scores, 0.0)

        denom = float(scores.sum())
        if denom == 0.0 or not np.isfinite(denom):
            weights = np.ones_like(scores) / len(symbols)
            weights = np.where(long_mask, weights, 0.0)
            weights[long_mask] = weights[long_mask] / weights[long_mask].sum()
        else:
            weights = scores / denom

        n_assets = len(symbols)
        min_weight = min(0.08, max(0.02, 0.6 / max(1, n_assets)))
        max_weight = {"low": 0.45, "medium": 0.55, "high": 0.65}.get(risk_level, 0.55)

        for _ in range(3):
            clipped = np.clip(weights, min_weight, max_weight)
            weights = np.where(long_mask, clipped, 0.0)
            renorm = float(weights[long_mask].sum()) if np.any(long_mask) else 0.0
            if renorm > 0:
                weights[long_mask] = weights[long_mask] / renorm

        weights[~long_mask] = 0.0
        active = np.flatnonzero(long_mask)
        if len(active) == 0:
            weights[:] = 0.0
        elif len(active) == 1:
            weights[:] = 0.0
            weights[active[0]] = 1.0
        else:
            s_act = float(weights[active].sum())
            if s_act > 0 and np.isfinite(s_act):
                w_sub = weights[active] / s_act
            else:
                w_sub = np.ones(len(active), dtype=float) / len(active)
            w_sub[-1] = 1.0 - float(np.sum(w_sub[:-1]))
            weights[:] = 0.0
            weights[active] = w_sub

        # Demo / stability: never a single-name book when ≥2 names exist (small sleeve on next-best).
        fallback_min = 0.20
        diversification_fallback_idx: int | None = None
        held = np.flatnonzero(weights > 1e-9)
        if len(held) == 1 and len(symbols) >= 2:
            primary_i = int(held[0])
            others = [i for i in range(len(symbols)) if i != primary_i]
            best_j = max(others, key=lambda i: (float(pred_returns[i]), symbols[i]))
            weights[:] = 0.0
            weights[primary_i] = 1.0 - fallback_min
            weights[best_j] = fallback_min
            diversification_fallback_idx = best_j

        portfolio = {}
        for i, symbol in enumerate(symbols):
            pred_ret = float(pred_returns[i])
            conf = float(confs[i])
            vol = float(vols[i])
            w = float(weights[i])
            dollars = float(investment_amount * w) if investment_amount > 0 else 0.0

            vol_label = "low_vol" if vol <= float(np.median(vols)) else "high_vol"
            trend_label = "bullish_bias" if pred_ret > float(np.median(pred_returns)) else "neutral_bias"
            if w > 0:
                reasoning = (
                    f"{symbol}: score ~ predicted_return / volatility^{alpha:.1f} with confidence stabilization. "
                    f"{trend_label} + {vol_label} at risk_level={risk_level} -> weight={w:.3f}"
                )
                if diversification_fallback_idx is not None and i == diversification_fallback_idx:
                    reasoning += (
                        f" | diversification fallback sleeve ({fallback_min:.0%} min, next-best expected return among peers)"
                    )
                elif diversification_fallback_idx is not None and i != diversification_fallback_idx:
                    reasoning += f" | primary sleeve after diversification floor (~{1.0 - fallback_min:.0%})"
                portfolio[symbol] = {
                    "weight": w,
                    "dollar_allocation": dollars,
                    "predicted_return": pred_ret,
                    "confidence": conf,
                    "volatility": vol,
                    "reasoning": reasoning,
                }

        total_return = float(np.dot(weights, pred_returns))
        total_vol = float(np.dot(weights, vols))

        return {
            "symbols": input_data["symbols"],
            "portfolio": {
                "allocation": portfolio,
                "expected_return": total_return,
                "volatility": total_vol,
            },
        }
