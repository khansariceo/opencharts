# OpenCharts

**A free, open-source market charting terminal.**

OpenCharts is a browser-based charting workspace built with React, TypeScript, Vite, and TradingView Lightweight Charts. The goal is to create a genuinely useful, extensible alternative for market analysis without paid charting subscriptions.

## Current foundation

> Build verification: GitHub Actions checks TypeScript and produces the production bundle on every push to `main`.

- Responsive dark trading-terminal workspace.
- Interactive candlestick, line, and area chart styles with pan, zoom, crosshair, and price/time scales.
- Toggleable SMA 20, EMA 50, Bollinger Bands (20, 2), and session VWAP overlays, calculated from candle and volume history.
- Interactive trendline drawing by selecting two chart points.
- Horizontal support/resistance price level at the current market price, with clear-all drawings.
- Market and timeframe switching.
- 500-candle historical OHLC loading from Binance's public spot market API.
- Automatic market refresh while the page is open.
- Watchlist search and instrument overview.
- GitHub Actions typecheck/build verification.

## Run locally

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## Market data and limitations

The initial data adapter uses Binance's public REST API for crypto spot candles. It requires an internet connection and is subject to Binance availability, geographic restrictions, rate limits, and API terms. The app does not claim that bundled or replayed demo data is live.

Forex, metals (including XAUUSD and XAGUSD), indices, equities, broker connectivity, and streaming feeds will be added through provider-specific adapters. Those markets require a suitable data provider; free access and redistribution rights vary by provider. No broker credentials are needed for the current public crypto feed.

## Roadmap

1. Chart workspace foundation and data-provider abstraction.
2. Drawing tools, expanded indicator library, chart types, and saved layouts.
3. Watchlists, multi-chart layouts, alerts, and replay.
4. Provider adapters for crypto, forex, metals, and supported brokers.
5. Paper trading, portfolio tools, and a custom scripting environment.
6. Performance, accessibility, tests, deployment, and documentation.

## Open-source notices

This project is licensed under the MIT License. Chart rendering is powered by [TradingView Lightweight Charts](https://github.com/tradingview/lightweight-charts), which is licensed under Apache License 2.0. The chart attribution link is intentionally retained in the application. See upstream project notices and licenses when redistributing.

OpenCharts is an independent community project and is not affiliated with TradingView or Binance. It is software for charting and education, not investment advice or an execution venue.
