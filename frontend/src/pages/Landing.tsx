import { useState } from 'react'
import Globe from '../components/Globe'
import { STOCKS, stockOf } from '../data'
import { useStore } from '../store'

const fmt = (n: number) => Math.round(n).toLocaleString('id-ID')
const PICKS = ['BBRI', 'BMRI', 'AMMN']
const FEATURES = [
  ['saham', 'Pilihan Saham', 'Peringkat skor multi-faktor, filter sektor dan bias, serta watchlist.'],
  ['berita', 'Berita & Isu', 'Animasi penyaluran berita dari sumber hingga saham terdampak.'],
  ['aliran', 'Aliran Dana', 'Net asing per sektor, akumulasi broker, dan peta panas.'],
  ['risiko', 'Risiko & Tesis', 'Aturan falsifikasi dengan pemantauan progres real-time.'],
] as const

export default function Landing() {
  const { go, setReco, select, live } = useStore()
  const [code, setCode] = useState('BMRI')
  const s = stockOf(code), pr = live[code]
  const up = ((s.scen.base[1] - pr) / pr) * 100
  return (
    <div className="-mt-4">
      <section className="relative isolate flex min-h-[760px] flex-col items-center overflow-hidden rounded-3xl border border-edge/60 px-4 pt-14 text-center" style={{ background: 'linear-gradient(180deg, color-mix(in srgb, var(--color-panel) 60%, transparent), transparent)' }}>
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 opacity-60" style={{ background: 'conic-gradient(from 200deg at 50% -20%, transparent, rgba(56,168,255,.25), transparent 30%, rgba(34,211,182,.18), transparent 60%)' }} />
        <div className="flex items-center gap-2 rounded-full border border-edge bg-panel/60 px-3 py-1 text-[11px]">
          <span className="grid h-4 w-4 place-items-center rounded-full bg-bull text-[10px] font-bold text-[#03140d]">✓</span>Cepat. Terverifikasi. Berbasis bukti.
        </div>
        <h1 className="mt-5 font-bold leading-none tracking-tight text-[clamp(64px,14vw,200px)]">
          <span className="bg-gradient-to-b from-white to-slate-500 bg-clip-text text-transparent">EVI</span><span className="text-bull">DENCE</span>
        </h1>
        <p className="mt-4 max-w-xl text-sm text-slate-400 md:text-base">Intelijen pasar saham Indonesia secara instan. Aliran dana, berita, dan keputusan AI dalam satu command center.</p>
        <div className="relative z-10 mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={() => go('command')} className="btn-main px-6 py-2.5 text-sm">Buka Command Center →</button>
          <button onClick={() => setReco(true)} className="rounded-full border border-edge bg-panel/50 px-6 py-2.5 text-sm hover:border-cyan">▶ Rekomendasi Hari Ini</button>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[420px]"><Globe /></div>

        {/* kartu kiri */}
        <div className="glass relative z-10 mt-10 w-full max-w-xs p-4 text-left lg:absolute lg:bottom-24 lg:left-8 lg:mt-0">
          <div className="flex justify-between"><span className="label">Sinyal dianalisis</span><span className="flex items-center gap-1 text-[10px] text-bull"><span className="h-1.5 w-1.5 rounded-full bg-bull" style={{ animation: 'pulse-dot 1.2s infinite' }} />Live</span></div>
          <div className="mt-1 font-mono text-3xl font-bold text-white">14,2K+</div>
          <div className="text-xs text-slate-500">Dari aliran dana, broker, dan berita hari ini</div>
          <div className="mt-3 flex items-center">
            {['YP', 'CC', 'KZ', 'BK'].map((b, i) => <span key={b} className="-ml-2 grid h-7 w-7 place-items-center rounded-full border-2 border-ink bg-gradient-to-br from-cyan to-bull text-[9px] font-bold text-[#03140d] first:ml-0" style={{ opacity: 1 - i * 0.1 }}>{b}</span>)}
            <span className="-ml-2 rounded-full border-2 border-ink bg-bull px-2 py-0.5 text-[10px] font-bold text-[#03140d]">+25K</span>
          </div>
        </div>
        {/* kartu kanan */}
        <div className="glass relative z-10 mt-4 w-full max-w-xs p-4 text-left lg:absolute lg:bottom-24 lg:right-8 lg:mt-0">
          <div className="label">Rekomendasi teratas</div>
          <div className="mt-2 flex gap-2">
            <div className="flex-1 rounded-lg border border-edge bg-ink/60 p-2"><div className="label !text-[9px]">Harga</div><div className="font-mono text-lg font-bold text-white">{fmt(pr)}</div></div>
            <select value={code} onChange={(e) => setCode(e.target.value)} className="rounded-lg border border-edge bg-ink px-2 font-mono text-sm text-white">{PICKS.map((c) => <option key={c}>{c}</option>)}</select>
          </div>
          <div className="mt-2 flex items-center justify-between rounded-lg border border-edge bg-ink/60 p-2">
            <div><div className="label !text-[9px]">Target 1</div><div className="font-mono text-lg font-bold text-bull">{fmt(s.scen.base[1])}</div></div>
            <div className="text-right font-mono text-xs text-bull">+{up.toFixed(1)}%<div className="text-slate-500">Keyakinan {s.conf}%</div></div>
          </div>
          <button onClick={() => select(code, true)} className="btn-main mt-3 w-full py-2 text-sm">Analisis {code} →</button>
        </div>
      </section>

      <div className="mt-8 text-center">
        <div className="label">Sumber data & berita terpercaya</div>
        <div className="mt-3 flex flex-wrap justify-center gap-x-10 gap-y-2 text-lg font-semibold text-slate-500">
          {['IDX', 'Bloomberg', 'Reuters', 'Kontan', 'CNBC Indonesia', 'Bisnis.com'].map((n) => <span key={n}>{n}</span>)}
        </div>
      </div>

      <div className="mt-12 text-center">
        <div className="label text-cyan">Modul Utama</div>
        <h2 className="mt-1 text-2xl font-semibold text-white">Semua yang Anda butuhkan untuk keputusan berbasis bukti</h2>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(([r, t, d]) => (
          <button key={r} onClick={() => go(r)} className="glass p-5 text-left transition hover:-translate-y-1">
            <div className="font-semibold text-white">{t}</div>
            <p className="mt-2 text-xs text-slate-400">{d}</p>
            <div className="mt-4 text-xs text-cyan">Buka →</div>
          </button>
        ))}
      </div>
      <div className="mt-4 text-center font-mono text-[10px] text-slate-600">{STOCKS.length} saham dipantau · data simulasi, bukan nasihat investasi</div>

      <footer className="mt-10 border-t border-edge/60 pt-6 pb-4 text-center">
        <div className="label text-slate-500">by</div>
        <div className="mt-2 flex flex-col items-center justify-center gap-1 text-sm font-medium text-slate-300 sm:flex-row sm:flex-wrap sm:gap-x-4">
          <span>Muhammad Fakhri Rizal Ramdhani</span>
          <span className="hidden text-slate-600 sm:inline">·</span>
          <span>Naufal Maulana Hasan</span>
          <span className="hidden text-slate-600 sm:inline">·</span>
          <span>Wikky Fawwaz Al Maki</span>
        </div>
      </footer>
    </div>
  )
}
