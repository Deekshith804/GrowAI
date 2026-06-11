# 🏛️ Sovereign Architect — Intelligence Suite

> **AI-powered stock portfolio analysis and rebalancing dashboard, built with React + Flask + GrowAI (Groq LLM).**

---

## 📌 Overview

**Sovereign Architect** is a full-stack financial intelligence platform that uses a deterministic AI pipeline to analyze a market universe of stocks (AAPL, MSFT, GOOG), generate investment recommendations, score portfolio trust, and suggest rebalancing actions — all in real time.

The user inputs their **investment amount**, **risk level**, and **duration**, and the system returns:
- Per-asset predicted returns and allocation weights
- A trust & confidence score
- Buy / Partial / No-Action decisions per symbol
- Portfolio drift analysis and rebalancing signals
- Interactive charts (Volume, Portfolio Range, Price History)

---

## 🗂️ Project Structure

```
RedZone/
├── backend/                  # Flask REST API server
│   ├── app.py                # API routes: /api/run-analysis, /api/latest, /api/state, /api/rebalancer
│   └── requirements.txt      # Flask, flask-cors, python-dotenv
│
├── frontend/                 # React + Vite dashboard (Sovereign Architect UI)
│   ├── src/
│   │   ├── App.jsx           # Root app — routing, state, data fetching
│   │   ├── pages/
│   │   │   ├── InputPage.jsx         # Investment input form
│   │   │   ├── AnalyzingScreen.jsx   # Loading animation while pipeline runs
│   │   │   ├── MarketAnalysisPage.jsx
│   │   │   ├── PortfolioRiskPage.jsx
│   │   │   └── RebalancerPage.jsx
│   │   ├── components/
│   │   │   ├── Header.jsx, Sidebar.jsx
│   │   │   ├── KPICards.jsx          # Total Investment, Portfolio Value, Exp. Return
│   │   │   ├── PriceChart.jsx        # Interactive price chart per symbol
│   │   │   ├── SecondaryCharts.jsx   # Volume Distribution + Portfolio Range
│   │   │   ├── DecisionTable.jsx     # AI buy/sell/hold decisions
│   │   │   ├── TrustGauge.jsx        # Trust score visualization
│   │   │   ├── RebalancerCard.jsx    # Drift alerts and rebalance actions
│   │   │   ├── HistorySidebar.jsx    # Asset price history panel
│   │   │   ├── FeaturesPanel.jsx     # ML feature importances
│   │   │   ├── InsightsPanel.jsx
│   │   │   ├── DataTable.jsx
│   │   │   └── StockCards.jsx
│   │   └── utils/
│   │       └── calculations.js       # Metrics: returns, volatility, Sharpe ratio
│   └── vite.config.js        # Vite + React + Tailwind, proxies /api → :5050
│
└── growai/                   # GrowAI deterministic AI pipeline (crewAI-based)
    ├── .env                  # API keys (GROQ_API_KEY, OPENAI_API_KEY)
    ├── src/growai/
    │   ├── pipeline/         # Deterministic analysis pipeline
    │   ├── llm/
    │   │   ├── openrouter_client.py  # Groq + OpenRouter LLM caller
    │   │   └── fallback.py           # Multi-provider fallback chain
    │   ├── agents/           # crewAI agent definitions
    │   ├── tools/            # Custom analysis tools
    │   └── main.py           # Pipeline entry point + output serializer
    └── output/
        ├── output.json           # Latest analysis result
        └── portfolio_state.json  # Persisted portfolio positions
```

---

## ⚙️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, Recharts |
| **Backend** | Python, Flask 3, Flask-CORS |
| **AI Pipeline** | GrowAI (crewAI-based), deterministic ML pipeline |
| **LLM Provider** | **Groq** (primary) → OpenRouter → Ollama (fallback) |
| **LLM Models** | Llama 3.3 70B, Gemma 2 9B, Gemini Flash, Llama 3.1 8B |
| **Market Data** | yFinance (real-time stock prices) |
| **ML** | scikit-learn (prediction), pandas/numpy (EDA) |

