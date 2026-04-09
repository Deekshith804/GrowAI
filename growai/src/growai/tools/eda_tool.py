from crewai.tools import BaseTool
from typing import Dict, Any

from growai.agents.eda import EDAAgent


class EDATool(BaseTool):
    name: str = "eda_tool"
    description: str = "Perform exploratory data analysis on financial features"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = EDAAgent()
        return agent.run(input_data)