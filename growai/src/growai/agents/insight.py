from __future__ import annotations

from typing import Any, Dict

from growai.llm.fallback import fallback_llm_with_meta

class InsightAgent:
    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        eda = input_data["eda"]
        insights: Dict[str, Dict[str, str]] = {}

        for symbol, stats in eda.items():
            trend = stats["trend"]
            mean_return = stats["mean_return"]
            volatility = stats["volatility"]

            if trend == "bullish" and mean_return > 0:
                outlook = "strong_growth"
            elif trend == "bearish" and mean_return < 0:
                outlook = "decline"
            else:
                outlook = "neutral"

            risk_level = "high" if volatility > 0.02 else "moderate"

            insights[symbol] = {
                "trend": trend,
                "outlook": outlook,
                "risk_level": risk_level,
            }

        # LLM is used ONLY for explanation text (core logic remains deterministic).
        prompt = (
            "Summarize these computed market insights in 2-3 concise sentences. "
            "Do not invent numbers or symbols not present.\n\n"
            f"Insights (computed): {insights}"
        )
        llm_explanation = ""
        llm_used = False
        llm_model = ""
        if insights:
            llm_explanation, llm_model = fallback_llm_with_meta(prompt)
            llm_used = True

        return {
            "symbols": input_data["symbols"],
            "insights": insights,
            "llm_explanation": llm_explanation,
            "llm_used": llm_used,
            "llm_model": llm_model,
        }