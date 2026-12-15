const API_BASE = import.meta.env.VITE_API_URL || "";

export async function fetchMarketPulse() {
  const res = await fetch(`${API_BASE}/api/market-pulse`);
  if (!res.ok) throw new Error("Gagal memuat Market Pulse");
  return res.json();
}

export async function fetchStockIntelligence(ticker: string, period = "3mo") {
  const res = await fetch(`${API_BASE}/api/stock/${ticker}?period=${period}`);
  if (!res.ok) throw new Error(`Gagal memuat data emiten ${ticker}`);
  return res.json();
}

export async function fetchMarketNews(limit = 10) {
  const res = await fetch(`${API_BASE}/api/news?limit=${limit}`);
  if (!res.ok) throw new Error("Gagal memuat berita pasar");
  return res.json();
}