---

## 🚀 Getting Started

### Prerequisites
- Python ≥ 3.10
- Node.js ≥ 18
- A [Groq API key](https://console.groq.com) (free)

### 1. Backend Setup

```bash
cd backend
pip install -r requirements.txt
python app.py
# Starts Flask on http://localhost:5050
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
# Starts Vite on http://localhost:5173
```

### 3. API Keys

Create `growai/.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
# Optional fallback:
# OPENAI_API_KEY=your_openrouter_key_here
```

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/run-analysis` | Run the full AI pipeline. Body: `{ amount, risk, duration }` |
| `GET` | `/api/latest` | Fetch the most recent analysis output |
| `GET` | `/api/state` | Fetch current portfolio state (positions) |
| `GET` | `/api/rebalancer` | Enriched rebalancer data with drift timeline |
| `GET` | `/api/health` | Health check — returns `{ status: "ok", symbols: [...] }` |

**Example request:**
```bash
curl -X POST http://localhost:5050/api/run-analysis \
  -H "Content-Type: application/json" \
  -d '{"amount": 100000, "risk": "medium", "duration": "6mo"}'
```

---

## 🧠 AI Pipeline Flow

```
User Input (amount, risk, duration)
        │
        ▼
  Market Data Fetch (yFinance)
        │
        ▼
  EDA + Feature Engineering
        │
        ▼
  ML Prediction (scikit-learn)
        │
        ▼
  LLM Insight Generation (Groq → OpenRouter → Ollama)
        │
        ▼
  Portfolio Allocation + Trust Score
        │
        ▼
  Decision Engine (FULL_INVEST / PARTIAL / NO_ACTION)
        │
        ▼
  Rebalancer (drift detection + action recommendations)
        │
        ▼
  Output → output.json → Frontend Dashboard
```

---

## 🤖 LLM Fallback Chain

The system automatically falls back if a provider is unavailable:

```
1. 🟢 Groq / Llama-3.3-70b-versatile   ← Primary (fastest, free)
2. 🟢 Groq / Gemma-2-9b-it             ← Backup Groq model
3. 🟡 OpenRouter / Gemini 2.5 Flash    ← Cloud fallback
4. 🟡 OpenRouter / Llama 3.1-8B        ← Last cloud resort
5. 🔴 Local Ollama / llama3            ← Offline final resort
```

---

## 📊 Dashboard Pages

| Page | Description |
|---|---|
| **Overview** | KPI cards, allocation tiles, decision strip, market outlook |
| **Market Analysis** | Price charts, volume, technical indicators per symbol |
| **Portfolio Risk** | Volatility, Sharpe ratio, drawdown, correlation heatmap |
| **Rebalancer** | Drift timeline, buy/sell/hold actions, current vs target weights |
| **Decision Engine** | Full AI decision table with confidence scores per asset |
| **Tech Features** | ML feature importance and prediction breakdown |
| **Asset History** | Sliding sidebar with historical price timeline |

---

## 📁 Output Files

After each analysis run, two files are saved inside `growai/output/`:

- **`output.json`** — Full analysis result including: portfolio allocation, trust score, decisions, ML predictions, feature data, historical OHLCV series.
- **`portfolio_state.json`** — Snapshot of portfolio positions used by the rebalancer (buy price, quantity, target weights).

---

## 🔒 Notes

- **Not financial advice.** This tool is for educational and research purposes only. Always consult a qualified financial advisor before making investment decisions.
- Market data is fetched live via `yfinance` on every analysis run.
- The pipeline is **deterministic** — same inputs will produce consistent outputs for a given day's market data.

---

## 👨‍💻 Author

Built with ❤️ using **React**, **Flask**, **GrowAI**, and **Groq**.
