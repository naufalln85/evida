import { useEffect, useMemo, useState } from 'react'
import FlowTorus from '../components/FlowTorus'
import NewsFlow from '../components/NewsFlow'
import { DecisionPanel, RiskTracker, StockPanel } from '../components/Terminal'
import { ISSUES, NEWS, SECTORS, STOCKS, stockOf, type Bias, type News } from '../data'
import { useStore } from '../store'

const sentCol = (s: number) => (s > 0 ? 'text-bull' : s < 0 ? 'text-bear' : 'text-amber')
const sentTxt = (s: number) => (s > 0 ? 'Positif' : s < 0 ? 'Negatif' : 'Netral')
const biasCol = (b: Bias) => (b === 'Positif' ? 'text-bull border-bull/40 bg-bull/10' : b === 'Negatif' ? 'text-bear border-bear/40 bg-bear/10' : 'text-amber border-amber/40 bg-amber/10')
const fmt = (n: number) => n.toLocaleString('id-ID')
const ago = (m: number) => (m < 60 ? `${m} mnt lalu` : `${Math.floor(m / 60)} jam lalu`)

function Head({ t, sub }: { t: string; sub: string }) {
  return (
    <div className="mb-1">
      <h1 className="text-xl font-semibold text-white">{t}</h1>
      <p className="text-xs text-slate-500">{sub}</p>
    </div>
  )
}

/** Berita yang masuk bertahap seolah live */
export function useLiveNews() {
  const [n, setN] = useState(8)
  useEffect(() => {
    const i = setInterval(() => setN((v) => (v < NEWS.length ? v + 1 : v)), 7000)
    return () => clearInterval(i)
  }, [])
  return useMemo(() => NEWS.slice(0, n).map((x, i) => ({ ...x, fresh: i === n - 1 && n > 8 })), [n])
}

export function Command() {
  const { ticker, go } = useStore()
  const news = useLiveNews().filter((n) => n.tickers.includes(ticker)).slice(0, 3)
  return (
    <>
      <FlowTorus />
      <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <StockPanel />
        <div className="flex flex-col gap-4">
          <DecisionPanel />
          <div className="glass p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="label text-cyan">Berita Terkait {ticker}</span>
              <button onClick={() => go('berita')} className="text-[11px] text-cyan hover:underline">Lihat semua →</button>
            </div>
            {news.length === 0 && <p className="text-xs text-slate-500">Belum ada berita untuk saham ini.</p>}
            {news.map((n) => (
              <button key={n.id} onClick={() => go('berita')} className="block w-full border-b border-edge/40 py-2 text-left last:border-0">
                <div className="text-xs text-slate-200">{n.title}</div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-500">{n.source} · {ago(n.mins)} · <span className={sentCol(n.sent)}>{sentTxt(n.sent)}</span></div>
              </button>
            ))}
          </div>
        </div>
      </div>
      <RiskTracker />
    </>
  )
}

