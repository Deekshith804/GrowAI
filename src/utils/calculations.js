/**
 * Calculate portfolio and per-stock metrics from output.json data
 */
export function calculateMetrics(data) {
  if (!data) return null;

  const { symbols, investment_amount, risk_level, duration, portfolio, eda, predictions, confidence, trust_score, decision, finance_metrics } = data;

  const stockMetrics = {};

  symbols.forEach(symbol => {
    const stockData = data.data[symbol];
    const closes = stockData.Close;
    const opens = stockData.Open || [];
    const highs = stockData.High;
    const lows = stockData.Low;
    const volumes = stockData.Volume;
    const dates = stockData.Date;

    const latestClose = closes[closes.length - 1];
    const firstClose = closes[0];
    const prevClose = closes[closes.length - 2] || firstClose;

    const pctChange = ((latestClose - firstClose) / firstClose) * 100;
    const dailyChange = ((latestClose - prevClose) / prevClose) * 100;

    const maxHigh = Math.max(...highs);
    const minLow = Math.min(...lows);

    const trend = eda?.[symbol]?.trend || (pctChange > 0 ? 'bullish' : 'bearish');
    const volatility = eda?.[symbol]?.volatility || 0;

    const alloc = portfolio?.allocation?.[symbol] || {};

    stockMetrics[symbol] = {
      latestClose,
      prevClose,
      firstClose,
      pctChange,
      dailyChange,
      maxHigh,
      minLow,
      trend,
      volatility,
      weight: alloc.weight || 0,
      dollarAllocation: alloc.dollar_allocation || 0,
      reasoning: alloc.reasoning || '',
      predictedReturn: predictions?.[symbol]?.predicted_return || 0,
      confidenceScore: confidence?.[symbol] || 0,
      sharpeRatio: finance_metrics?.[symbol]?.sharpe_ratio || 0,
      action: decision?.actions?.[symbol]?.action || 'HOLD',
      actionSize: decision?.actions?.[symbol]?.size || '',
      dates,
      closes,
      highs,
      lows,
      volumes,
    };
  });

  // Portfolio value: expected return applied to investment
  const portfolioReturn = portfolio?.expected_return || 0;
  const portfolioValue = investment_amount * (1 + portfolioReturn * 252); // annualized rough estimate

  // Use last close for actual portfolio value from allocations
  let actualPortfolioValue = 0;
  symbols.forEach(symbol => {
    const m = stockMetrics[symbol];
    const shares = m.dollarAllocation / m.firstClose;
    actualPortfolioValue += shares * m.latestClose;
  });

  const totalPctChange = ((actualPortfolioValue - investment_amount) / investment_amount) * 100;

  return {
    symbols,
    investment_amount,
    risk_level,
    duration,
    stockMetrics,
    portfolioValue: actualPortfolioValue,
    totalPctChange,
    expectedDailyReturn: portfolio?.expected_return || 0,
    portfolioVolatility: portfolio?.volatility || 0,
    trustScore: trust_score || 0,
    finalDecision: data.final_decision || {},
    overallConfidence: decision?.overall_confidence || 0,
    llmExplanation: data.llm_explanation || '',
  };
}

/**
 * Generate insights array for each stock
 */
export function generateInsights(data, metrics) {
  if (!data || !metrics) return [];

  const insights = [];
  const { symbols } = data;

  symbols.forEach(symbol => {
    const m = metrics.stockMetrics[symbol];
    const stockInsights = data.insights?.[symbol] || {};
    const alloc = data.portfolio?.allocation?.[symbol] || {};

    // Trend insight
    insights.push({
      symbol,
      type: 'trend',
      label: m.trend === 'bullish' ? 'Bullish Trend' : m.trend === 'bearish' ? 'Bearish Signal' : 'Neutral',
      title: stockInsights.outlook === 'strong_growth' ? 'Strong growth outlook' : 'Neutral outlook detected',
      body: alloc.reasoning || '',
      color: m.trend === 'bullish' ? 'bullish' : m.trend === 'bearish' ? 'bearish' : 'neutral',
    });
  });

  // Strategic summary
  const fd = data.final_decision || {};
  insights.push({
    symbol: 'PORTFOLIO',
    type: 'strategic',
    label: 'Strategic Summary',
    title: fd.status === 'INVEST' ? 'Invest & Partial Buy' : fd.status || 'Hold',
    body: fd.reason || '',
    trustScore: fd.trust_score,
    color: 'info',
  });

  return insights;
}

/**
 * Filter data by date range and selected symbols
 */
