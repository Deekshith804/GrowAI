from crewai.tools import BaseTool
from typing import Dict, Any

from growai.agents.trust import TrustAgent


class TrustTool(BaseTool):
    name: str = "trust_tool"
    description: str = "Compute trust score based on data quality, model confidence, and signal consistency"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = TrustAgent()
        return agent.run(input_data)