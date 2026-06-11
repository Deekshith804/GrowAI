from growai.llm.openrouter_client import call_llm


def fallback_llm(prompt: str) -> str:
    """
    Smart fallback:
    1. Groq / Llama-3.3-70b (fast + free)
    2. Groq / Gemma-2 (backup Groq model)
    3. OpenRouter / Gemini Flash (cloud fallback)
    4. OpenRouter / Llama (last cloud resort)
    5. Local Ollama / llama3 (offline final resort)
    """
    text, _model = fallback_llm_with_meta(prompt)
    return text


def fallback_llm_with_meta(prompt: str) -> tuple[str, str]:
    """Return (text, model_name) and print only on successful calls."""

    # Step 1: Groq — Llama 3.3 70B (primary, fastest)
    try:
        text = call_llm(prompt, model="groq-llama", max_tokens=600)
        print("LLM CALLED: groq/llama-3.3-70b-versatile")
        return text, "groq/llama-3.3-70b-versatile"
    except Exception:
        pass

    # Step 2: Groq — Gemma 2 9B (backup Groq model)
    try:
        text = call_llm(prompt, model="groq-gemma", max_tokens=600)
        print("LLM CALLED: groq/gemma2-9b-it")
        return text, "groq/gemma2-9b-it"
    except Exception:
        pass

    # Step 3: OpenRouter — Gemini Flash
    try:
        text = call_llm(prompt, model="gemini", max_tokens=500)
        print("LLM CALLED: openrouter/gemini-2.5-flash")
        return text, "openrouter/gemini-2.5-flash"
    except Exception:
        pass

    # Step 4: OpenRouter — Llama
    try:
        text = call_llm(prompt, model="llama", max_tokens=700)
        print("LLM CALLED: openrouter/llama-3.1-8b")
        return text, "openrouter/llama-3.1-8b"
    except Exception:
        pass

    # Step 5: Local Ollama (final resort)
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
        raise Exception("All LLM providers failed (Groq, OpenRouter, Ollama)")