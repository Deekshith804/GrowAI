from crewai.tools import BaseTool
from typing import Dict, Any

from growai.agents.insight import InsightAgent


class InsightTool(BaseTool):
    name: str = "insight_tool"
    description: str = "Generate structured insights from EDA results"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = InsightAgent()
        return agent.run(input_data)