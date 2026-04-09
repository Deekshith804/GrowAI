from typing import Dict, Any
from growai.utils.validators import validate_data


class ValidationAgent:
    def run(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        cleaned_data, report = validate_data(input_data["data"])

        return {
            "symbols": input_data["symbols"],
            "data": cleaned_data,
            "validation_report": report
        }