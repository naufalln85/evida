import { useEffect, useMemo, useState } from 'react'
import { STOCKS, stockOf, type Stock } from '../data'
import { useStore } from '../store'

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
}

const TF_MAP = [
  { label: '5D', period: '5d' },
  { label: '1M', period: '1mo' },
  { label: '3M', period: '3mo' },
  { label: '6M', period: '6mo' },
  { label: '1Y', period: '1y' },
] as const

const fmt = (n: number) => n.toLocaleString('id-ID')

interface Candle {
  t: string
  o: number
  h: number
  l: number
  c: number
  v: number
}

interface StockDetail {
  fundamentals?: {
    market_cap?: number | null
    pe_ratio?: number | null
    pbv_ratio?: number | null
    roe?: number | null
    dividend_yield?: number | null
  }
  price_history?: { time: string; open: number; high: number; low: number; close: number; volume: number }[]
}

function isIdxOpen(): boolean {
  const now = new Date()
  const wib = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
  const day = wib.getDay()
  const mins = wib.getHours() * 60 + wib.getMinutes()
  return day >= 1 && day <= 5 && mins >= 9 * 60 && mins <= 16 * 60
}

export function StockPanel() {
  const { ticker, select, live } = useStore()
  const s = stockOf(ticker)
  const [tf, setTf] = useState<string>('3M')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [detail, setDetail] = useState<StockDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [hover, setHover] = useState<number | null>(null)

  const period = TF_MAP.find((x) => x.label === tf)?.period ?? '3mo'

  useEffect(() => {
    let active = true
    setLoading(true)
    fetch(`/api/stock/${ticker}?period=${period}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setDetail(data)
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [ticker, period])

  const price = live[ticker] ?? s.price

  const candles: Candle[] = useMemo(() => {
    const hist = detail?.price_history
    if (hist && hist.length > 0) {
      return hist.slice(-60).map((d) => ({
        t: d.time,
        o: d.open,
        h: d.high,
        l: d.low,
        c: d.close,
        v: Math.max(1, d.volume),
      }))
    }
    return [{ t: '-', o: price, h: price, l: price, c: price, v: 1 }]
  }, [detail, price])

  const W = 640, H = 260, pad = 8
  const min = Math.min(...candles.map((c) => c.l))
  const max = Math.max(...candles.map((c) => c.h))
  const span = Math.max(1, max - min)
  const y = (v: number) => pad + ((max - v) / span) * (H - 50 - pad)
  const cw = W / Math.max(1, candles.length)

  let cum = 0, cv = 0
  const vwapPts = candles.map((c) => {
    const tp = (c.h + c.l + c.c) / 3
    cum += tp * c.v
    cv += c.v
    return cv > 0 ? cum / cv : c.c
  })
  const vwap = vwapPts.map((v, i) => `${i ? 'L' : 'M'}${i * cw + cw / 2},${y(v)}`).join(' ')
  const maxV = Math.max(1, ...candles.map((c) => c.v))
  const last = candles[candles.length - 1]
  const aboveVwap = last.c >= vwapPts[vwapPts.length - 1]
  const matches = q ? STOCKS.filter((x) => (x.code + x.name).toLowerCase().includes(q.toLowerCase())) : STOCKS
  const hc = hover !== null && candles[hover] ? candles[hover] : null
  const f = detail?.fundamentals

  return (
    <div className="glass flex flex-col p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="relative">
          <div className="flex items-center gap-2 rounded-md border border-edge bg-ink/70 px-3 py-1.5">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38a8ff" strokeWidth="2.5"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
            <input value={q} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onChange={(e) => setQ(e.target.value)}
              placeholder={`${s.code} · cari saham`} className="w-36 bg-transparent font-mono text-sm font-bold text-white outline-none placeholder:text-white" />
          </div>
          {open && (
            <div className="absolute left-0 top-full z-20 mt-1 max-h-60 w-64 overflow-auto rounded-md border border-edge bg-surface shadow-xl">
              {matches.length === 0 && <div className="p-3 text-xs text-slate-500">Saham tidak ditemukan</div>}
              {matches.map((x) => (
                <button key={x.code} onMouseDown={() => { select(x.code); setQ('') }} className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-cyan/10">
                  <span><b className="font-mono text-white">{x.code}</b> <span className="text-slate-500">{x.name}</span></span>
                  <span className={x.chg >= 0 ? 'text-bull' : 'text-bear'}>{x.chg >= 0 ? '+' : ''}{x.chg}%</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <span className="font-mono text-xl font-bold text-white">{fmt(Math.round(price))}</span>
          <span className={`ml-2 font-mono text-xs ${s.chg >= 0 ? 'text-bull' : 'text-bear'}`}>{s.chg >= 0 ? '+' : ''}{s.chg.toFixed(2)}%</span>
          <div className="text-[10px] text-slate-500">{s.name} · {loading ? 'Memuat OHLCV...' : 'Data IDX Asli'}</div>
        </div>
        <div className="ml-auto flex gap-1">
          {TF_MAP.map((t) => (
            <button key={t.label} onClick={() => setTf(t.label)} className={`rounded px-2 py-1 font-mono text-[11px] ${tf === t.label ? 'bg-cyan/20 text-cyan' : 'text-slate-500 hover:text-slate-200'}`}>{t.label}</button>
          ))}
        </div>
      </div>

      {/* Ringkasan Fundamental Asli dari /api/stock/{ticker} */}
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 rounded border border-edge/50 bg-ink/40 px-2.5 py-1.5 font-mono text-[10px] text-slate-400">
        <span>PER <b className="text-white">{f?.pe_ratio ? `${f.pe_ratio.toFixed(1)}x` : (s.pe ? `${s.pe}x` : 'N/A')}</b></span>
        <span>PBV <b className="text-white">{f?.pbv_ratio ? `${f.pbv_ratio.toFixed(2)}x` : 'N/A'}</b></span>
        <span>ROE <b className="text-white">{typeof f?.roe === 'number' ? `${(f.roe * 100).toFixed(1)}%` : 'N/A'}</b></span>
        <span>DIV <b className="text-bull">{typeof f?.dividend_yield === 'number' ? `${f.dividend_yield.toFixed(2)}%` : `${s.div}%`}</b></span>
      </div>

      <div className="mb-1 flex flex-wrap gap-x-4 font-mono text-[10px] text-slate-500">
        <span>{s.code} · {tf} ({(hc ?? last).t})</span>
        <span className="text-amber">— VWAP {fmt(Math.round(vwapPts[vwapPts.length - 1]))}</span>
        <span className={aboveVwap ? 'text-bull' : 'text-bear'}>{aboveVwap ? 'DI ATAS VWAP' : 'DI BAWAH VWAP'}</span>
        {(() => { const c = hc ?? last; return <><span>O {fmt(Math.round(c.o))}</span><span>H {fmt(Math.round(c.h))}</span><span>L {fmt(Math.round(c.l))}</span><span>C {fmt(Math.round(c.c))}</span></> })()}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" onMouseLeave={() => setHover(null)}>
        {[0, 1, 2, 3].map((i) => <line key={i} x1="0" x2={W} y1={pad + i * 50} y2={pad + i * 50} stroke="var(--color-edge)" strokeOpacity=".35" strokeDasharray="2 4" />)}
        {candles.map((c, i) => {
          const up = c.c >= c.o, col = up ? '#10b981' : '#ef4444', x = i * cw + cw / 2
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={x - cw / 2} width={cw} y="0" height={H} fill={hover === i ? '#38a8ff' : 'transparent'} opacity=".08" />
              <line x1={x} x2={x} y1={y(c.h)} y2={y(c.l)} stroke={col} />
              <rect x={x - cw * 0.3} width={cw * 0.6} y={y(Math.max(c.o, c.c))} height={Math.max(1.5, Math.abs(y(c.o) - y(c.c)))} fill={col} />
              <rect x={x - cw * 0.3} width={cw * 0.6} y={H - (c.v / maxV) * 36} height={(c.v / maxV) * 36} fill={col} opacity=".3" />
            </g>
          )
        })}
        <path d={vwap} fill="none" stroke="#f59e0b" strokeWidth="1.5" />
        <line x1="0" x2={W} y1={y(last.c)} y2={y(last.c)} stroke="#38a8ff" strokeDasharray="3 3" strokeOpacity=".7" />
      </svg>
      <OrderBookTape s={s} price={Math.round(price)} />
    </div>
  )
}

function OrderBookTape({ s, price }: { s: Stock; price: number }) {
  const marketOpen = isIdxOpen()
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!marketOpen) return
    const i = setInterval(() => setTick((t) => t + 1), 1500)
    return () => clearInterval(i)
  }, [marketOpen])

  const step = price < 200 ? 1 : price < 500 ? 2 : price < 2000 ? 5 : price < 5000 ? 10 : 25
  const snapped = Math.max(step, Math.round(price / step) * step)
  const r = rng(tick * 31 + s.code.charCodeAt(0) * 17 + 7)
  const asks = Array.from({ length: 6 }, (_, i) => ({ p: snapped + (6 - i) * step, s: Math.round(r() * 9000 + 500) }))
  const bids = Array.from({ length: 6 }, (_, i) => ({ p: Math.max(step, snapped - i * step), s: Math.round(r() * 9000 + 500) }))
  const tape = Array.from({ length: 8 }, (_, i) => {
    const rr = rng(tick * 13 + s.code.charCodeAt(1) * 11 + i * 5 + 1)
    const buy = rr() > (s.chg >= 0 ? 0.4 : 0.6)
    const deltaTicks = Math.round((rr() - 0.5) * 2)
    const timeLabel = marketOpen
      ? new Date(Date.now() - i * 2300).toLocaleTimeString('en-GB')
      : `15:59:${String(58 - i * 4).padStart(2, '0')}`
    return { t: timeLabel, p: Math.max(step, snapped + deltaTicks * step), s: Math.round(rr() * 4000 + 100), buy, b: s.brokers[Math.floor(rr() * s.brokers.length)][0] }
  })

  return (
    <div className="mt-3 grid grid-cols-2 gap-3">
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="label">Kedalaman Order Book</span>
          <span className="rounded bg-edge/60 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
            {marketOpen ? 'SIMULASI' : 'PASAR TUTUP · SIMULASI'}
          </span>
        </div>
        <div className="font-mono text-[11px]">
          {asks.map((a) => <Row key={a.p} {...a} col="239,68,68" tc="text-bear" />)}
          <div className="my-1 border-y border-edge/60 py-0.5 text-center text-cyan">SPREAD {step}</div>
          {bids.map((a) => <Row key={a.p} {...a} col="16,185,129" tc="text-bull" />)}
        </div>
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="label">Execution Tape</span>
          <span className="rounded bg-edge/60 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">SIMULASI</span>
        </div>
        <div className="font-mono text-[11px]">
          {tape.map((t, i) => (
            <div key={i} className="flex justify-between border-b border-edge/30 py-[3px]">
              <span className="text-slate-500">{t.t}</span>
              <span className={t.buy ? 'text-bull' : 'text-bear'}>{fmt(t.p)}</span>
              <span className="text-slate-300">{fmt(t.s)}</span>
              <span className="text-amber">{t.b}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Row({ p, s, col, tc }: { p: number; s: number; col: string; tc: string }) {
  return (
    <div className="relative flex justify-between px-1 py-[2px]">
      <div className="absolute inset-y-0 right-0 transition-all duration-700" style={{ width: `${(s / 9500) * 100}%`, background: `rgba(${col},.18)` }} />
      <span className={`relative ${tc}`}>{fmt(p)}</span><span className="relative">{fmt(s)}</span>
    </div>
  )
}

export function DecisionPanel() {
  const { ticker } = useStore()
  const s = stockOf(ticker)
  const tone = s.bias === 'Positif' ? '#10b981' : s.bias === 'Negatif' ? '#ef4444' : '#f59e0b'
  const sc = [
    { n: 'Bull', p: s.scen.bull[0], t: s.scen.bull[1], c: '#10b981' },
    { n: 'Base', p: s.scen.base[0], t: s.scen.base[1], c: '#38a8ff' },
    { n: 'Bear', p: s.scen.bear[0], t: s.scen.bear[1], c: '#ef4444' },
  ]
  return (
    <div className="glass flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <span className="label text-cyan">AI Decision Engine</span>
        <span className="font-mono text-[10px] text-slate-500">MULTI-FAKTOR · DATA IDX</span>
      </div>
      <div className="flex items-center gap-4 rounded-lg border p-3" style={{ borderColor: tone + '66', background: tone + '1a' }}>
        <div className="relative h-16 w-16 shrink-0">
          <svg viewBox="0 0 36 36" className="-rotate-90">
            <circle cx="18" cy="18" r="15" fill="none" stroke="var(--color-edge)" strokeWidth="3" />
            <circle cx="18" cy="18" r="15" fill="none" stroke={tone} strokeWidth="3" strokeLinecap="round" strokeDasharray={`${(s.conf / 100) * 94.2} 94.2`} style={{ transition: 'stroke-dasharray .6s' }} />
          </svg>
          <span className="absolute inset-0 grid place-items-center font-mono text-sm font-bold text-white">{s.conf}%</span>
        </div>
        <div>
          <div className="text-base font-semibold" style={{ color: tone }}>{s.bias === 'Netral' ? 'Bias Netral' : `Bias ${s.bias}`}</div>
          <div className="font-mono text-xs text-slate-400">Keyakinan {s.conf}% · {s.code} · skor {s.score}/100</div>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div>
          <div className="label mb-2 !text-bull">Bukti Pendukung</div>
          <ul className="space-y-2 text-xs">{s.support.map((x) => <li key={x} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-bull shadow-[0_0_6px_#10b981]" />{x}</li>)}</ul>
        </div>
        <div>
          <div className="label mb-2 !text-bear">Bukti Penyeimbang</div>
          <ul className="space-y-2 text-xs">{s.counter.map(([x, c]) => <li key={x} className="flex gap-2"><span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current ${c === 'bear' ? 'text-bear' : 'text-amber'}`} />{x}</li>)}</ul>
        </div>
      </div>
      <div>
        <div className="label mb-2">Skenario Probabilistik · {s.horizon}</div>
        <div className="grid grid-cols-3 gap-2">
          {sc.map((x) => (
            <div key={x.n} className="rounded-lg border bg-ink/60 p-2.5" style={{ borderColor: x.c + '66' }}>
              <div className="text-[11px] font-semibold" style={{ color: x.c }}>{x.n}</div>
              <div className="font-mono text-xl font-bold text-white">{x.p}%</div>
              <div className="font-mono text-[10px] text-slate-500">TARGET {fmt(x.t)}</div>
              <div className="mt-1.5 h-1 rounded bg-edge"><div className="h-full rounded transition-all" style={{ width: `${x.p * 2}%`, background: x.c }} /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function RiskTracker({ full }: { full?: boolean }) {
  const { rules, addRule, removeRule, ticker } = useStore()
  const [text, setText] = useState('')
  const [adding, setAdding] = useState(false)
  const shown = full ? rules : rules.filter((r) => r.ticker === ticker)
  const col = (v: number) => (v >= 75 ? '#ef4444' : v >= 45 ? '#f59e0b' : '#10b981')
  return (
    <div className="glass p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="label text-bear">Risiko · Pelacak Pembatalan Tesis {full ? '' : `· ${ticker}`}</span>
        <span className="font-mono text-[10px] text-slate-500">{shown.length} TRIGGER AKTIF</span>
      </div>
      <div className="grid gap-x-8 gap-y-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((x) => (
          <div key={x.id} className="group">
            <div className="mb-1 flex justify-between gap-2 text-xs">
              <span>{full && <b className="mr-1.5 font-mono text-cyan">{x.ticker}</b>}{x.text}</span>
              <span className="flex items-center gap-2 font-mono" style={{ color: col(x.value) }}>
                {x.value >= 75 && <span className="rounded bg-bear/20 px-1 text-[9px]">HAMPIR TERPICU</span>}
                {x.value.toFixed(0)}%
                <button onClick={() => removeRule(x.id)} className="text-slate-600 hover:text-bear" aria-label="Hapus">✕</button>
              </span>
            </div>
            <div className="h-1.5 rounded bg-edge/70"><div className="h-full rounded transition-all duration-1000" style={{ width: `${x.value}%`, background: col(x.value), boxShadow: `0 0 8px ${col(x.value)}` }} /></div>
          </div>
        ))}
        {adding ? (
          <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { addRule(text.trim(), ticker); setText(''); setAdding(false) } }} className="flex gap-1.5">
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={`Aturan untuk ${ticker}…`} className="min-w-0 flex-1 rounded border border-edge bg-ink/70 px-2 text-xs text-white outline-none focus:border-cyan" />
            <button className="rounded bg-cyan px-2.5 text-xs font-semibold text-ink">Simpan</button>
          </form>
        ) : (
          <button onClick={() => setAdding(true)} className="rounded-lg border border-dashed border-edge py-2 text-xs text-cyan hover:bg-cyan/10">+ Tambah aturan falsifikasi untuk {ticker}</button>
        )}
      </div>
      {shown.length === 0 && !adding && <p className="mt-3 text-xs text-slate-500">Belum ada aturan untuk {ticker}. Tambahkan kondisi yang membatalkan tesis Anda.</p>}
    </div>
  )
}
