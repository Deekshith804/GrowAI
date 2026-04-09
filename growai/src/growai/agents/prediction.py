import pandas as pd
from typing import Dict, Any


class PredictionAgent:
    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        features = input_data.get("features") or {}
        eda = input_data.get("eda") or {}

        predictions: Dict[str, Dict[str, float]] = {}
        confidence: Dict[str, float] = {}
        backtest: Dict[str, Dict[str, float]] = {}
        prediction_accuracy: Dict[str, float] = {}

        trend_factor = {"bullish": 1.1, "neutral": 1.0, "bearish": 0.9}
        lookback_pred = 20
        lookback_actual = 5
        eps_conf = 1e-6

        def _conf_from_vol(vol: float) -> float:
            # confidence = 1 / (1 + volatility); strict (0, 1)
            c = 1.0 / (1.0 + max(vol, 0.0))
            return float(min(1.0 - eps_conf, max(eps_conf, c)))

        for symbol, symbol_data in features.items():
            if symbol not in eda:
                continue
            df = pd.DataFrame(symbol_data)
            if "returns" not in df.columns or df.empty:
                continue

            trend = str(eda[symbol].get("trend", "neutral"))
            factor = float(trend_factor.get(trend, 1.0))

            recent = df["returns"].tail(lookback_pred)
            if len(recent) == 0:
                recent = pd.Series([0.0], dtype="float64")

            weights = pd.Series(range(1, len(recent) + 1), index=recent.index, dtype="float64")
            weighted_mean = float((recent * weights).sum() / (weights.sum() + 1e-12))
            pred_return = weighted_mean * factor

            vol = float(recent.std())
            conf = _conf_from_vol(vol)

            predictions[symbol] = {"predicted_return": float(pred_return)}
            confidence[symbol] = conf

            actual_recent_return = float(recent.mean()) if len(recent) else 0.0
            last5 = df["returns"].tail(lookback_actual)
            actual_5d_return = float(last5.mean()) if len(last5) else 0.0
            err_5d = float(pred_return - actual_5d_return)
            denom = abs(actual_5d_return) + 0.01
            acc = float(max(0.0, 1.0 - min(abs(err_5d) / denom, 1.0)))

            backtest[symbol] = {
                "actual_recent_return": actual_recent_return,
                "actual_5d_return": actual_5d_return,
                "predicted_return": float(pred_return),
                "prediction_error": float(pred_return - actual_recent_return),
                "prediction_error_5d": err_5d,
            }
            prediction_accuracy[symbol] = acc

        default_conf = _conf_from_vol(0.05)

        for symbol in input_data.get("symbols", []):
            if symbol not in predictions:
                predictions[symbol] = {"predicted_return": 0.0}
                confidence[symbol] = default_conf
                backtest[symbol] = {
                    "actual_recent_return": 0.0,
                    "actual_5d_return": 0.0,
                    "predicted_return": 0.0,
                    "prediction_error": 0.0,
                    "prediction_error_5d": 0.0,
                }
                prediction_accuracy[symbol] = 0.0

        return {
            "symbols": input_data.get("symbols", []),
            "predictions": predictions,
            "confidence": confidence,
            "backtest": backtest,
            "prediction_accuracy": prediction_accuracy,
        }