export function filterData(data, selectedSymbols, dateRange) {
  if (!data) return data;

  const filtered = { ...data, data: {}, symbols: selectedSymbols.length ? selectedSymbols : data.symbols };

  filtered.symbols.forEach(symbol => {
    const stockData = data.data[symbol];
    if (!stockData) return;

    const { Date: dates, Close, High, Low, Open, Volume, returns } = stockData;

    let startIdx = 0;
    let endIdx = dates.length - 1;

    if (dateRange?.start) {
      const startDate = new Date(dateRange.start);
      for (let i = 0; i < dates.length; i++) {
        if (new Date(dates[i]) >= startDate) { startIdx = i; break; }
      }
    }
    if (dateRange?.end) {
      const endDate = new Date(dateRange.end);
      for (let i = dates.length - 1; i >= 0; i--) {
        if (new Date(dates[i]) <= endDate) { endIdx = i; break; }
      }
    }

    filtered.data[symbol] = {
      Date: dates.slice(startIdx, endIdx + 1),
      Close: Close.slice(startIdx, endIdx + 1),
      High: High.slice(startIdx, endIdx + 1),
      Low: Low.slice(startIdx, endIdx + 1),
      Open: Open ? Open.slice(startIdx, endIdx + 1) : [],
      Volume: Volume ? Volume.slice(startIdx, endIdx + 1) : [],
      returns: returns ? returns.slice(startIdx, endIdx + 1) : [],
    };
  });

  return filtered;
}

/**
 * Format date string for display
 */
export function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

/**
 * Format currency
 */
export function formatCurrency(value, currency = 'USD', compact = false) {
  if (compact && Math.abs(value) >= 1000) {
    return `$${(value / 1000).toFixed(1)}k`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Format large numbers with Indian style (₹ or $)
 */
export function formatINR(value) {
  if (value >= 100000) return `₹${(value / 100000).toFixed(2)}L`;
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

/**
 * Compute risk level gauge positions (low/medium/high)
 */
export function getRiskGaugeWidth(level) {
  const map = { low: 25, medium: 55, high: 85 };
  return map[level?.toLowerCase()] || 50;
}

/**
 * Build chart datasets from filtered data
 */
export function buildChartData(filteredData) {
  if (!filteredData) return [];

  const symbols = filteredData.symbols;
  const primary = filteredData.data[symbols[0]];
  if (!primary) return [];

  const dates = primary.Date;
  return dates.map((date, i) => {
    const point = { date: formatDate(date), rawDate: date };
    symbols.forEach(sym => {
      const d = filteredData.data[sym];
      point[sym] = d?.Close?.[i] != null ? parseFloat(d.Close[i].toFixed(2)) : null;
    });
    return point;
  });
}

/**
 * Build volume chart data
 */
export function buildVolumeData(filteredData) {
  if (!filteredData) return [];
  const sym = filteredData.symbols[0];
  const d = filteredData.data[sym];
  if (!d?.Volume) return [];

  // Sample every N points to keep chart legible
  const step = Math.max(1, Math.floor(d.Date.length / 20));
  return d.Date.filter((_, i) => i % step === 0).map((date, idx) => ({
    date: formatDate(date),
    volume: Math.round(d.Volume[idx * step] / 1e6 * 10) / 10,
  }));
}

/**
 * Build portfolio range data (cumulative value)
 */
export function buildPortfolioRangeData(filteredData, investment) {
  if (!filteredData) return [];

  const symbols = filteredData.symbols;
  const allData = filteredData.data;
  const primary = allData[symbols[0]];
  if (!primary) return [];

  const dates = primary.Date;
  const initialPrices = {};
  symbols.forEach(sym => {
    initialPrices[sym] = allData[sym]?.Close?.[0] || 1;
  });

  const step = Math.max(1, Math.floor(dates.length / 30));
  return dates.filter((_, i) => i % step === 0).map((date, idx) => {
    const i = idx * step;
    let value = 0;
    symbols.forEach(sym => {
      const alloc = filteredData.portfolio?.allocation?.[sym]?.dollar_allocation || (investment / symbols.length);
      const shares = alloc / initialPrices[sym];
      const price = allData[sym]?.Close?.[i] || 0;
      value += shares * price;
    });
    return { date: formatDate(date), value: parseFloat(value.toFixed(2)) };
  });
}

/**
 * Build table rows from data
 */
export function buildTableRows(filteredData) {
  if (!filteredData) return [];
  const rows = [];

  filteredData.symbols.forEach(symbol => {
    const d = filteredData.data[symbol];
    if (!d) return;

    const len = d.Date.length;
    // Last few entries
    for (let i = len - 1; i >= Math.max(0, len - 5); i--) {
      const close = d.Close[i];
      const open = d.Open?.[i] || close * 0.998;
      const high = d.High[i];
      const trend = close > open ? 'BULLISH' : 'BEARISH';
      rows.push({
        id: `${symbol}-${i}`,
        date: formatDate(d.Date[i]),
        symbol,
        open: parseFloat(open.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        trend,
        prevClose: d.Close[i - 1] || close,
      });
    }
  });

  return rows.sort((a, b) => new Date(b.rawDate) - new Date(a.rawDate));
}
