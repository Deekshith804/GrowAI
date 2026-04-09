from crewai.tools import BaseTool
from typing import Dict, Any

from growai.agents.rebalancer import RebalancerAgent


class RebalancerTool(BaseTool):
    name: str = "rebalancer_tool"
    description: str = "Track drift from target weights and suggest controlled rebalance actions"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = RebalancerAgent()
        return agent.run(input_data)
