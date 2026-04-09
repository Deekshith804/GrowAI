from crewai.tools import BaseTool
from typing import Dict, Any

from growai.agents.feature_engineering import FeatureEngineeringAgent


class FeatureTool(BaseTool):
    name: str = "feature_tool"
    description: str = "Generate financial features like returns, MA, RSI, volatility"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = FeatureEngineeringAgent()
        return agent.run(input_data)