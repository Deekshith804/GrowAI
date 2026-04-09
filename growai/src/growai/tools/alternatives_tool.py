from typing import Any, Dict

from crewai.tools import BaseTool

from growai.agents.alternatives import AlternativesAgent


class AlternativesTool(BaseTool):
    name: str = "alternatives_tool"
    description: str = "Suggest behaviorally similar alternative assets"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = AlternativesAgent()
        return agent.run(input_data)
