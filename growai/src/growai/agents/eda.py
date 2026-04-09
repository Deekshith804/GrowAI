import pandas as pd
from typing import Dict, Any


class EDAAgent:
    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        features = input_data["features"]
        eda = {}

        for symbol, symbol_data in features.items():
            df = pd.DataFrame(symbol_data)

            eda[symbol] = {
                "mean_return": float(df["returns"].mean()),
                "volatility": float(df["returns"].std()),
                "max_return": float(df["returns"].max()),
                "min_return": float(df["returns"].min()),
                "trend": "bullish" if df["ma_10"].iloc[-1] > df["ma_20"].iloc[-1] else "bearish"
            }

        return {
            "symbols": input_data["symbols"],
            "eda": eda
        }