export function Saham() {
  const { select, watch, toggleWatch, live } = useStore()
  const [sector, setSector] = useState('Semua')
  const [bias, setBias] = useState<'Semua' | Bias>('Semua')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<'score' | 'chg' | 'foreign' | 'div'>('score')
  const [onlyWatch, setOnlyWatch] = useState(false)
  const list = STOCKS.filter((s) => (sector === 'Semua' || s.sector === sector) && (bias === 'Semua' || s.bias === bias) && (!onlyWatch || watch.includes(s.code)) && (s.code + s.name).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b[sort] - a[sort])
  const picks = [...STOCKS].sort((a, b) => b.score - a.score).slice(0, 3)
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-[11px] ${on ? 'border-cyan bg-cyan/15 text-cyan' : 'border-edge text-slate-400 hover:text-white'}`
  return (
    <>
      <Head t="Pilihan Saham" sub="Peringkat saham berdasarkan skor multi-faktor EVIDA: aliran dana, broker, teknikal, berita, dan valuasi. Data simulasi, bukan nasihat investasi." />
      <div className="grid gap-4 md:grid-cols-3">
        {picks.map((s, i) => (
          <div key={s.code} className="glass p-4" style={{ boxShadow: i === 0 ? '0 0 30px -6px rgba(16,185,129,.5)' : undefined }}>
            <div className="flex items-center justify-between">
              <span className="label !text-bull">Top Pick #{i + 1}</span>
              <span className={`rounded-full border px-2 py-0.5 text-[10px] ${biasCol(s.bias)}`}>Bias {s.bias}</span>
            </div>
            <div className="mt-2 flex items-end justify-between">
              <div><div className="font-mono text-2xl font-bold text-white">{s.code}</div><div className="text-xs text-slate-500">{s.name}</div></div>
              <div className="text-right"><div className="font-mono text-lg text-white">{fmt(live[s.code])}</div><div className={`font-mono text-xs ${s.chg >= 0 ? 'text-bull' : 'text-bear'}`}>{s.chg >= 0 ? '+' : ''}{s.chg}%</div></div>
            </div>
            <p className="mt-3 text-xs text-slate-300">{s.support[0]}.</p>
            <p className="mt-1 text-xs text-slate-500">Risiko: {s.counter[0][0]}.</p>
            <div className="mt-3 flex items-center gap-2">
              <div className="h-1.5 flex-1 rounded bg-edge"><div className="h-full rounded bg-bull" style={{ width: `${s.score}%` }} /></div>
              <span className="font-mono text-xs text-bull">{s.score}</span>
            </div>
            <button onClick={() => select(s.code, true)} className="mt-3 w-full rounded-md bg-bull py-1.5 text-xs font-semibold text-ink hover:brightness-110">Analisis di Command Center</button>
          </div>
        ))}
      </div>
      <div className="glass p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kode atau nama…" className="w-48 rounded-md border border-edge bg-ink/70 px-3 py-1.5 text-xs text-white outline-none focus:border-cyan" />
          {['Semua', ...SECTORS].map((s) => <button key={s} onClick={() => setSector(s)} className={chip(sector === s)}>{s}</button>)}
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {(['Semua', 'Positif', 'Netral', 'Negatif'] as const).map((b) => <button key={b} onClick={() => setBias(b)} className={chip(bias === b)}>{b === 'Semua' ? 'Semua bias' : `Bias ${b}`}</button>)}
          <button onClick={() => setOnlyWatch(!onlyWatch)} className={chip(onlyWatch)}>★ Watchlist</button>
          <span className="ml-auto text-[11px] text-slate-500">Urutkan:</span>
          {([['score', 'Skor'], ['chg', 'Perubahan'], ['foreign', 'Net Asing'], ['div', 'Dividen']] as const).map(([k, l]) => <button key={k} onClick={() => setSort(k)} className={chip(sort === k)}>{l}</button>)}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left font-mono text-xs">
            <thead className="label"><tr><th className="py-2"></th><th>Kode</th><th>Sektor</th><th className="text-right">Harga</th><th className="text-right">Chg%</th><th className="text-right">Net Asing (M)</th><th className="text-right">PER</th><th className="text-right">Div%</th><th>Bias</th><th className="text-right">Skor</th></tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.code} onClick={() => select(s.code, true)} className="cursor-pointer border-t border-edge/40 hover:bg-cyan/5">
                  <td className="py-2" onClick={(e) => { e.stopPropagation(); toggleWatch(s.code) }}><span className={watch.includes(s.code) ? 'text-amber' : 'text-slate-600 hover:text-amber'}>★</span></td>
                  <td><b className="text-white">{s.code}</b> <span className="font-sans text-slate-500">{s.name}</span></td>
                  <td className="font-sans text-slate-400">{s.sector}</td>
                  <td className="text-right text-white">{fmt(live[s.code])}</td>
                  <td className={`text-right ${s.chg >= 0 ? 'text-bull' : 'text-bear'}`}>{s.chg >= 0 ? '+' : ''}{s.chg}</td>
                  <td className={`text-right ${s.foreign >= 0 ? 'text-bull' : 'text-bear'}`}>{s.foreign >= 0 ? '+' : ''}{s.foreign}</td>
                  <td className="text-right">{s.pe || '-'}</td><td className="text-right">{s.div}</td>
                  <td><span className={`rounded-full border px-2 py-0.5 font-sans text-[10px] ${biasCol(s.bias)}`}>{s.bias}</span></td>
                  <td className="text-right text-white">{s.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.length === 0 && <p className="py-6 text-center text-xs text-slate-500">Tidak ada saham yang cocok dengan filter.</p>}
        </div>
      </div>
    </>
  )
}

export function Berita() {
  const { select, go, ticker, live } = useStore()
  const all = useLiveNews()
  const latestOf = (c: string) => [...NEWS].filter((n) => n.tickers.includes(c)).sort((a, b) => a.mins - b.mins)[0]?.id ?? 1
  const [sel, setSel] = useState<number>(() => latestOf(ticker))
  const [sent, setSent] = useState<'all' | 1 | 0 | -1>('all')
  const [issue, setIssue] = useState('Semua')
  const [tk, setTk] = useState(ticker)
  // saham yang dipilih di mana pun langsung membuka berita terbarunya
  useEffect(() => { setTk(ticker); setSel(latestOf(ticker)); setIssue('Semua'); setSent('all') }, [ticker])
  const st = tk === 'Semua' ? null : stockOf(tk)
  const feed = all.filter((n) => (sent === 'all' || n.sent === sent) && (issue === 'Semua' || n.issue === issue) && (tk === 'Semua' || n.tickers.includes(tk))).sort((a, b) => a.mins - b.mins)
  const cur: News = all.find((n) => n.id === sel) ?? all[0]
  const issues = ISSUES.map((i) => {
    const ns = all.filter((n) => n.issue === i)
    return { i, c: ns.length, net: ns.reduce((a, n) => a + n.sent * n.impact, 0), t: [...new Set(ns.flatMap((n) => n.tickers))] }
  }).filter((x) => x.c).sort((a, b) => b.c - a.c)
  const chip = (on: boolean) => `rounded-full border px-2.5 py-0.5 text-[11px] ${on ? 'border-cyan bg-cyan/15 text-cyan' : 'border-edge text-slate-400 hover:text-white'}`
  return (
    <>
      <Head t="Berita & Isu Saham" sub="Pilih berita untuk melihat penyaluran dampaknya dari sumber, mesin analisis, sektor, hingga saham terdampak." />
      {st && (
        <div className="glass flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
          <div><div className="font-mono text-2xl font-bold text-white">{st.code}</div><div className="text-xs text-slate-500">{st.name} · {st.sector}</div></div>
          <div><div className="font-mono text-lg text-white">{fmt(live[st.code])}</div><div className={`font-mono text-xs ${st.chg >= 0 ? 'text-bull' : 'text-bear'}`}>{st.chg >= 0 ? '+' : ''}{st.chg}%</div></div>
          <span className={`rounded-full border px-2.5 py-1 text-[11px] ${biasCol(st.bias)}`}>Bias {st.bias} · {st.conf}%</span>
          <div className="min-w-[240px] flex-1 text-xs text-slate-400">
            <span className="text-slate-500">Isu utama: </span>{[...new Set(all.filter((n) => n.tickers.includes(st.code)).map((n) => n.issue))].join(', ') || 'tidak ada'}
            <span className="ml-2 text-slate-500">· {all.filter((n) => n.tickers.includes(st.code)).length} berita</span>
          </div>
          <button onClick={() => go('command')} className="rounded-md border border-cyan/40 px-3 py-1 text-xs text-cyan hover:bg-cyan/10">Buka grafik {st.code}</button>
        </div>
      )}
      <div className="glass p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="label text-cyan">Penyaluran Berita Real-Time</span>
          <span className="flex items-center gap-1.5 font-mono text-[10px] text-slate-500"><span className="h-1.5 w-1.5 rounded-full bg-bear" style={{ animation: 'pulse-dot 1.2s infinite' }} />LIVE · {all.length} berita</span>
        </div>
        <NewsFlow news={cur} />
        <div className="mt-2 rounded-lg border border-edge bg-ink/60 p-3">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className={`font-semibold ${sentCol(cur.sent)}`}>{sentTxt(cur.sent)}</span>
            <span className="text-slate-500">· Dampak {'●'.repeat(cur.impact)}{'○'.repeat(5 - cur.impact)} · Isu: {cur.issue}</span>
          </div>
          <div className="mt-1 text-sm font-medium text-white">{cur.title}</div>
          <p className="mt-1 text-xs text-slate-400">{cur.summary}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {cur.tickers.map((t) => <button key={t} onClick={() => select(t, true)} className="rounded border border-cyan/40 px-2 py-0.5 font-mono text-[11px] text-cyan hover:bg-cyan/10">Analisis {t}</button>)}
          </div>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="glass p-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="label mr-2">Feed Berita</span>
            {([['all', 'Semua'], [1, 'Positif'], [0, 'Netral'], [-1, 'Negatif']] as const).map(([k, l]) => <button key={l} onClick={() => setSent(k)} className={chip(sent === k)}>{l}</button>)}
            <select value={tk} onChange={(e) => { if (e.target.value === 'Semua') setTk('Semua'); else select(e.target.value) }} className="ml-auto rounded border border-edge bg-ink px-2 py-1 text-[11px] text-slate-300">
              <option>Semua</option>{STOCKS.map((s) => <option key={s.code}>{s.code}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            {feed.map((n) => (
              <button key={n.id} onClick={() => setSel(n.id)} className={`block w-full rounded-lg border p-2.5 text-left transition ${sel === n.id ? 'border-cyan/60 bg-cyan/10' : 'border-edge/50 hover:border-edge'}`}>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs text-slate-100">{n.title}</span>
                  {n.fresh && <span className="shrink-0 rounded bg-bear px-1.5 text-[9px] font-bold text-[#fff]">BARU</span>}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 font-mono text-[10px] text-slate-500">
                  <span>{n.source}</span><span>{ago(n.mins)}</span><span className={sentCol(n.sent)}>{sentTxt(n.sent)}</span><span className="text-amber">{n.issue}</span>
                  <span className="text-cyan">{n.tickers.join(' ')}</span>
                </div>
              </button>
            ))}
            {feed.length === 0 && <p className="py-4 text-center text-xs text-slate-500">Tidak ada berita dengan filter ini.</p>}
          </div>
        </div>
        <div className="glass p-4">
          <div className="mb-3 flex items-center justify-between"><span className="label text-amber">Isu Pasar Terkini</span>
            {issue !== 'Semua' && <button onClick={() => setIssue('Semua')} className="text-[11px] text-cyan">Reset</button>}</div>
          <div className="space-y-2">
            {issues.map((x) => (
              <button key={x.i} onClick={() => setIssue(x.i)} className={`block w-full rounded-lg border p-2.5 text-left ${issue === x.i ? 'border-amber/60 bg-amber/10' : 'border-edge/50 hover:border-edge'}`}>
                <div className="flex justify-between text-xs"><span className="font-medium text-white">{x.i}</span><span className="font-mono text-slate-500">{x.c} berita</span></div>
                <div className="mt-1.5 h-1 rounded bg-edge"><div className="h-full rounded" style={{ width: `${Math.min(100, 50 + x.net * 6)}%`, background: x.net >= 0 ? '#10b981' : '#ef4444' }} /></div>
                <div className="mt-1 flex justify-between font-mono text-[10px]"><span className={x.net >= 0 ? 'text-bull' : 'text-bear'}>Dampak bersih {x.net > 0 ? '+' : ''}{x.net}</span><span className="text-cyan">{x.t.slice(0, 4).join(' ')}</span></div>
              </button>
            ))}
          </div>
          <button onClick={() => go('saham')} className="mt-3 w-full rounded-md border border-edge py-1.5 text-xs text-slate-300 hover:border-cyan hover:text-cyan">Lihat pilihan saham →</button>
        </div>
      </div>
    </>
  )
}

export function Aliran() {
  const { select } = useStore()
  const sec = SECTORS.map((s) => {
    const st = STOCKS.filter((x) => x.sector === s)
    return { s, f: st.reduce((a, x) => a + x.foreign, 0), n: st.length }
  }).sort((a, b) => b.f - a.f)
  const mx = Math.max(...sec.map((x) => Math.abs(x.f)))
  const [mode, setMode] = useState<'akum' | 'dist'>('akum')
  const rows = STOCKS.flatMap((s) => s.brokers.map(([b, v]) => ({ code: s.code, b, v }))).filter((r) => (mode === 'akum' ? r.v > 0 : r.v < 0)).sort((a, b) => (mode === 'akum' ? b.v - a.v : a.v - b.v)).slice(0, 10)
  return (
    <>
      <Head t="Aliran Dana" sub="Net asing per sektor dan akumulasi/distribusi broker. Klik baris untuk menganalisis saham." />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="glass p-4">
          <div className="label mb-3 text-cyan">Net Asing per Sektor (Rp M)</div>
          <div className="space-y-3">
            {sec.map((x) => (
              <div key={x.s}>
                <div className="mb-1 flex justify-between text-xs"><span>{x.s} <span className="text-slate-600">· {x.n} saham</span></span><span className={`font-mono ${x.f >= 0 ? 'text-bull' : 'text-bear'}`}>{x.f >= 0 ? '+' : ''}{x.f}</span></div>
                <div className="relative h-2 rounded bg-edge/50"><div className="absolute top-0 h-full rounded transition-all" style={{ [x.f >= 0 ? 'left' : 'right']: '50%', width: `${(Math.abs(x.f) / mx) * 50}%`, background: x.f >= 0 ? '#10b981' : '#ef4444' }} /><div className="absolute left-1/2 top-[-2px] h-3 w-px bg-slate-500" /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="glass p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="label text-amber">Aktivitas Broker</span>
            <div className="flex gap-1">{(['akum', 'dist'] as const).map((m) => <button key={m} onClick={() => setMode(m)} className={`rounded px-2.5 py-1 text-[11px] ${mode === m ? 'bg-cyan/20 text-cyan' : 'text-slate-500'}`}>{m === 'akum' ? 'Akumulasi' : 'Distribusi'}</button>)}</div>
          </div>
          <table className="w-full font-mono text-xs"><tbody>
            {rows.map((r, i) => (
              <tr key={i} onClick={() => select(r.code, true)} className="cursor-pointer border-t border-edge/40 hover:bg-cyan/5">
                <td className="py-1.5 text-white">{r.code}</td><td className="text-amber">{r.b}</td>
                <td className="w-1/2"><div className="h-1.5 rounded bg-edge/50"><div className="h-full rounded" style={{ width: `${Math.min(100, Math.abs(r.v) * 2.5)}%`, background: r.v > 0 ? '#10b981' : '#ef4444' }} /></div></td>
                <td className={`text-right ${r.v > 0 ? 'text-bull' : 'text-bear'}`}>{r.v > 0 ? '+' : ''}{r.v}%</td>
              </tr>
            ))}
          </tbody></table>
        </div>
      </div>
      <div className="glass p-4">
        <div className="label mb-3">Peta Panas Saham</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {STOCKS.map((s) => {
            const a = Math.min(0.55, Math.abs(s.chg) / 4 + 0.12)
            return <button key={s.code} onClick={() => select(s.code, true)} className="rounded-lg border border-edge/60 p-3 text-left hover:border-cyan" style={{ background: `rgba(${s.chg >= 0 ? '16,185,129' : '239,68,68'},${a})` }}>
              <div className="font-mono text-sm font-bold text-white">{s.code}</div><div className="font-mono text-xs text-white/80">{s.chg >= 0 ? '+' : ''}{s.chg}%</div></button>
          })}
        </div>
      </div>
    </>
  )
}

export function Risiko() {
  const { ticker, select } = useStore()
  const s = stockOf(ticker)
  return (
    <>
      <Head t="Risiko & Tesis" sub="Tulis kondisi yang akan membatalkan tesis Anda. EVIDA memantau tiap aturan dan memberi peringatan saat mendekati pemicu." />
      <div className="glass flex flex-wrap items-center gap-2 p-3">
        <span className="label mr-2">Saham aktif</span>
        {STOCKS.map((x) => <button key={x.code} onClick={() => select(x.code)} className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${ticker === x.code ? 'border-cyan bg-cyan/15 text-cyan' : 'border-edge text-slate-400 hover:text-white'}`}>{x.code}</button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <div className="glass p-4">
          <div className="label mb-2 text-cyan">Tesis {s.code}</div>
          <p className="text-sm text-slate-200">{s.support[0]}. Bias <b className={s.bias === 'Positif' ? 'text-bull' : s.bias === 'Negatif' ? 'text-bear' : 'text-amber'}>{s.bias}</b> dengan keyakinan {s.conf}%.</p>
          <div className="label mb-1 mt-4 text-bear">Risiko utama</div>
          <ul className="space-y-1.5 text-xs">{s.counter.map(([c]) => <li key={c}>• {c}</li>)}</ul>
        </div>
        <RiskTracker full />
      </div>
    </>
  )
}
