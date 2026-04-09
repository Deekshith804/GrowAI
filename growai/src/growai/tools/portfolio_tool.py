from crewai.tools import BaseTool
from typing import Dict, Any

from growai.agents.portfolio import PortfolioAgent


class PortfolioTool(BaseTool):
    name: str = "portfolio_tool"
    description: str = "Optimize portfolio allocation based on return and risk"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = PortfolioAgent()
        return agent.run(input_data)