from crewai.tools import BaseTool
from typing import Dict, Any

from growai.agents.decision import DecisionAgent


class DecisionTool(BaseTool):
    name: str = "decision_tool"
    description: str = "Generate investment decisions with reasoning"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = DecisionAgent()
        return agent.run(input_data)