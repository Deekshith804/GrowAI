from typing import Any, Dict

from crewai.tools import BaseTool

from growai.agents.crash_proof import CrashProofAgent


class CrashProofTool(BaseTool):
    name: str = "crash_proof_tool"
    description: str = "Stress-test portfolio behavior across historical crash periods"

    def _run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        agent = CrashProofAgent()
        return agent.run(input_data)
