/**
 * calculations.js
 * ───────────────
 * Works with BOTH:
 *   1) The legacy "full" JSON (has `data[symbol].Date/Close/…` arrays + `eda`)
 *   2) The compact growai JSON (has `summary_stats`, `features`, `trust.trust_score`, etc.)
 */

/* ── helpers ────────────────────────────────────────────────────────────────── */

export function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

export function formatINR(value) {
  if (value >= 100000) return `$${(value / 100000).toFixed(2)}L`;
  return `$${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function getRiskGaugeWidth(level) {
  return { low: 25, medium: 55, high: 85 }[level?.toLowerCase()] || 50;
}

/* ── Detect format ──────────────────────────────────────────────────────────── */

function isLegacyFormat(data) {
  // Legacy format has `data` key with per-symbol arrays
  return data && data.data && typeof data.data === 'object' && !Array.isArray(data.data);
}

function getInvestment(data) {
  // Legacy: data.investment_amount   |  New: data.inputs.investment_amount
  return data.investment_amount || data.inputs?.investment_amount || 100000;
}

function getRisk(data) {
  return data.risk_level || data.inputs?.risk_level || 'medium';
}

function getDuration(data) {
  return data.duration || data.inputs?.duration || '6mo';
}

function getEda(data) {
  // Legacy: data.eda   |  New: data.summary_stats
  return data.eda || data.summary_stats || {};
}

function getTrustScore(data) {
  // Legacy: data.trust_score   |  New: data.trust.trust_score
  return data.trust_score || data.trust?.trust_score || 0;
}

function getTrustComponents(data) {
  return data.components || data.trust?.components || {};
}

/* ── calculateMetrics ───────────────────────────────────────────────────────── */

export function calculateMetrics(data) {
  if (!data) return null;

  const symbols         = data.symbols || [];
  const investment      = getInvestment(data);
  const risk_level      = getRisk(data);
  const duration        = getDuration(data);
  const portfolio       = data.portfolio || {};
  const eda             = getEda(data);
  const predictions     = data.predictions || {};
  const decision        = data.decision || {};
  const features        = data.features || {};
  const trustScore      = getTrustScore(data);
  const legacy          = isLegacyFormat(data);
  const prediction_accuracy = data.prediction_accuracy || {};

  // Finance metrics: in legacy format they're top-level; in new, derive from portfolio.allocation
  const finMetrics = data.finance_metrics || {};

  const stockMetrics = {};

  symbols.forEach(symbol => {
    const alloc = portfolio?.allocation?.[symbol] || {};
    const edaSym = eda[symbol] || {};
    const feat = features[symbol] || {};

    if (legacy) {
      // ── Legacy format: has full historical arrays ──
      const stockData = data.data[symbol];
      if (!stockData) return;

      const closes  = stockData.Close || [];
      const opens   = stockData.Open  || [];
      const highs   = stockData.High  || [];
      const lows    = stockData.Low   || [];
      const volumes = stockData.Volume || [];
      const dates   = stockData.Date  || [];

      const latestClose = closes[closes.length - 1] || 0;
      const firstClose  = closes[0] || 1;
      const prevClose   = closes[closes.length - 2] || firstClose;
      const pctChange   = ((latestClose - firstClose) / firstClose) * 100;
      const dailyChange = ((latestClose - prevClose) / prevClose) * 100;

      stockMetrics[symbol] = {
        latestClose, prevClose, firstClose, pctChange, dailyChange,
        maxHigh: Math.max(...highs),
        minLow:  Math.min(...lows),
        trend: edaSym.trend || (pctChange > 0 ? 'bullish' : 'bearish'),
        volatility: edaSym.volatility || 0,
        weight: alloc.weight || 0,
        dollarAllocation: alloc.dollar_allocation || 0,
        reasoning: alloc.reasoning || '',
        predictedReturn: predictions[symbol]?.predicted_return || 0,
        confidenceScore: (data.confidence?.[symbol] != null)
          ? data.confidence[symbol]
          : (alloc.confidence != null ? alloc.confidence * 100 : 0),
        sharpeRatio: finMetrics[symbol]?.sharpe_ratio || 0,
        action: decision.actions?.[symbol]?.action || 'HOLD',
        actionSize: decision.actions?.[symbol]?.size || '',
        dates, closes, highs, lows, volumes,
      };
    } else {
      // ── New compact format: feature snapshot only ──
      const latestClose = feat.Close || 0;
      const pctChange   = (edaSym.mean_return || 0) * 252 * 100;
      const dailyChange = (feat.returns || 0) * 100;

      stockMetrics[symbol] = {
        latestClose,
        prevClose: latestClose,
        firstClose: latestClose,
        pctChange,
        dailyChange,
        maxHigh: feat.High || latestClose,
        minLow:  feat.Low  || latestClose,
        trend: edaSym.trend || 'neutral',
        volatility: edaSym.volatility || feat.volatility || 0,
        weight: alloc.weight || 0,
        dollarAllocation: alloc.dollar_allocation || 0,
        reasoning: alloc.reasoning || '',
        predictedReturn: predictions[symbol]?.predicted_return || 0,
        confidenceScore: (alloc.confidence || 0) * 100,
        sharpeRatio: finMetrics[symbol]?.sharpe_ratio || 0,
        action: decision.actions?.[symbol]?.action || 'HOLD',
        actionSize: decision.actions?.[symbol]?.size || '',
        dates: [], closes: [], highs: [], lows: [], volumes: [],
      };
    }
  });

  // Portfolio value
  let portfolioValue = investment;
  let totalPctChange = 0;
  if (legacy) {
    let actualVal = 0;
    symbols.forEach(sym => {
      const m = stockMetrics[sym];
      if (!m?.firstClose) return;
      const shares = m.dollarAllocation / m.firstClose;
      actualVal += shares * m.latestClose;
    });
    if (actualVal > 0) {
      portfolioValue = actualVal;
      totalPctChange = ((actualVal - investment) / investment) * 100;
    }
  } else {
    const expRet = portfolio.expected_return || 0;
    portfolioValue = investment * (1 + expRet * 252);
    totalPctChange = ((portfolioValue - investment) / investment) * 100;
  }

  return {
    symbols,
    investment_amount: investment,
    risk_level,
    duration,
    stockMetrics,
    portfolioValue,
    totalPctChange,
    expectedDailyReturn: portfolio.expected_return || 0,
    portfolioVolatility: portfolio.volatility || 0,
    trustScore,
    finalDecision: data.final_decision || {},
    overallConfidence: decision.overall_confidence || 0,
    llmExplanation: data.llm_explanation || decision.llm_explanation || '',
  };
}

/* ── generateInsights ───────────────────────────────────────────────────────── */

export function generateInsights(data, metrics) {
  if (!data || !metrics) return [];
  const insights = [];
  const eda = getEda(data);

  (data.symbols || []).forEach(symbol => {
    const m      = metrics.stockMetrics[symbol];
    const iData  = data.insights?.[symbol] || eda[symbol] || {};
    const alloc  = data.portfolio?.allocation?.[symbol] || {};

    const outlookMap = {
      strong_growth:   'Strong growth outlook',
      moderate_growth: 'Moderate growth expected',
      neutral:         'Neutral outlook detected',
      high_risk:       'Elevated risk detected',
    };

    insights.push({
      symbol,
      type: 'trend',
      label: m?.trend === 'bullish' ? 'Bullish Trend' : m?.trend === 'bearish' ? 'Bearish Signal' : 'Neutral',
      title: outlookMap[iData.outlook] || (m?.trend === 'bullish' ? 'Strong growth outlook' : 'Neutral outlook detected'),
      body: '', // No formula text
      color: m?.trend === 'bullish' ? 'bullish' : m?.trend === 'bearish' ? 'bearish' : 'neutral',
    });
  });

  const fd = data.final_decision || {};
  insights.push({
    symbol: 'PORTFOLIO',
    type: 'strategic',
    label: 'Strategic Summary',
    title: fd.status || 'Hold',
    body: fd.reason || '',
    trustScore: fd.trust_score || getTrustScore(data),
    color: 'info',
  });

  return insights;
}

/* ── filterData (only for legacy format with arrays) ────────────────────────── */

export function filterData(data, selectedSymbols, dateRange) {
  if (!data) return data;
  if (!isLegacyFormat(data)) return { ...data, symbols: selectedSymbols.length ? selectedSymbols : data.symbols };

  const filtered = { ...data, data: {}, symbols: selectedSymbols.length ? selectedSymbols : data.symbols };

  filtered.symbols.forEach(symbol => {
    const stockData = data.data[symbol];
    if (!stockData) return;
    const { Date: dates, Close, High, Low, Open, Volume, returns } = stockData;

    let startIdx = 0, endIdx = dates.length - 1;

    if (dateRange?.start) {
      const s = new Date(dateRange.start);
      for (let i = 0; i < dates.length; i++) { if (new Date(dates[i]) >= s) { startIdx = i; break; } }
    }
    if (dateRange?.end) {
      const e = new Date(dateRange.end);
      for (let i = dates.length - 1; i >= 0; i--) { if (new Date(dates[i]) <= e) { endIdx = i; break; } }
    }

    filtered.data[symbol] = {
      Date:    dates.slice(startIdx, endIdx + 1),
      Close:   Close.slice(startIdx, endIdx + 1),
      High:    High.slice(startIdx, endIdx + 1),
      Low:     Low.slice(startIdx, endIdx + 1),
      Open:    Open ? Open.slice(startIdx, endIdx + 1) : [],
      Volume:  Volume ? Volume.slice(startIdx, endIdx + 1) : [],
      returns: returns ? returns.slice(startIdx, endIdx + 1) : [],
    };
  });

  return filtered;
}

/* ── Chart builders (legacy only) ───────────────────────────────────────────── */

export function buildChartData(filteredData) {
  if (!filteredData || !isLegacyFormat(filteredData)) return [];
  const symbols = filteredData.symbols;
  const primary = filteredData.data[symbols[0]];
  if (!primary) return [];

  return primary.Date.map((date, i) => {
    const point = { date: formatDate(date), rawDate: date };
    symbols.forEach(sym => {
      const d = filteredData.data[sym];
      point[sym] = d?.Close?.[i] != null ? parseFloat(d.Close[i].toFixed(2)) : null;
    });
    return point;
  });
}

export function buildVolumeData(filteredData) {
  if (!filteredData || !isLegacyFormat(filteredData)) return [];
  const sym = filteredData.symbols[0];
  const d = filteredData.data[sym];
  if (!d?.Volume) return [];
  const step = Math.max(1, Math.floor(d.Date.length / 20));
  return d.Date.filter((_, i) => i % step === 0).map((date, idx) => ({
    date: formatDate(date),
    volume: Math.round(d.Volume[idx * step] / 1e6 * 10) / 10,
  }));
}

export function buildPortfolioRangeData(filteredData, investment) {
  if (!filteredData || !isLegacyFormat(filteredData)) return [];
  const symbols = filteredData.symbols;
  const allData = filteredData.data;
  const primary = allData[symbols[0]];
  if (!primary) return [];

  const dates = primary.Date;
  const initialPrices = {};
  symbols.forEach(sym => { initialPrices[sym] = allData[sym]?.Close?.[0] || 1; });

  const step = Math.max(1, Math.floor(dates.length / 30));
  return dates.filter((_, i) => i % step === 0).map((date, idx) => {
    const i = idx * step;
    let value = 0;
    symbols.forEach(sym => {
      const alloc = filteredData.portfolio?.allocation?.[sym]?.dollar_allocation || (investment / symbols.length);
      value += (alloc / initialPrices[sym]) * (allData[sym]?.Close?.[i] || 0);
    });
    return { date: formatDate(date), value: parseFloat(value.toFixed(2)) };
  });
}

export function buildTableRows(filteredData) {
  if (!filteredData) return [];
  if (!isLegacyFormat(filteredData)) return []; // no historical rows in compact format
  const rows = [];
  filteredData.symbols.forEach(symbol => {
    const d = filteredData.data[symbol];
    if (!d) return;
    const len = d.Date.length;
    for (let i = len - 1; i >= Math.max(0, len - 5); i--) {
      const close = d.Close[i];
      const open  = d.Open?.[i] || close * 0.998;
      const high  = d.High[i];
      rows.push({
        id: `${symbol}-${i}`, date: formatDate(d.Date[i]), symbol,
        open: parseFloat(open.toFixed(2)), close: parseFloat(close.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        trend: close > open ? 'BULLISH' : 'BEARISH',
        prevClose: d.Close[i - 1] || close,
      });
    }
  });
  return rows;
}
