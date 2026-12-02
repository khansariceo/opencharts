import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AreaSeries, CandlestickSeries, ColorType, CrosshairMode, LineSeries, createChart,
  type IChartApi, type IPriceLine, type ISeriesApi, type UTCTimestamp,
} from 'lightweight-charts';
import {
  Activity, BarChart3, Bell, ChevronDown, Clock3, Crosshair,
  Maximize2, Plus, RefreshCw, Search, Settings2, Slash, Trash2,
  Wifi, WifiOff,
} from 'lucide-react';

type Candle = { time: UTCTimestamp; open: number; high: number; low: number; close: number; volume: number };
type Market = { symbol: string; label: string; name: string };
const markets: Market[] = [
  { symbol: 'BTCUSDT', label: 'BTC / USDT', name: 'Bitcoin' },
  { symbol: 'ETHUSDT', label: 'ETH / USDT', name: 'Ethereum' },
  { symbol: 'SOLUSDT', label: 'SOL / USDT', name: 'Solana' },
  { symbol: 'BNBUSDT', label: 'BNB / USDT', name: 'BNB' },
  { symbol: 'XRPUSDT', label: 'XRP / USDT', name: 'XRP' },
  { symbol: 'ADAUSDT', label: 'ADA / USDT', name: 'Cardano' },
];
const intervals = [
  { label: '1m', value: '1m' }, { label: '5m', value: '5m' },
  { label: '15m', value: '15m' }, { label: '1H', value: '1h' },
  { label: '4H', value: '4h' }, { label: '1D', value: '1d' },
  { label: '1W', value: '1w' },
];
const formatPrice = (value: number) => value.toLocaleString('en-US', {
  minimumFractionDigits: value < 1 ? 4 : 2,
  maximumFractionDigits: value < 1 ? 6 : 2,
});

