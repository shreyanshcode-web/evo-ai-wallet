import axios from "axios";

interface CryptoData {
  id: number;
  name: string;
  symbol: string;
  slug: string;
  quote: {
    USD: {
      price: number;
      volume_24h: number;
      percent_change_1h: number;
      percent_change_24h: number;
      percent_change_7d: number;
      market_cap: number;
    };
  };
}

const PROD_API_URL = "https://evo-ai-wallet-api.onrender.com";
const LOCAL_API_URL = "http://localhost:8000";

export function getApiBaseUrl(): string {
  const configured = (import.meta.env as Record<string, string | undefined>).VITE_API_URL;
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    const runtimeOverride = window.localStorage.getItem("evo_ai_wallet_api_url");
    if (runtimeOverride) {
      return runtimeOverride.replace(/\/$/, "");
    }
    const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
    return isLocal ? LOCAL_API_URL : PROD_API_URL;
  }
  return PROD_API_URL;
}

// Fetch cryptocurrency listings through backend proxy (with resilient fallback)
export const fetchTopCryptos = async (limit: number = 10): Promise<CryptoData[]> => {
  try {
    const response = await axios.get<{ data: CryptoData[] }>(
      `${getApiBaseUrl()}/api/crypto/listings`,
      {
        params: { limit },
        timeout: 8000,
      }
    );
    if (Array.isArray(response.data?.data) && response.data.data.length > 0) {
      return response.data.data.slice(0, limit);
    }
    return mockCryptoData.slice(0, limit);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn("Falling back to mock crypto data:", message);
    return mockCryptoData.slice(0, limit);
  }
};

// Fetch historical price data via backend CoinGecko proxy (with resilient fallback)
export const getHistoricalPriceData = async (symbol: string, days: number = 7) => {
  try {
    const response = await axios.get<{ data: Array<{ date: string; price: number }> }>(
      `${getApiBaseUrl()}/api/crypto/history/${encodeURIComponent(symbol.toUpperCase())}`,
      {
        params: { days },
        timeout: 8000,
      }
    );
    if (Array.isArray(response.data?.data) && response.data.data.length > 0) {
      return response.data.data;
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`Falling back to mock historical data for ${symbol}:`, message);
  }

  const match = mockCryptoData.find((c) => c.symbol === symbol.toUpperCase());
  const basePrice = match?.quote.USD.price || 100;
  return generateMockHistoricalData(basePrice, days);
};

// Fetch details for a specific cryptocurrency ID via backend proxy
export const fetchCryptoDetails = async (id: number): Promise<CryptoData | null> => {
  try {
    const response = await axios.get<{ data: CryptoData }>(
      `${getApiBaseUrl()}/api/crypto/quotes/${id}`,
      { timeout: 8000 }
    );
    if (response.data?.data) {
      return response.data.data;
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`Falling back to mock details for crypto ID ${id}:`, message);
  }

  return mockCryptoData.find((c) => c.id === id) || null;
};

// Sample mock data for development/offline fallback
const mockCryptoData: CryptoData[] = [
  {
    id: 1,
    name: "Bitcoin",
    symbol: "BTC",
    slug: "bitcoin",
    quote: {
      USD: {
        price: 85250.75,
        volume_24h: 25463789543,
        percent_change_1h: 0.25,
        percent_change_24h: 2.56,
        percent_change_7d: -1.45,
        market_cap: 1304563789012,
      },
    },
  },
  {
    id: 1027,
    name: "Ethereum",
    symbol: "ETH",
    slug: "ethereum",
    quote: {
      USD: {
        price: 4870.32,
        volume_24h: 12567890123,
        percent_change_1h: 0.15,
        percent_change_24h: 1.87,
        percent_change_7d: -2.34,
        market_cap: 389567890123,
      },
    },
  },
  {
    id: 52,
    name: "XRP",
    symbol: "XRP",
    slug: "xrp",
    quote: {
      USD: {
        price: 0.6547,
        volume_24h: 1987654321,
        percent_change_1h: -0.12,
        percent_change_24h: -1.45,
        percent_change_7d: 3.21,
        market_cap: 28976543210,
      },
    },
  },
  {
    id: 1839,
    name: "Binance Coin",
    symbol: "BNB",
    slug: "binance-coin",
    quote: {
      USD: {
        price: 613.45,
        volume_24h: 1765432198,
        percent_change_1h: 0.32,
        percent_change_24h: 1.23,
        percent_change_7d: 4.56,
        market_cap: 93214567890,
      },
    },
  },
  {
    id: 825,
    name: "Tether",
    symbol: "USDT",
    slug: "tether",
    quote: {
      USD: {
        price: 1.0003,
        volume_24h: 56789012345,
        percent_change_1h: 0.01,
        percent_change_24h: 0.02,
        percent_change_7d: -0.01,
        market_cap: 83245678901,
      },
    },
  },
  {
    id: 3408,
    name: "USD Coin",
    symbol: "USDC",
    slug: "usd-coin",
    quote: {
      USD: {
        price: 1.0002,
        volume_24h: 3254678901,
        percent_change_1h: -0.01,
        percent_change_24h: 0.01,
        percent_change_7d: 0.02,
        market_cap: 43765890123,
      },
    },
  },
  {
    id: 74,
    name: "Dogecoin",
    symbol: "DOGE",
    slug: "dogecoin",
    quote: {
      USD: {
        price: 0.1523,
        volume_24h: 987654321,
        percent_change_1h: 1.23,
        percent_change_24h: 5.67,
        percent_change_7d: -3.45,
        market_cap: 16543890123,
      },
    },
  },
  {
    id: 3890,
    name: "Polygon",
    symbol: "MATIC",
    slug: "polygon",
    quote: {
      USD: {
        price: 0.7825,
        volume_24h: 765432198,
        percent_change_1h: 0.45,
        percent_change_24h: 2.34,
        percent_change_7d: -1.23,
        market_cap: 5432198765,
      },
    },
  },
  {
    id: 5426,
    name: "Solana",
    symbol: "SOL",
    slug: "solana",
    quote: {
      USD: {
        price: 168.74,
        volume_24h: 3456789012,
        percent_change_1h: 0.76,
        percent_change_24h: 4.32,
        percent_change_7d: 8.76,
        market_cap: 64321987654,
      },
    },
  },
  {
    id: 4172,
    name: "Cardano",
    symbol: "ADA",
    slug: "cardano",
    quote: {
      USD: {
        price: 0.5231,
        volume_24h: 543219876,
        percent_change_1h: -0.32,
        percent_change_24h: -1.54,
        percent_change_7d: 2.34,
        market_cap: 13289076543,
      },
    },
  },
];

const generateMockHistoricalData = (basePrice: number, days: number) => {
  const data = [];
  const now = new Date();
  for (let i = days; i >= 0; i--) {
    const date = new Date();
    date.setDate(now.getDate() - i);
    const dayRatio = i / Math.max(days, 1);
    const fluctuation = 0.92 + Math.random() * 0.16;
    const price =
      i === 0
        ? basePrice
        : basePrice * (0.92 + 0.08 * (1 - dayRatio)) * fluctuation;
    data.push({
      date: date.toISOString(),
      price,
    });
  }
  return data;
};
