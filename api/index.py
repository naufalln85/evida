import os
os.environ.setdefault("HOME", "/tmp")
os.environ.setdefault("XDG_CACHE_HOME", "/tmp")

import calendar
import html
import math
import re
import time
from concurrent.futures import ThreadPoolExecutor
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import yfinance as yf
import feedparser

app = FastAPI(title="EVIDA Market Intelligence API", version="1.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

WATCHLIST = [
    "BBRI.JK", "BMRI.JK", "BBCA.JK", "TLKM.JK", "ASII.JK",
    "ADRO.JK", "GOTO.JK", "AMMN.JK", "ANTM.JK", "UNVR.JK",
]

CACHE = {
    "pulse": {"ts": 0.0, "data": None},
    "news": {"ts": 0.0, "data": None},
    "info": {},  # per ticker, TTL 1 jam
}
CACHE_TTL = 60
INFO_TTL = 3600


def safe_float(val, default=None):
    try:
        f = float(val)
        if math.isnan(f) or math.isinf(f):
            return default
        return f
    except (TypeError, ValueError):
        return default


def safe_int(val, default=0):
    f = safe_float(val)
    return int(f) if f is not None else default


def format_idx_ticker(ticker: str) -> str:
    t = ticker.upper().strip()
    if t.startswith("^") or t.endswith(".JK"):
        return t
    return f"{t}.JK"


def round_idx_tick(price: float) -> int:
    """Bulatkan harga mengikuti fraksi resmi Bursa Efek Indonesia (IDX)."""
    if price <= 0:
        return 1
    if price < 200:
        tick = 1
    elif price < 500:
        tick = 2
    elif price < 2000:
        tick = 5
    elif price < 5000:
        tick = 10
    else:
        tick = 25
    return max(1, int(round(price / tick) * tick))


def get_cached_info(sym: str) -> dict:
    now = time.time()
    entry = CACHE["info"].get(sym)
    if entry and (now - entry["ts"] < INFO_TTL):
        return entry["data"]
    try:
        info = yf.Ticker(sym).info or {}
    except Exception:
        info = {}
    CACHE["info"][sym] = {"ts": now, "data": info}
    return info


def calc_rsi(closes, period: int = 14) -> float:
    if len(closes) < period + 1:
        return 50.0
    deltas = [closes[i] - closes[i - 1] for i in range(1, len(closes))]
    recent = deltas[-period:]
    gains = [d for d in recent if d > 0]
    losses = [-d for d in recent if d < 0]
    avg_gain = sum(gains) / period
    avg_loss = sum(losses) / period
    if avg_loss == 0:
        return 100.0 if avg_gain > 0 else 50.0
    rs = avg_gain / avg_loss
    return round(100.0 - (100.0 / (1.0 + rs)), 1)


def classify_news(title: str, summary: str):
    text = f"{title} {summary}".lower()

    tickers = []
    sector = "Perbankan"
    for code in ["BBRI", "BMRI", "BBCA", "TLKM", "ASII", "ADRO", "GOTO", "AMMN", "ANTM", "UNVR"]:
        if code.lower() in text:
            tickers.append(code)

    if any(k in text for k in ["bank", "kredit", "bi rate", "suku bunga", "leasing", "pinjol", "ojk", "bsi", "sbn"]):
        sector = "Perbankan"
        if not tickers:
            tickers = ["BBRI", "BMRI", "BBCA"]
    elif any(k in text for k in ["emas", "nikel", "tembaga", "tambang", "smelter"]):
        sector = "Tambang"
        if not tickers:
            tickers = ["AMMN", "ANTM"]
    elif any(k in text for k in ["batu bara", "energi", "minyak", "migas"]):
        sector = "Energi"
        if not tickers:
            tickers = ["ADRO"]
    elif any(k in text for k in ["telkom", "menara", "seluler", "komunikasi"]):
        sector = "Telekomunikasi"
        if not tickers:
            tickers = ["TLKM"]
    elif any(k in text for k in ["mobil", "otomotif", "kendaraan", "ev"]):
        sector = "Otomotif"
        if not tickers:
            tickers = ["ASII"]
    elif any(k in text for k in ["teknologi", "startup", "digital", "gojek"]):
        sector = "Teknologi"
        if not tickers:
            tickers = ["GOTO"]
    elif any(k in text for k in ["konsumer", "daya beli", "ritel"]):
        sector = "Konsumer"
        if not tickers:
            tickers = ["UNVR"]
    elif not tickers:
        tickers = ["BBRI", "BBCA"]

    if any(k in text for k in ["suku bunga", "bi rate", "fed", "bank indonesia"]):
        issue = "Suku Bunga BI"
    elif any(k in text for k in ["rupiah", "dolar", "usd", "kurs"]):
        issue = "Nilai Tukar Rupiah"
    elif any(k in text for k in ["emas", "nikel", "tembaga", "batu bara", "minyak", "komoditas"]):
        issue = "Harga Komoditas"
    elif any(k in text for k in ["smelter", "hilirisasi"]):
        issue = "Hilirisasi"
    elif any(k in text for k in ["dividen", "cum date"]):
        issue = "Dividen"
    elif any(k in text for k in ["akuisisi", "merger", "ipo", "rights issue", "spin-off", "ekspansi", "kantor cabang"]):
        issue = "Aksi Korporasi"
    else:
        issue = "Regulasi"

    pos_words = ["naik", "menguat", "ngebut", "tumbuh", "rekor", "untung", "positif", "laba", "ekspansi", "dividen", "betah"]
    neg_words = ["turun", "melemah", "macet", "bengkak", "defisit", "lesu", "anjlok", "rugi", "tekan", "risiko", "tantangan"]
    pos_score = sum(1 for w in pos_words if w in text)
    neg_score = sum(1 for w in neg_words if w in text)
    sent = 1 if pos_score > neg_score else (-1 if neg_score > pos_score else 0)
    impact = 4 if (pos_score + neg_score) >= 2 else 3

    return tickers, sector, sent, impact, issue


def fetch_news_internal() -> list:
    now = time.time()
    if CACHE["news"]["data"] and (now - CACHE["news"]["ts"] < CACHE_TTL):
        return CACHE["news"]["data"]["articles"]

    rss_url = "https://www.cnbcindonesia.com/market/rss"
    feed = feedparser.parse(rss_url)
    articles = []
    for idx, entry in enumerate(feed.entries[:20], start=1):
        title = html.unescape(entry.get("title", "")).strip()
        raw_summary = entry.get("summary", "")
        clean_summary = re.sub(r"<[^>]+>", "", html.unescape(raw_summary)).strip()

        mins = idx * 5
        if entry.get("published_parsed"):
            pub_ts = calendar.timegm(entry.published_parsed)
            mins = max(1, int((now - pub_ts) / 60))

        tickers, sector, sent, impact, issue = classify_news(title, clean_summary)
        articles.append({
            "id": idx,
            "title": title,
            "link": entry.get("link", ""),
            "published": entry.get("published", ""),
            "source": "CNBC Indonesia",
            "mins": mins,
            "tickers": tickers,
            "sector": sector,
            "sent": sent,
            "impact": impact,
            "issue": issue,
            "summary": clean_summary,
        })

    CACHE["news"] = {"ts": now, "data": {"source": "CNBC Indonesia Market", "articles": articles}}
    return articles


def build_quant_analysis(ticker: str, closes: list, highs: list, lows: list, vols: list, info: dict, news_articles: list):
    c_now = closes[-1]
    c_prev = closes[-2] if len(closes) >= 2 else c_now
    chg_1d = round(((c_now - c_prev) / c_prev) * 100, 2) if c_prev else 0.0
    chg_5d = round(((c_now - closes[-6]) / closes[-6]) * 100, 2) if len(closes) >= 6 and closes[-6] else chg_1d
    chg_20d = round(((c_now - closes[-21]) / closes[-21]) * 100, 2) if len(closes) >= 21 and closes[-21] else chg_5d

    recent_20_c = closes[-20:] if len(closes) >= 20 else closes
    recent_20_v = vols[-20:] if len(vols) >= 20 else vols
    ma20 = sum(recent_20_c) / len(recent_20_c)
    avg_vol20 = (sum(recent_20_v) / len(recent_20_v)) if recent_20_v else 0.0
    vol_ratio = round(vols[-1] / avg_vol20, 2) if avg_vol20 > 0 else 1.0

    total_vol20 = sum(recent_20_v)
    vwap20 = (sum(c * v for c, v in zip(recent_20_c, recent_20_v)) / total_vol20) if total_vol20 > 0 else ma20
    rsi14 = calc_rsi(closes, 14)

    low_20 = min(lows[-20:]) if len(lows) >= 20 else min(lows)
    high_20 = max(highs[-20:]) if len(highs) >= 20 else max(highs)

    # Fundamental riil dari Yahoo Finance
    pe = safe_float(info.get("trailingPE"))
    if pe is None:
        eps = safe_float(info.get("trailingEps"))
        pe = (c_now / eps) if (eps and eps > 0) else 0.0
    pe = round(max(0.0, pe), 1)

    pbv = safe_float(info.get("priceToBook"))
    pbv = round(pbv, 2) if (pbv is not None and 0 < pbv < 100) else None

    roe = safe_float(info.get("returnOnEquity"))
    roe_pct = round(roe * 100, 1) if roe is not None else None

    div_rate = safe_float(info.get("dividendRate")) or safe_float(info.get("trailingAnnualDividendRate"))
    if div_rate is not None and c_now > 0:
        div_pct = round((div_rate / c_now) * 100, 1)
    else:
        t_dy = safe_float(info.get("trailingAnnualDividendYield"))
        div_pct = round(t_dy * 100, 1) if t_dy is not None else 0.0

    # Sentimen berita riil untuk emiten ini
    related_news = [n for n in news_articles if ticker in n.get("tickers", [])]
    news_net = sum(n.get("sent", 0) for n in related_news)

    # Hitung skor kuantitatif 0-100 & kumpulkan bukti pendukung vs sanggahan riil
    score = 50
    support = []
    counter = []

    if c_now >= ma20:
        score += 9
        support.append(f"Harga Rp {int(c_now):,} bertahan di atas MA20 (Rp {round_idx_tick(ma20):,})".replace(",", "."))
    else:
        score -= 9
        counter.append([f"Harga masih di bawah MA20 (Rp {round_idx_tick(ma20):,}), tren pendek tertekan".replace(",", "."), "bear"])

    if c_now >= vwap20:
        score += 5
        support.append(f"Di atas VWAP 20 sesi (Rp {round_idx_tick(vwap20):,}), buyer dominan".replace(",", "."))
    else:
        score -= 5
        counter.append([f"Berada di bawah VWAP 20 sesi (Rp {round_idx_tick(vwap20):,})".replace(",", "."), "amber"])

    if chg_5d >= 1.5:
        score += 7
        support.append(f"Momentum 5 sesi menguat +{chg_5d:.2f}%")
    elif chg_5d <= -1.5:
        score -= 7
        counter.append([f"Momentum 5 sesi melemah {chg_5d:.2f}%", "bear"])

    if 30 <= rsi14 <= 65:
        score += 5
        support.append(f"RSI(14) di level sehat {rsi14} (belum jenuh beli)")
    elif rsi14 > 70:
        score -= 6
        counter.append([f"RSI(14) mencapai {rsi14}, rawan aksi ambil untung jangka pendek", "amber"])
    elif rsi14 < 30:
        score += 3
        support.append(f"RSI(14) oversold di {rsi14}, potensi teknikal rebound")
        counter.append([f"Tekanan jual kuat mendorong RSI turun ke {rsi14}", "bear"])

    if vol_ratio >= 1.25:
        if chg_1d >= 0:
            score += 6
            support.append(f"Volume transaksi {vol_ratio}x rata-rata 20 hari disertai penguatan harga")
        else:
            score -= 6
            counter.append([f"Distribusi volume tinggi ({vol_ratio}x rata-rata 20 hari) saat harga turun", "bear"])
    elif vol_ratio < 0.7:
        counter.append([f"Likuiditas harian melandai ({vol_ratio}x rata-rata 20 hari)", "amber"])

    if 0 < pe <= 13:
        score += 8
        support.append(f"Valuasi atraktif: PER {pe}x" + (f" & PBV {pbv}x" if pbv else ""))
    elif pe > 22:
        score -= 6
        counter.append([f"Valuasi relatif premium di PER {pe}x", "amber"])
    elif pe == 0:
        score -= 7
        counter.append(["Belum mencatatkan PER positif pada laporan trailing", "bear"])

    if div_pct >= 4.0:
        score += 6
        support.append(f"Dividen yield menarik sekitar {div_pct}% per tahun")
    elif div_pct == 0:
        counter.append(["Tidak membagikan dividen rutin pada periode terakhir", "amber"])

    if roe_pct is not None:
        if roe_pct >= 12:
            score += 5
            support.append(f"Profitabilitas kuat dengan ROE {roe_pct}%")
        elif roe_pct < 5:
            score -= 5
            counter.append([f"Efisiensi modal rendah (ROE {roe_pct}%)", "amber"])

    if news_net > 0:
        score += 5
        support.append(f"Sentimen berita CNBC Indonesia terkini cenderung positif ({len(related_news)} berita)")
    elif news_net < 0:
        score -= 6
        counter.append([f"Sentimen berita pasar terkini negatif ({len(related_news)} berita terkait)", "bear"])

    # Pastikan selalu minimal 2 poin di masing-masing sisi
    if len(support) < 2:
        support.append(f"Support 20 hari terjaga di area Rp {round_idx_tick(low_20):,}".replace(",", "."))
    if len(support) < 2:
        support.append(f"Rentang penguatan menuju resistance 20 hari Rp {round_idx_tick(high_20):,}".replace(",", "."))
    if len(counter) < 2:
        counter.append([f"Resistance terdekat di Rp {round_idx_tick(high_20):,} berpotensi menahan laju".replace(",", "."), "amber"])
    if len(counter) < 2:
        counter.append([f"Batas risiko gugur jika menembus bawah support Rp {round_idx_tick(low_20):,}".replace(",", "."), "bear"])

    score = max(18, min(92, int(round(score))))
    bias = "Positif" if score >= 60 else ("Negatif" if score <= 44 else "Netral")
    conf = min(88, max(45, 45 + abs(score - 50)))

    # Skenario Bull / Base / Bear berbasis harga riil & fraksi IDX
    spread_up = max(0.06, min(0.18, ((high_20 - c_now) / c_now) + 0.06)) if c_now > 0 else 0.08
    spread_dn = max(0.05, min(0.15, ((c_now - low_20) / c_now) + 0.04)) if c_now > 0 else 0.07

    bull_target = round_idx_tick(c_now * (1.0 + spread_up))
    base_target = round_idx_tick(c_now * (1.0 + (0.02 if bias == "Positif" else (-0.01 if bias == "Negatif" else 0.0))))
    bear_target = round_idx_tick(c_now * (1.0 - spread_dn))

    if bias == "Positif":
        bull_p, base_p, bear_p = 35, 45, 20
    elif bias == "Negatif":
        bull_p, base_p, bear_p = 18, 42, 40
    else:
        bull_p, base_p, bear_p = 26, 48, 26

    return {
        "ticker": ticker,
        "price": round_idx_tick(c_now),
        "change_pct": chg_1d,
        "volume": int(vols[-1]) if vols else 0,
        "pe": pe,
        "pbv": pbv,
        "roe": roe_pct,
        "div": div_pct,
        "rsi14": rsi14,
        "ma20": round_idx_tick(ma20),
        "vwap20": round_idx_tick(vwap20),
        "support_20d": round_idx_tick(low_20),
        "resistance_20d": round_idx_tick(high_20),
        "score": score,
        "bias": bias,
        "conf": conf,
        "support": support[:4],
        "counter": counter[:4],
        "scen": {
            "bull": [bull_p, bull_target],
            "base": [base_p, base_target],
            "bear": [bear_p, bear_target],
        },
    }


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "EVIDA Backend API"}


