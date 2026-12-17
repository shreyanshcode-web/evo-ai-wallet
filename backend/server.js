import cors from "cors";
import express from "express";

const app = express();
const PORT = Number(process.env.PORT || 8000);
const CMC_API_KEY = process.env.CMC_API_KEY || "";

const VERCEL_ORIGIN_REGEX = /^https:\/\/([a-zA-Z0-9-]+\.)*vercel\.app$/;
const LOCALHOST_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

function getAllowedOrigins() {
  const set = new Set();
  for (const key of ["ALLOWED_ORIGINS", "CORS_ORIGINS", "FRONTEND_URL"]) {
    const raw = process.env[key] || "";
    for (const part of raw.split(",")) {
      const cleaned = part.trim().replace(/\/$/, "");
      if (cleaned) set.add(cleaned);
    }
  }
  return set;
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const cleaned = origin.trim().replace(/\/$/, "");
      const configured = getAllowedOrigins();
      if (
        configured.has("*") ||
        configured.has(cleaned) ||
        LOCALHOST_ORIGIN_REGEX.test(cleaned) ||
        VERCEL_ORIGIN_REGEX.test(cleaned)
      ) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
  })
);

app.use(express.json());

const GECKO_IDS = {
  BTC: "bitcoin",
  ETH: "ethereum",
  XRP: "ripple",
  BNB: "binancecoin",
  USDT: "tether",
  USDC: "usd-coin",
  DOGE: "dogecoin",
  MATIC: "polygon",
  SOL: "solana",
  ADA: "cardano",
};

const FALLBACK_CRYPTOS = [
  { id: 1, name: "Bitcoin", symbol: "BTC", slug: "bitcoin", quote: { USD: { price: 85250.75, volume_24h: 25463789543, percent_change_1h: 0.25, percent_change_24h: 2.56, percent_change_7d: -1.45, market_cap: 1304563789012 } } },
  { id: 1027, name: "Ethereum", symbol: "ETH", slug: "ethereum", quote: { USD: { price: 4870.32, volume_24h: 12567890123, percent_change_1h: 0.15, percent_change_24h: 1.87, percent_change_7d: -2.34, market_cap: 389567890123 } } },
  { id: 52, name: "XRP", symbol: "XRP", slug: "xrp", quote: { USD: { price: 0.6547, volume_24h: 1987654321, percent_change_1h: -0.12, percent_change_24h: -1.45, percent_change_7d: 3.21, market_cap: 28976543210 } } },
  { id: 1839, name: "Binance Coin", symbol: "BNB", slug: "binance-coin", quote: { USD: { price: 613.45, volume_24h: 1765432198, percent_change_1h: 0.32, percent_change_24h: 1.23, percent_change_7d: 4.56, market_cap: 93214567890 } } },
  { id: 825, name: "Tether", symbol: "USDT", slug: "tether", quote: { USD: { price: 1.0003, volume_24h: 56789012345, percent_change_1h: 0.01, percent_change_24h: 0.02, percent_change_7d: -0.01, market_cap: 83245678901 } } },
  { id: 3408, name: "USD Coin", symbol: "USDC", slug: "usd-coin", quote: { USD: { price: 1.0002, volume_24h: 3254678901, percent_change_1h: -0.01, percent_change_24h: 0.01, percent_change_7d: 0.02, market_cap: 43765890123 } } },
  { id: 74, name: "Dogecoin", symbol: "DOGE", slug: "dogecoin", quote: { USD: { price: 0.1523, volume_24h: 987654321, percent_change_1h: 1.23, percent_change_24h: 5.67, percent_change_7d: -3.45, market_cap: 16543890123 } } },
  { id: 3890, name: "Polygon", symbol: "MATIC", slug: "polygon", quote: { USD: { price: 0.7825, volume_24h: 765432198, percent_change_1h: 0.45, percent_change_24h: 2.34, percent_change_7d: -1.23, market_cap: 5432198765 } } },
  { id: 5426, name: "Solana", symbol: "SOL", slug: "solana", quote: { USD: { price: 168.74, volume_24h: 3456789012, percent_change_1h: 0.76, percent_change_24h: 4.32, percent_change_7d: 8.76, market_cap: 64321987654 } } },
  { id: 4172, name: "Cardano", symbol: "ADA", slug: "cardano", quote: { USD: { price: 0.5231, volume_24h: 543219876, percent_change_1h: -0.32, percent_change_24h: -1.54, percent_change_7d: 2.34, market_cap: 13289076543 } } },
];

