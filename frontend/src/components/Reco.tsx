import { useState } from 'react'
import { NEWS, STOCKS, type Stock } from '../data'
import { useStore } from '../store'

const fmt = (n: number) => Math.round(n).toLocaleString('id-ID')
const ago = (m: number) => (m < 60 ? `${m} mnt lalu` : `${Math.floor(m / 60)} jam lalu`)

function plan(s: Stock, price: number) {
  const safePrice = Math.max(1, price)
  const { bull, base, bear } = s.scen
  const ev = (bull[0] * bull[1] + base[0] * base[1] + bear[0] * bear[1]) / 100 / safePrice - 1
  const stop = Math.max(bear[1], safePrice * 0.95)
  const rr = (base[1] - safePrice) / Math.max(1, safePrice - stop)
  return { ev, stop, rr, tp1: base[1], tp2: bull[1], entryLo: safePrice * 0.995, entryHi: safePrice * 1.005 }
}

export default function Reco() {
  const { reco, setReco, live, latency, select, go } = useStore()
  const [i, setI] = useState(0)

  if (!reco) return null

  // Hitung ulang langsung dari harga & data live terbaru (bukan cache mount awal)
  const picks = [...STOCKS]
    .map((s) => ({ s, p: plan(s, live[s.code] ?? s.price) }))
    .sort((a, b) => {
      const ba = a.s.bias === 'Positif' ? 1 : 0
      const bb = b.s.bias === 'Positif' ? 1 : 0
      if (bb !== ba) return bb - ba
      return b.p.ev * b.s.conf - a.p.ev * a.s.conf
    })
    .slice(0, 3)

  if (picks.length === 0) return null

  const activeIdx = Math.min(i, picks.length - 1)
  const { s, p } = picks[activeIdx]
  const pr = live[s.code] ?? s.price

  // Prioritaskan berita emiten -> sektor terkait -> berita pasar live terbaru
  const firstWord = s.name.split(' ')[0].toLowerCase()
  const exactNews = NEWS.filter(
    (n) =>
      n.tickers.includes(s.code) ||
      n.title.toLowerCase().includes(s.code.toLowerCase()) ||
      (firstWord.length >= 4 && n.title.toLowerCase().includes(firstWord)),
  ).sort((a, b) => a.mins - b.mins)

  const news = [
    ...exactNews,
    ...NEWS.filter((n) => !exactNews.some((e) => e.id === n.id) && n.sector === s.sector).sort((a, b) => a.mins - b.mins),
    ...NEWS.filter((n) => !exactNews.some((e) => e.id === n.id) && n.sector !== s.sector).sort((a, b) => a.mins - b.mins),
  ].slice(0, 3)

  const topBroker = s.brokers[0]
  const rows: [string, string, string][] = [
    [
      'Aliran dana (est.)',
      `Net asing ${s.foreign >= 0 ? '+' : ''}${s.foreign}M. Broker ${topBroker[0]} ${topBroker[1] >= 0 ? 'akumulasi' : 'distribusi'} ${Math.abs(topBroker[1])}% volume.`,
      'text-cyan',
    ],
    ['Teknikal', `${s.support[2] ?? s.support[0]}. Perubahan hari ini ${s.chg >= 0 ? '+' : ''}${s.chg.toFixed(2)}%.`, 'text-bull'],
    ['Valuasi', `PER ${s.pe || '-'}x dengan dividen yield ${s.div}%.`, 'text-amber'],
    ['Risiko utama', `${s.counter[0]?.[0] ?? 'Volatilitas pasar jangka pendek'}.`, 'text-bear'],
  ]

  const close = () => setReco(false)

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={close}>
      <div onClick={(e) => e.stopPropagation()} className="glass max-h-[92vh] w-full max-w-3xl overflow-y-auto !bg-surface p-5 shadow-[0_0_60px_-10px_rgba(16,185,129,.5)]">
        <div className="flex items-start justify-between">
          <div>
            <span className="label !text-bull">
              Rekomendasi Beli · {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}
              {latency > 0 ? ` · Live (${latency} ms)` : ''}
            </span>
            <h2 className="mt-1 text-lg font-semibold text-white">Saham berpotensi untung hari ini</h2>
          </div>
          <button onClick={close} className="text-slate-500 hover:text-white" aria-label="Tutup">✕</button>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {picks.map(({ s: x, p: q }, k) => (
            <button key={x.code} onClick={() => setI(k)} className={`rounded-lg border p-2.5 text-left ${activeIdx === k ? 'border-bull bg-bull/10' : 'border-edge hover:border-slate-500'}`}>
              <div className="flex justify-between"><b className="font-mono text-white">{x.code}</b><span className="font-mono text-[10px] text-bull">#{k + 1}</span></div>
              <div className={`font-mono text-xs ${q.ev >= 0 ? 'text-bull' : 'text-bear'}`}>
                Potensi {q.ev >= 0 ? '+' : ''}{(q.ev * 100).toFixed(1)}%
              </div>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
          <div><div className="font-mono text-3xl font-bold text-white">{s.code}</div><div className="text-xs text-slate-500">{s.name} · {s.sector}</div></div>
          <div className="text-right">
            <div className="flex items-center justify-end gap-2">
              <span className="font-mono text-xl text-white">{fmt(pr)}</span>
              <span className={`font-mono text-xs font-semibold ${s.chg >= 0 ? 'text-bull' : 'text-bear'}`}>
                {s.chg >= 0 ? '+' : ''}{s.chg.toFixed(2)}%
              </span>
            </div>
            <div className="font-mono text-xs text-slate-500">Keyakinan {s.conf}% · Skor {s.score}</div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {([['Zona Beli', `${fmt(p.entryLo)}–${fmt(p.entryHi)}`, 'text-white'], ['Target 1', fmt(p.tp1), 'text-bull'], ['Target 2', fmt(p.tp2), 'text-bull'], ['Stop Loss', fmt(p.stop), 'text-bear'], ['Risk/Reward', `1 : ${Math.max(0, p.rr).toFixed(1)}`, 'text-cyan']] as const).map(([l, v, c]) => (
            <div key={l} className="rounded-lg border border-edge bg-ink/60 p-2.5"><div className="label !text-[9px]">{l}</div><div className={`font-mono text-sm font-bold ${c}`}>{v}</div></div>
          ))}
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <div className="label mb-2">Analisis</div>
            <ul className="space-y-2.5 text-xs">
              {rows.map(([t, d, c]) => <li key={t}><span className={`font-semibold ${c}`}>{t}: </span><span className="text-slate-300">{d}</span></li>)}
            </ul>
            <p className="mt-3 rounded-md border border-edge bg-ink/60 p-2.5 text-xs text-slate-400">
              Skenario: Bull {s.scen.bull[0]}% ({fmt(s.scen.bull[1])}), Base {s.scen.base[0]}% ({fmt(s.scen.base[1])}), Bear {s.scen.bear[0]}% ({fmt(s.scen.bear[1])}). Tesis batal jika harga menembus stop loss.
            </p>
          </div>
          <div>
            <div className="label mb-2 text-cyan">
              {exactNews.length > 0 ? `Berita Terbaru ${s.code}` : `Berita Terkait ${s.sector} & Pasar`}
            </div>
            <div className="space-y-2">
              {news.map((n) => (
                <div key={n.id} className="border-b border-edge/40 pb-2 last:border-0">
                  <div className="text-xs text-slate-200">{n.title}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-slate-500">
                    {n.source} · {ago(n.mins)} · <span className={n.sent > 0 ? 'text-bull' : n.sent < 0 ? 'text-bear' : 'text-amber'}>{n.sent > 0 ? 'Positif' : n.sent < 0 ? 'Negatif' : 'Netral'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={() => select(s.code, true)} className="rounded-md bg-bull px-4 py-2 text-xs font-semibold text-ink hover:brightness-110">Analisis di Command Center</button>
          <button onClick={() => { select(s.code); go('berita') }} className="rounded-md border border-cyan/50 px-4 py-2 text-xs text-cyan hover:bg-cyan/10">Buka berita & isu {s.code}</button>
          <button onClick={close} className="ml-auto text-xs text-slate-500 hover:text-white">Tutup</button>
        </div>
        <p className="mt-3 text-[10px] text-slate-600">Harga, teknikal, dan berita disinkronkan secara live; aliran broker bersifat estimasi. Bukan nasihat investasi.</p>
      </div>
    </div>
  )
}
