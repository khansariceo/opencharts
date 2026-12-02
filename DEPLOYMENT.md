# Deployment

OpenCharts is a static Vite application. The default hosted configuration uses the bundled demo adapter and paper-trading engine; it does not require a backend, account, wallet, API key, or broker credentials.

## GitHub Pages

The repository includes `.github/workflows/deploy-demo.yml`. It builds `dist/` and publishes it to GitHub Pages on pushes to `main`.

If GitHub Pages is not enabled yet, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions** once. After that, pushes to `main` deploy automatically.

The expected project-site URL is:

`https://khansariceo.github.io/opencharts/`

## Cloudflare Pages (alternative)

Create a Pages project connected to this repository with:

- Framework preset: **Vite**
- Build command: `npm run build`
- Build output directory: `dist`
- Node.js version: **20 or newer**

No environment variables are required for the default demo/paper-trading experience. Keep `VITE_ADAPTER` unset or set it to `demo`. Do not set `VITE_ADAPTER=hyperliquid` unless you deliberately intend to publish the wallet-connected live-trading mode and have reviewed the compliance, security, and operational documentation.

## Important data and trading limitations

- The default adapter uses bundled historical crypto candles and a simulated/replayed tick stream.
- Orders, positions, balances, and P&L are paper-trading only and are held in browser memory.
- The included Binance adapter is an example for live crypto market data with paper trading; it is not enabled by default.
- Forex and metals such as XAUUSD/XAGUSD are not included in the default bundled market list.
- The Hyperliquid adapter is a separate wallet-connected live-trading mode. It is not enabled in the default build.

Retain the upstream MIT license, the `NOTICE` file, and the Lightweight Charts attribution shown in the chart.
