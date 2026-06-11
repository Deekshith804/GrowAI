import os
import requests
from dotenv import load_dotenv

load_dotenv()

# OpenRouter (Gemini / Llama via OpenRouter)
OPENROUTER_API_KEY = os.getenv("OPENAI_API_KEY")
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"

# Groq
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

OPENROUTER_MODEL_MAP = {
    "gemini": "google/gemini-2.5-flash",
    "llama":  "meta-llama/llama-3.1-8b-instruct",
}

GROQ_MODEL_MAP = {
    "groq-llama":  "llama-3.3-70b-versatile",
    "groq-llama3": "llama3-8b-8192",
    "groq-mixtral": "mixtral-8x7b-32768",
    "groq-gemma":  "gemma2-9b-it",
}


def call_llm(prompt: str, model: str = "gemini", max_tokens: int = 600) -> str:
    """
    Unified LLM caller. Supports Groq models and OpenRouter models.

    Groq model aliases: groq-llama, groq-llama3, groq-mixtral, groq-gemma
    OpenRouter aliases: gemini, llama
    """
    # ── Groq path ──────────────────────────────────────────────────────────
    if model.startswith("groq"):
        if not GROQ_API_KEY:
            raise Exception("GROQ_API_KEY not set in .env")

        groq_model = GROQ_MODEL_MAP.get(model, GROQ_MODEL_MAP["groq-llama"])
        headers = {
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json",
        }
        data = {
            "model": groq_model,
            "messages": [{"role": "user", "content": prompt}],
            "max_tokens": max_tokens,
            "temperature": 0,
        }
        try:
            res = requests.post(GROQ_URL, headers=headers, json=data, timeout=30)
            res_json = res.json()
            if "choices" not in res_json:
                raise Exception(res_json)
            return res_json["choices"][0]["message"]["content"]
        except Exception as e:
            raise Exception(f"{model} (Groq) failed: {str(e)}")

    # ── OpenRouter path ─────────────────────────────────────────────────────
    if not OPENROUTER_API_KEY:
        raise Exception("OPENAI_API_KEY (OpenRouter) not set in .env")

    or_model = OPENROUTER_MODEL_MAP.get(model, OPENROUTER_MODEL_MAP["gemini"])
    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
    }
    data = {
        "model": or_model,
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": max_tokens,
        "temperature": 0,
    }
    try:
        res = requests.post(OPENROUTER_URL, headers=headers, json=data, timeout=20)
        res_json = res.json()
        if "choices" not in res_json:
            raise Exception(res_json)
        return res_json["choices"][0]["message"]["content"]
    except Exception as e:
        raise Exception(f"{model} (OpenRouter) failed: {str(e)}")