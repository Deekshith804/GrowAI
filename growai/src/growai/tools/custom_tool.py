from crewai.tools import BaseTool
from typing import Dict, Any

from growai.agents.ingestion import IngestionAgent


class IngestionTool(BaseTool):
    name: str = "ingestion_tool"
    description: str = "Fetch OHLCV financial data for given symbols using yfinance with fallback"

    def _run(self, symbols: list, duration: str = "6mo") -> Dict[str, Any]:
        agent = IngestionAgent()
        raw = agent.fetch_yfinance(symbols, duration=duration)
        failures = raw.pop("__failures__", {}) if isinstance(raw, dict) else {}
        data = raw if isinstance(raw, dict) else {}

        return {
            "symbols": list(data.keys()),
            "data": data,
            "failed_symbols": failures,
            "meta": {
                "source": "yfinance",
                "status": "success" if data else "failed"
            }
        }