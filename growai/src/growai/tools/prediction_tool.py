from crewai.tools import BaseTool
from typing import Dict, Any

from growai.agents.prediction import PredictionAgent


class PredictionTool(BaseTool):
    name: str = "prediction_tool"
    description: str = "Predict future returns based on engineered features"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = PredictionAgent()
        return agent.run(input_data)