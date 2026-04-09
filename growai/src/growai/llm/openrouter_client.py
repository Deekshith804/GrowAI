import os
import requests
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("OPENAI_API_KEY")
BASE_URL = "https://openrouter.ai/api/v1/chat/completions"

MODEL_MAP = {
    "gemini": "google/gemini-2.5-flash",
    "llama": "meta-llama/llama-3.1-8b-instruct"
}


def call_llm(prompt: str, model: str = "gemini", max_tokens: int = 600) -> str:
    """
    Low-token optimized LLM call
    """
    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json"
    }

    data = {
        "model": MODEL_MAP.get(model, MODEL_MAP["gemini"]),
        "messages": [
            {"role": "user", "content": prompt}
        ],
        "max_tokens": max_tokens,
        "temperature": 0
    }

    try:
        res = requests.post(BASE_URL, headers=headers, json=data, timeout=20)
        res_json = res.json()

        if "choices" not in res_json:
            raise Exception(res_json)

        return res_json["choices"][0]["message"]["content"]

    except Exception as e:
        raise Exception(f"{model} failed: {str(e)}")