@app.get("/api/market-pulse")
def get_market_pulse():
    now = time.time()
    if CACHE["pulse"]["data"] and (now - CACHE["pulse"]["ts"] < CACHE_TTL):
        return CACHE["pulse"]["data"]

    try:
        symbols = ["^JKSE"] + WATCHLIST
        df = yf.download(
            tickers=" ".join(symbols),
            period="3mo",
            group_by="ticker",
            auto_adjust=False,
            progress=False,
            threads=True,
        )

        if df is None or df.empty:
            raise HTTPException(status_code=503, detail="Data pasar dari Yahoo Finance sedang tidak tersedia")

        # Tarik fundamental paralel (di-cache 1 jam) + berita terbaru
        news_articles = fetch_news_internal()
        with ThreadPoolExecutor(max_workers=5) as ex:
            infos = dict(zip(WATCHLIST, ex.map(get_cached_info, WATCHLIST)))

        # IHSG
        if "^JKSE" not in df.columns.get_level_values(0):
            raise HTTPException(status_code=503, detail="Data IHSG tidak tersedia")
        ihsg_closes = [safe_float(x) for x in df["^JKSE"]["Close"].dropna().tolist()]
        ihsg_closes = [x for x in ihsg_closes if x is not None]
        if not ihsg_closes:
            raise HTTPException(status_code=503, detail="Data penutupan IHSG kosong")

        ihsg_now = ihsg_closes[-1]
        ihsg_prev = ihsg_closes[-2] if len(ihsg_closes) >= 2 else ihsg_now
        change_pct = round(((ihsg_now - ihsg_prev) / ihsg_prev) * 100, 2) if ihsg_prev else 0.0
        regime = "Risk-On" if change_pct >= 0.5 else ("Risk-Off" if change_pct <= -0.5 else "Neutral")

        movers = []
        top_level = df.columns.get_level_values(0)
        for sym in WATCHLIST:
            if sym not in top_level:
                continue
            sub = df[sym].dropna(subset=["Close"])
            if sub.empty:
                continue
            closes = [safe_float(x) for x in sub["Close"].tolist()]
            highs = [safe_float(x, c) for x, c in zip(sub["High"].tolist(), closes)]
            lows = [safe_float(x, c) for x, c in zip(sub["Low"].tolist(), closes)]
            vols = [safe_int(x, 0) for x in sub["Volume"].tolist()]
            clean = [(c, h, l, v) for c, h, l, v in zip(closes, highs, lows, vols) if c is not None]
            if not clean:
                continue
            c_list, h_list, l_list, v_list = map(list, zip(*clean))
            ticker = sym.replace(".JK", "")
            movers.append(build_quant_analysis(ticker, c_list, h_list, l_list, v_list, infos.get(sym, {}), news_articles))

        result = {
            "index": "IHSG",
            "price": round(ihsg_now, 2),
            "change_pct": change_pct,
            "market_regime": regime,
            "updated_at": time.strftime("%Y-%m-%d %H:%M:%S WIB"),
            "top_movers": movers,
        }
        CACHE["pulse"] = {"ts": now, "data": result}
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/stock/{ticker}")
def get_stock_intelligence(ticker: str, period: str = "3mo"):
    sym = format_idx_ticker(ticker)
    try:
        stock = yf.Ticker(sym)
        hist = stock.history(period=period)
        if hist.empty:
            raise HTTPException(status_code=404, detail=f"Emiten {sym} tidak ditemukan")

        hist = hist.dropna(subset=["Close"])
        info = get_cached_info(sym)
        ohlcv = []
        for date, row in hist.iterrows():
            c = safe_float(row.get("Close"))
            if c is None:
                continue
            ohlcv.append({
                "time": date.strftime("%Y-%m-%d"),
                "open": round(safe_float(row.get("Open"), c), 2),
                "high": round(safe_float(row.get("High"), c), 2),
                "low": round(safe_float(row.get("Low"), c), 2),
                "close": round(c, 2),
                "volume": safe_int(row.get("Volume"), 0),
            })

        if not ohlcv:
            raise HTTPException(status_code=404, detail=f"Riwayat harga {sym} kosong")

        c_now = ohlcv[-1]["close"]
        div_rate = safe_float(info.get("dividendRate")) or safe_float(info.get("trailingAnnualDividendRate"))
        div_pct = round((div_rate / c_now) * 100, 2) if (div_rate and c_now > 0) else None

        return {
            "ticker": sym.replace(".JK", ""),
            "name": info.get("longName", sym),
            "sector": info.get("sector", "N/A"),
            "industry": info.get("industry", "N/A"),
            "current_price": round_idx_tick(c_now),
            "fundamentals": {
                "market_cap": safe_int(info.get("marketCap")) or None,
                "pe_ratio": safe_float(info.get("trailingPE")),
                "pbv_ratio": (lambda v: round(v, 2) if (v is not None and 0 < v < 100) else None)(safe_float(info.get("priceToBook"))),
                "roe": safe_float(info.get("returnOnEquity")),
                "dividend_yield": div_pct,
                "profit_margin": safe_float(info.get("profitMargins")),
            },
            "price_history": ohlcv,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/news")
def get_market_news(limit: int = 15):
    articles = fetch_news_internal()
    return {"source": "CNBC Indonesia Market", "articles": articles[:limit]}