function generateFallbackHistory(symbol, days) {
  const match = FALLBACK_CRYPTOS.find((item) => item.symbol === symbol.toUpperCase());
  const basePrice = match?.quote?.USD?.price || 100;
  const now = new Date();
  const series = [];
  for (let i = days; i >= 0; i -= 1) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    const ratio = i / Math.max(days, 1);
    const wave = 0.96 + Math.sin(i * 0.9) * 0.04;
    const price = i === 0 ? basePrice : basePrice * (0.92 + 0.08 * (1 - ratio)) * wave;
    series.push({ date: date.toISOString(), price });
  }
  return series;
}

app.get("/", (_req, res) => {
  res.json({
    service: "evo-ai-wallet-api",
    status: "ok",
    health: "/health",
  });
});

app.get(["/health", "/api/health"], (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "evo-ai-wallet-api",
    cmc_configured: Boolean(CMC_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/crypto/listings", async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 100);
  if (CMC_API_KEY) {
    try {
      const url = `https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest?start=1&limit=${limit}&convert=USD`;
      const upstream = await fetch(url, {
        headers: { "X-CMC_PRO_API_KEY": CMC_API_KEY, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (upstream.ok) {
        const body = await upstream.json();
        return res.json({ source: "coinmarketcap", data: body.data || [] });
      }
    } catch {
      // Fall through to CoinGecko / fallback data
    }
  }

  try {
    const cgUrl = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1&sparkline=false&price_change_percentage=1h,24h,7d`;
    const upstream = await fetch(cgUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
    });
    if (upstream.ok) {
      const rows = await upstream.json();
      if (Array.isArray(rows) && rows.length > 0) {
        const mapped = rows.map((coin, index) => ({
          id: index + 1,
          name: coin.name,
          symbol: String(coin.symbol || "").toUpperCase(),
          slug: coin.id,
          quote: {
            USD: {
              price: Number(coin.current_price || 0),
              volume_24h: Number(coin.total_volume || 0),
              percent_change_1h: Number(coin.price_change_percentage_1h_in_currency || 0),
              percent_change_24h: Number(coin.price_change_percentage_24h || 0),
              percent_change_7d: Number(coin.price_change_percentage_7d_in_currency || 0),
              market_cap: Number(coin.market_cap || 0),
            },
          },
        }));
        return res.json({ source: "coingecko", data: mapped });
      }
    }
  } catch {
    // Fall back gracefully
  }

  return res.json({ source: "fallback", data: FALLBACK_CRYPTOS.slice(0, limit) });
});

app.get("/api/crypto/history/:symbol", async (req, res) => {
  const symbol = String(req.params.symbol || "BTC").toUpperCase();
  const days = Math.min(Math.max(Number(req.query.days || 7), 1), 365);
  const geckoId = GECKO_IDS[symbol];

  if (geckoId) {
    try {
      const interval = days <= 1 ? "hourly" : "daily";
      const cgUrl = `https://api.coingecko.com/api/v3/coins/${geckoId}/market_chart?vs_currency=usd&days=${days}&interval=${interval}`;
      const upstream = await fetch(cgUrl, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(6000),
      });
      if (upstream.ok) {
        const body = await upstream.json();
        if (Array.isArray(body?.prices) && body.prices.length > 0) {
          const data = body.prices.map(([ts, price]) => ({
            date: new Date(ts).toISOString(),
            price: Number(price),
          }));
          return res.json({ source: "coingecko", symbol, days, data });
        }
      }
    } catch {
      // Fall back gracefully
    }
  }

  return res.json({
    source: "fallback",
    symbol,
    days,
    data: generateFallbackHistory(symbol, days),
  });
});

app.get("/api/crypto/quotes/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (CMC_API_KEY && Number.isFinite(id)) {
    try {
      const url = `https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?id=${id}&convert=USD`;
      const upstream = await fetch(url, {
        headers: { "X-CMC_PRO_API_KEY": CMC_API_KEY, Accept: "application/json" },
        signal: AbortSignal.timeout(6000),
      });
      if (upstream.ok) {
        const body = await upstream.json();
        if (body?.data?.[id]) {
          return res.json({ source: "coinmarketcap", data: body.data[id] });
        }
      }
    } catch {
      // Fall back gracefully
    }
  }

  const found = FALLBACK_CRYPTOS.find((c) => c.id === id) || null;
  if (!found) {
    return res.status(404).json({ error: "Cryptocurrency not found" });
  }
  return res.json({ source: "fallback", data: found });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`evo-ai-wallet-api listening on http://0.0.0.0:${PORT}`);
});
