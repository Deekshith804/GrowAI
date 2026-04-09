from crewai.tools import BaseTool
from typing import Dict, Any

from growai.agents.finance import FinanceAgent


class FinanceTool(BaseTool):
    name: str = "finance_tool"
    description: str = "Compute financial metrics like return, risk, and Sharpe ratio"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = FinanceAgent()
        return agent.run(input_data)