from crewai.tools import BaseTool
from typing import Dict, Any

from growai.agents.meta import MetaAgent


class MetaTool(BaseTool):
    name: str = "meta_tool"
    description: str = "Evaluate final decision based on trust and adjust or reject"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = MetaAgent()
        return agent.run(input_data)