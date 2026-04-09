import pandas as pd
from typing import Dict, Any


class FeatureEngineeringAgent:
    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        data = input_data["data"]
        features = {}

        for symbol, symbol_data in data.items():
            df = pd.DataFrame(symbol_data)

            # Basic features
            df["returns"] = df["Close"].pct_change()

            # Rolling stats
            df["ma_10"] = df["Close"].rolling(window=10).mean()
            df["ma_20"] = df["Close"].rolling(window=20).mean()
            df["volatility"] = df["returns"].rolling(window=10).std()

            # RSI (simple version)
            delta = df["Close"].diff()
            gain = delta.clip(lower=0).rolling(14).mean()
            loss = -delta.clip(upper=0).rolling(14).mean()
            rs = gain / (loss + 1e-9)
            df["rsi"] = 100 - (100 / (1 + rs))

            df = df.fillna(0)

            features[symbol] = df.to_dict(orient="list")

        return {
            "symbols": input_data["symbols"],
            "features": features
        }