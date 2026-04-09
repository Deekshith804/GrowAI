from growai.llm.openrouter_client import call_llm


def fallback_llm(prompt: str) -> str:
    """
    Smart fallback:
    1. Gemini (cheap + fast)
    2. Llama (backup)
    3. Ollama (local final)
    """

    text, _model = fallback_llm_with_meta(prompt)
    return text


def fallback_llm_with_meta(prompt: str) -> tuple[str, str]:
    """Return (text, model_name) and print only on successful calls."""

    # Step 1: Gemini (low tokens first)
    try:
        text = call_llm(prompt, model="gemini", max_tokens=500)
        print("LLM CALLED: gemini")
        return text, "gemini"
    except Exception:
        pass

    # Step 2: Llama (slightly higher tokens)
    try:
        text = call_llm(prompt, model="llama", max_tokens=700)
        print("LLM CALLED: llama")
        return text, "llama"
    except Exception:
        pass

    # Step 3: Local Ollama (last resort)
    try:
        import requests

        response = requests.post(
            "http://localhost:11434/api/generate",
            json={"model": "llama3", "prompt": prompt, "stream": False},
            timeout=20,
        )
        response.raise_for_status()
        text = response.json()["response"]
        print("LLM CALLED: ollama/llama3")
        return text, "ollama/llama3"
    except Exception:
        raise Exception("All LLM providers failed")