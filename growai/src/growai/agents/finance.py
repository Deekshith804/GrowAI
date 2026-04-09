import numpy as np
from typing import Dict, Any


class FinanceAgent:
    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        predictions = input_data["predictions"]
        confidence = input_data["confidence"]

        finance_metrics = {}

        for symbol in predictions:
            ret = predictions[symbol]["predicted_return"]
            conf = confidence[symbol]

            # proxy risk = inverse confidence
            risk = float(1 / (conf + 1e-6))

            # Sharpe-like ratio (risk-adjusted return)
            sharpe = float(ret / (risk + 1e-6))

            finance_metrics[symbol] = {
                "expected_return": float(ret),
                "risk": risk,
                "sharpe_ratio": sharpe
            }

        return {
            "symbols": input_data["symbols"],
            "finance_metrics": finance_metrics
        }