async function loadCandles(symbol: string, interval: string): Promise<Candle[]> {
  const response = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=500`);
  if (!response.ok) throw new Error(`Market data request failed (${response.status})`);
  const rows: unknown[][] = await response.json();
  return rows.map((row) => ({
    time: Math.floor(Number(row[0]) / 1000) as UTCTimestamp,
    open: Number(row[1]), high: Number(row[2]), low: Number(row[3]), close: Number(row[4]), volume: Number(row[5]),
  }));
}

function App() {
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [interval, setInterval] = useState('1h');
  const [candles, setCandles] = useState<Candle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [search, setSearch] = useState('');
  const [showSma, setShowSma] = useState(false);
  const [showEma, setShowEma] = useState(false);
  const [showBollinger, setShowBollinger] = useState(false);
  const [showVwap, setShowVwap] = useState(false);
  const [indicatorsOpen, setIndicatorsOpen] = useState(false);
  const [chartType, setChartType] = useState<'candles' | 'line' | 'area'>('candles');
  const [chartTypeOpen, setChartTypeOpen] = useState(false);
  const [drawingMode, setDrawingMode] = useState<'none' | 'trendline'>('none');
  const [drawingHint, setDrawingHint] = useState('');
  const chartHost = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const lineChartRef = useRef<ISeriesApi<'Line'> | null>(null);
  const areaChartRef = useRef<ISeriesApi<'Area'> | null>(null);
  const smaRef = useRef<ISeriesApi<'Line'> | null>(null);
  const emaRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbUpperRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbMiddleRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbLowerRef = useRef<ISeriesApi<'Line'> | null>(null);
  const vwapRef = useRef<ISeriesApi<'Line'> | null>(null);
  const drawingModeRef = useRef<'none' | 'trendline'>('none');
  const pendingPointRef = useRef<{ time: UTCTimestamp; value: number } | null>(null);
  const priceLinesRef = useRef<IPriceLine[]>([]);
  const drawingSeriesRef = useRef<ISeriesApi<'Line'>[]>([]);
  const market = markets.find((item) => item.symbol === symbol) ?? markets[0];
  const filteredMarkets = useMemo(
    () => markets.filter((item) => `${item.label} ${item.name}`.toLowerCase().includes(search.toLowerCase())),
    [search],
  );
  const latest = candles[candles.length - 1];
  const previous = candles[candles.length - 2];
  const change = latest && previous ? ((latest.close - previous.close) / previous.close) * 100 : 0;

  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    const refresh = async (initial = false) => {
      if (initial) setLoading(true);
      try {
        const next = await loadCandles(symbol, interval);
        if (!active) return;
        setCandles(next);
        setError('');
        setLastUpdated(new Date());
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load market data');
      } finally {
        if (active && initial) setLoading(false);
      }
    };
    void refresh(true);
    timer = window.setInterval(() => { void refresh(); }, 15000);
    return () => { active = false; if (timer !== undefined) window.clearInterval(timer); };
  }, [symbol, interval]);

  useEffect(() => {
    if (!chartHost.current) return;
    const chart = createChart(chartHost.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: '#0b0e14' }, textColor: '#8b95a7', fontFamily: 'Inter, ui-sans-serif, system-ui', fontSize: 12 },
      grid: { vertLines: { color: '#171d28' }, horzLines: { color: '#171d28' } },
      crosshair: { mode: CrosshairMode.Normal, vertLine: { color: '#596579', labelBackgroundColor: '#263246' }, horzLine: { color: '#596579', labelBackgroundColor: '#263246' } },
      rightPriceScale: { borderColor: '#252d3b', scaleMargins: { top: 0.12, bottom: 0.12 } },
      timeScale: { borderColor: '#252d3b', timeVisible: true, secondsVisible: false },
      handleScroll: { mouseWheel: true, pressedMouseMove: true },
      handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#16c784', downColor: '#ea3943',
      borderUpColor: '#16c784', borderDownColor: '#ea3943',
      wickUpColor: '#16c784', wickDownColor: '#ea3943',
    });
    const lineChart = chart.addSeries(LineSeries, { color: '#45a7ff', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, visible: false, title: 'Close' });
    const areaChart = chart.addSeries(AreaSeries, { lineColor: '#45a7ff', topColor: '#45a7ff55', bottomColor: '#45a7ff05', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, visible: false, title: 'Area' });
    const sma = chart.addSeries(LineSeries, { color: '#f5b942', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, visible: showSma, title: 'SMA 20' });
    const ema = chart.addSeries(LineSeries, { color: '#8b7cff', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, visible: showEma, title: 'EMA 50' });
    const bbUpper = chart.addSeries(LineSeries, { color: '#e6a84b', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, visible: showBollinger, title: 'BB Upper' });
    const bbMiddle = chart.addSeries(LineSeries, { color: '#e6a84b', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, visible: showBollinger, title: 'BB Basis' });
    const bbLower = chart.addSeries(LineSeries, { color: '#e6a84b', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, visible: showBollinger, title: 'BB Lower' });
    const vwap = chart.addSeries(LineSeries, { color: '#28c6b5', lineWidth: 2, priceLineVisible: false, lastValueVisible: true, visible: showVwap, title: 'VWAP' });
    chartRef.current = chart;
    seriesRef.current = series;
    lineChartRef.current = lineChart;
    areaChartRef.current = areaChart;
    smaRef.current = sma;
    emaRef.current = ema;
    bbUpperRef.current = bbUpper;
    bbMiddleRef.current = bbMiddle;
    bbLowerRef.current = bbLower;
    vwapRef.current = vwap;
    chart.subscribeClick((param) => {
      if (drawingModeRef.current !== 'trendline' || !param.point || !param.time) return;
      const price = series.coordinateToPrice(param.point.y);
      if (price === null || typeof param.time !== 'number') return;
      const point = { time: param.time as UTCTimestamp, value: price };
      if (!pendingPointRef.current) {
        pendingPointRef.current = point;
        setDrawingHint('Select the second point for your trendline');
        return;
      }
      const first = pendingPointRef.current;
      const trend = chart.addSeries(LineSeries, { color: '#48a7ff', lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: true, title: 'Trendline' });
      trend.setData([first, point].sort((a, b) => a.time - b.time));
      drawingSeriesRef.current.push(trend);
      pendingPointRef.current = null;
      drawingModeRef.current = 'none';
      setDrawingMode('none');
      setDrawingHint('Trendline added');
    });
    const observer = new ResizeObserver(() => chart.timeScale().fitContent());
    observer.observe(chartHost.current);
    return () => { observer.disconnect(); chart.remove(); priceLinesRef.current = []; drawingSeriesRef.current = []; pendingPointRef.current = null; chartRef.current = null; seriesRef.current = null; lineChartRef.current = null; areaChartRef.current = null; smaRef.current = null; emaRef.current = null; bbUpperRef.current = null; bbMiddleRef.current = null; bbLowerRef.current = null; vwapRef.current = null; };
  }, []);

  useEffect(() => {
    if (!seriesRef.current || candles.length === 0) return;
    seriesRef.current.setData(candles);
    const closeData = candles.map((candle) => ({ time: candle.time, value: candle.close }));
    lineChartRef.current?.setData(closeData);
    areaChartRef.current?.setData(closeData);
    const smaData = candles.slice(19).map((candle, index) => ({
      time: candle.time,
      value: candles.slice(index, index + 20).reduce((sum, item) => sum + item.close, 0) / 20,
    }));
    let emaValue = 0;
    const multiplier = 2 / 51;
    const emaData = candles.map((candle, index) => {
      emaValue = index === 0 ? candle.close : candle.close * multiplier + emaValue * (1 - multiplier);
      return { time: candle.time, value: emaValue };
    }).slice(49);
    smaRef.current?.setData(smaData);
    emaRef.current?.setData(emaData);
    const bbUpper = candles.slice(19).map((candle, index) => {
      const window = candles.slice(index, index + 20);
      const mean = window.reduce((sum, item) => sum + item.close, 0) / 20;
      const variance = window.reduce((sum, item) => sum + (item.close - mean) ** 2, 0) / 20;
      return { time: candle.time, value: mean + 2 * Math.sqrt(variance) };
    });
    const bbMiddle = candles.slice(19).map((candle, index) => ({
      time: candle.time,
      value: candles.slice(index, index + 20).reduce((sum, item) => sum + item.close, 0) / 20,
    }));
    const bbLower = candles.slice(19).map((candle, index) => {
      const window = candles.slice(index, index + 20);
      const mean = window.reduce((sum, item) => sum + item.close, 0) / 20;
      const variance = window.reduce((sum, item) => sum + (item.close - mean) ** 2, 0) / 20;
      return { time: candle.time, value: mean - 2 * Math.sqrt(variance) };
    });
    let sessionDay = -1;
    let cumulativeVolume = 0;
    let cumulativePriceVolume = 0;
    const vwapData = candles.map((candle) => {
      const day = Math.floor(Number(candle.time) / 86400);
      if (day !== sessionDay) { sessionDay = day; cumulativeVolume = 0; cumulativePriceVolume = 0; }
      const typicalPrice = (candle.high + candle.low + candle.close) / 3;
      cumulativeVolume += candle.volume;
      cumulativePriceVolume += typicalPrice * candle.volume;
      return { time: candle.time, value: cumulativeVolume ? cumulativePriceVolume / cumulativeVolume : typicalPrice };
    });
    bbUpperRef.current?.setData(bbUpper);
    bbMiddleRef.current?.setData(bbMiddle);
    bbLowerRef.current?.setData(bbLower);
    vwapRef.current?.setData(vwapData);
    chartRef.current?.timeScale().fitContent();
  }, [candles]);

  useEffect(() => { drawingModeRef.current = drawingMode; }, [drawingMode]);

  useEffect(() => {
    seriesRef.current?.applyOptions({ visible: chartType === 'candles' });
    lineChartRef.current?.applyOptions({ visible: chartType === 'line' });
    areaChartRef.current?.applyOptions({ visible: chartType === 'area' });
  }, [chartType]);

  useEffect(() => {
    smaRef.current?.applyOptions({ visible: showSma });
  }, [showSma]);

  useEffect(() => {
    emaRef.current?.applyOptions({ visible: showEma });
  }, [showEma]);

  useEffect(() => {
    bbUpperRef.current?.applyOptions({ visible: showBollinger });
    bbMiddleRef.current?.applyOptions({ visible: showBollinger });
    bbLowerRef.current?.applyOptions({ visible: showBollinger });
  }, [showBollinger]);

  useEffect(() => {
    vwapRef.current?.applyOptions({ visible: showVwap });
  }, [showVwap]);

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><Activity size={19} /></span><span>Open<span className="brand-accent">Charts</span></span></a>
        <div className="topbar-center"><span className="live-dot" /> OPEN MARKET TERMINAL <span className="topbar-version">BETA</span></div>
        <div className="topbar-actions"><button className="icon-button" aria-label="Notifications"><Bell size={17}/></button><button className="icon-button" aria-label="Settings"><Settings2 size={17}/></button><div className="avatar">OC</div></div>
      </header>

      <section className="workspace">
        <aside className="watch-panel">
          <div className="panel-heading"><div><span className="eyebrow">MARKETS</span><h2>Watchlist</h2></div><button className="icon-button small" aria-label="Add market"><Plus size={16}/></button></div>
          <div className="search-box"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search markets"/></div>
          <div className="watch-labels"><span>ASSET</span><span>LAST PRICE</span></div>
          <div className="market-list">
            {filteredMarkets.map((item, index) => <button key={item.symbol} className={item.symbol === symbol ? 'market-row selected' : 'market-row'} onClick={() => setSymbol(item.symbol)}>
              <span className={`coin-icon coin-${index % 5}`}>{item.symbol.slice(0, 1)}</span><span className="market-name"><strong>{item.label}</strong><small>{item.name}</small></span><span className="market-price">{item.symbol === symbol && latest ? formatPrice(latest.close) : '—'}</span>
            </button>)}
            {filteredMarkets.length === 0 && <p className="empty-state">No matching markets</p>}
          </div>
          <div className="watch-footer"><span className="connection-dot"/><span>Public market feed</span><span className="feed-tag">BINANCE</span></div>
        </aside>

        <section className="chart-workspace">
          <div className="instrument-header">
            <div className="instrument-main"><div className="instrument-icon">{symbol.slice(0, 1)}</div><div><div className="instrument-title">{market.label}<ChevronDown size={14}/></div><div className="instrument-subtitle">{market.name} · Spot Market</div></div></div>
            <div className="instrument-price">{latest ? <><strong>{formatPrice(latest.close)}</strong><span className={change >= 0 ? 'positive' : 'negative'}>{change >= 0 ? '+' : ''}{change.toFixed(2)}%</span></> : <span className="muted">Loading price…</span>}</div>
            <div className="market-stats"><div><small>24H HIGH</small><strong>—</strong></div><div><small>24H LOW</small><strong>—</strong></div><div><small>MARKET</small><strong className="positive">OPEN</strong></div></div>
          </div>

          <div className="chart-toolbar">
            <div className="timeframes">{intervals.map((item) => <button key={item.value} onClick={() => setInterval(item.value)} className={interval === item.value ? 'timeframe active' : 'timeframe'}>{item.label}</button>)}</div>
            <div className="toolbar-separator"/>
            <button className={drawingMode === 'none' ? "tool-button active" : "tool-button"} title="Crosshair" onClick={() => { setDrawingMode('none'); pendingPointRef.current = null; setDrawingHint(''); }}><Crosshair size={16}/></button><button className={drawingMode === 'trendline' ? "tool-button active" : "tool-button"} title="Draw trendline: click two points on the chart" onClick={() => { pendingPointRef.current = null; setDrawingMode('trendline'); setDrawingHint('Click the first point on the chart'); }}><Slash size={16}/><span>Trendline</span></button><button className="tool-button" title="Add horizontal support/resistance at current price" onClick={() => { if (!latest || !seriesRef.current) return; const line = seriesRef.current.createPriceLine({ price: latest.close, color: '#e5b94c', lineWidth: 2, lineStyle: 2, axisLabelVisible: true, title: 'Level' }); priceLinesRef.current.push(line); setDrawingHint('Horizontal level added at current price'); }}><Plus size={15}/><span>Level</span></button><button className="tool-button" title="Clear all drawings" onClick={() => { if (seriesRef.current) priceLinesRef.current.forEach((line) => seriesRef.current?.removePriceLine(line)); priceLinesRef.current = []; drawingSeriesRef.current.forEach((line) => chartRef.current?.removeSeries(line)); drawingSeriesRef.current = []; pendingPointRef.current = null; setDrawingMode('none'); setDrawingHint('Drawings cleared'); }}><Trash2 size={15}/></button><div className="indicator-control"><button className={showSma || showEma || showBollinger || showVwap ? "tool-button active" : "tool-button"} title="Indicators" onClick={() => setIndicatorsOpen((open) => !open)}><Activity size={16}/><span>Indicators</span><ChevronDown size={12}/></button>{indicatorsOpen && <div className="indicator-menu"><strong>OVERLAYS</strong><button onClick={() => setShowSma((value) => !value)}><span className="indicator-swatch sma-swatch"/>SMA 20 <span className={showSma ? "indicator-check checked" : "indicator-check"}>{showSma ? "✓" : ""}</span></button><button onClick={() => setShowEma((value) => !value)}><span className="indicator-swatch ema-swatch"/>EMA 50 <span className={showEma ? "indicator-check checked" : "indicator-check"}>{showEma ? "✓" : ""}</span></button><button onClick={() => setShowBollinger((value) => !value)}><span className="indicator-swatch bb-swatch"/>Bollinger Bands <span className={showBollinger ? "indicator-check checked" : "indicator-check"}>{showBollinger ? "✓" : ""}</span></button><button onClick={() => setShowVwap((value) => !value)}><span className="indicator-swatch vwap-swatch"/>VWAP <span className={showVwap ? "indicator-check checked" : "indicator-check"}>{showVwap ? "✓" : ""}</span></button></div>}</div><div className="indicator-control"><button className="tool-button" title="Chart type" onClick={() => setChartTypeOpen((open) => !open)}><BarChart3 size={16}/><span>{chartType === 'candles' ? 'Candles' : chartType === 'line' ? 'Line' : 'Area'}</span><ChevronDown size={12}/></button>{chartTypeOpen && <div className="indicator-menu chart-type-menu"><strong>CHART STYLE</strong><button onClick={() => { setChartType('candles'); setChartTypeOpen(false); }}><span className="chart-type-symbol">▥</span>Candlesticks <span className={chartType === 'candles' ? 'indicator-check checked' : 'indicator-check'}>{chartType === 'candles' ? '✓' : ''}</span></button><button onClick={() => { setChartType('line'); setChartTypeOpen(false); }}><span className="chart-type-symbol">╱</span>Line <span className={chartType === 'line' ? 'indicator-check checked' : 'indicator-check'}>{chartType === 'line' ? '✓' : ''}</span></button><button onClick={() => { setChartType('area'); setChartTypeOpen(false); }}><span className="chart-type-symbol">▰</span>Area <span className={chartType === 'area' ? 'indicator-check checked' : 'indicator-check'}>{chartType === 'area' ? '✓' : ''}</span></button></div>}</div>
            <div className="toolbar-spacer"/>
            <button className="tool-button" title="Refresh market data" onClick={() => { setLoading(true); void loadCandles(symbol, interval).then(setCandles).catch((err: Error) => setError(err.message)).finally(() => setLoading(false)); }}><RefreshCw size={15}/></button>
            <button className="tool-button" title="Fullscreen" onClick={() => chartHost.current?.requestFullscreen()}><Maximize2 size={15}/></button>
          </div>

          <div className="chart-title-line"><div><strong>{market.label}</strong><span> · {interval.toUpperCase()}</span><span className="active-indicators">{showSma ? "SMA 20 " : ""}{showEma ? "EMA 50 " : ""}{showBollinger ? "BB(20,2) " : ""}{showVwap ? "VWAP" : ""}</span><span className="ohlc">{latest ? ` O ${formatPrice(latest.open)}  H ${formatPrice(latest.high)}  L ${formatPrice(latest.low)}  C ${formatPrice(latest.close)}` : ''}</span></div><div className="chart-status">{loading ? <><RefreshCw size={12} className="spin"/> Loading</> : error ? <><WifiOff size={13}/> Feed issue</> : <><Wifi size={13}/> Live connection</>}</div></div>
          <div className="chart-area"><div ref={chartHost} className="chart-canvas"/>{drawingHint && <div className="drawing-hint">{drawingHint}<button onClick={() => setDrawingHint('')}>×</button></div>}{loading && candles.length === 0 && <div className="chart-overlay"><RefreshCw className="spin" size={22}/><span>Loading market history…</span></div>}{error && candles.length === 0 && <div className="chart-overlay error-overlay"><WifiOff size={22}/><strong>Market data unavailable</strong><span>{error}</span><button onClick={() => { setLoading(true); void loadCandles(symbol, interval).then(setCandles).catch((err: Error) => setError(err.message)).finally(() => setLoading(false)); }}>Try again</button></div>}</div>
          <div className="chart-bottom"><span><Clock3 size={13}/> {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Waiting for feed'}</span><span>Scroll to zoom · Drag to pan</span><span>UTC</span></div>
        </section>
      </section>
      <footer className="app-footer"><span>OpenCharts <span className="muted">· Free & open source</span></span><span>Market data provided by Binance public API · Not investment advice</span><span className="footer-status"><span className="connection-dot"/> SYSTEM NORMAL</span></footer>
      <div className="attribution">Charts powered by TradingView Lightweight Charts™ · <a href="https://www.tradingview.com/" target="_blank" rel="noreferrer">TradingView</a></div>
    </main>
  );
}

export default App;
