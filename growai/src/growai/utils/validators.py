import pandas as pd
from typing import Dict, Tuple, Any


def validate_data(data: Dict) -> Tuple[Dict, Dict]:
    """
    Validates and cleans OHLCV data.

    Args:
        data: {symbol: {column: list}}

    Returns:
        cleaned_data: same structure after cleaning
        report: validation summary
    """

    cleaned_data = {}
    report = {}

    for symbol, symbol_data in data.items():
        try:
            df = pd.DataFrame(symbol_data)

            initial_rows = len(df)

            # Drop rows with missing essential values
            df = df.dropna(subset=["Close"])

            # Fill remaining NaNs forward
            df = df.ffill()

            # Remove duplicates
            df = df.drop_duplicates()

            final_rows = len(df)

            cleaned_data[symbol] = df.to_dict(orient="list")

            report[symbol] = {
                "initial_rows": initial_rows,
                "final_rows": final_rows,
                "rows_removed": initial_rows - final_rows,
                "status": "clean"
            }

        except Exception as e:
            report[symbol] = {
                "status": "failed",
                "error": str(e)
            }

    return cleaned_data, report