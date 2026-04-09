import yfinance as yf
import pandas as pd
from typing import Dict, List, Any


class IngestionAgent:
    def fetch_yfinance(self, symbols: List[str], duration: str = "6mo") -> Dict[str, Any]:
        data = {}
        failures: Dict[str, str] = {}

        duration_map = {"3mo": "3mo", "6mo": "6mo", "1y": "1y"}
        period = duration_map.get(str(duration).strip().lower(), "6mo")

        for symbol in symbols:
            try:
                df = yf.download(symbol, period=period, progress=False)

                if df is None:
                    failures[symbol] = "yfinance returned None"
                    continue

                if not isinstance(df, pd.DataFrame):
                    failures[symbol] = f"unexpected yfinance type: {type(df).__name__}"
                    continue

                if df.empty:
                    failures[symbol] = "empty dataframe"
                    continue

                # yfinance can return odd column formats depending on options/version.
                # Ensure we always output a flat schema with a usable "Close" column.
                if isinstance(df.columns, pd.MultiIndex):
                    # Common yfinance format: columns MultiIndex(['Price','Ticker']).
                    # Slice out the current symbol so we end up with columns like:
                    # Open/High/Low/Close/Adj Close/Volume.
                    try:
                        ticker_level = "Ticker" if "Ticker" in (df.columns.names or []) else 1
                        df = df.xs(symbol, level=ticker_level, axis=1)
                    except Exception:
                        # Fallback: keep the "Price" level names.
                        df.columns = [str(c[0]) for c in df.columns]

                if "Close" not in df.columns and "Adj Close" in df.columns:
                    df["Close"] = df["Adj Close"]

                if "Close" not in df.columns:
                    failures[symbol] = "missing Close/Adj Close columns"
                    continue

                df = df.reset_index()

                data[symbol] = df.to_dict(orient="list")

            except Exception as e:
                failures[symbol] = str(e)
                continue

        # Expose failures to callers (tool/orchestrator) without breaking downstream schema.
        data["__failures__"] = failures
        return data