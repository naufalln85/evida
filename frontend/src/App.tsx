import { useState } from 'react'
import { NEWS, STOCKS, stockOf } from './data'
import Landing from './pages/Landing'
import Logo from './components/Logo'
import { Aliran, Berita, Command, Risiko, Saham } from './pages/Pages'
import Reco from './components/Reco'
import { Provider, ROUTES, useStore } from './store'

const TAGS = ['Saham apa yang bagus?', 'Berita terbaru', 'Cek risiko tesis', 'Cari kontradiksi']

function Header() {
  const { route, go, ihsg, latency, select, live, setReco, theme, toggleTheme } = useStore()
  const home = route === ''
  const [q, setQ] = useState('')
  const find = (e: React.FormEvent) => {
    e.preventDefault()
    const m = STOCKS.find((s) => (s.code + s.name).toLowerCase().includes(q.trim().toLowerCase()))
    if (m && q.trim()) { select(m.code, true); setQ('') }
  }
  return (
    <header className="sticky top-0 z-30 border-b border-edge/70 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5">
        <button onClick={() => go('')} aria-label="Beranda"><Logo height={38} /></button>
        <nav className="order-last flex w-full gap-1 overflow-x-auto rounded-full border border-edge bg-panel/50 p-1 text-xs lg:order-none lg:ml-4 lg:w-auto">
          {ROUTES.map(([r, l]) => (
            <button key={r} onClick={() => go(r)} className={`whitespace-nowrap rounded-full px-3 py-1.5 ${route === r ? 'bg-cyan/20 text-cyan' : 'text-slate-400 hover:text-white'}`}>{l}</button>
          ))}
        </nav>
        <button onClick={() => setReco(true)} className="ml-auto hidden items-center gap-1.5 rounded-full border border-bull/50 bg-bull/15 px-3 py-1 text-xs font-semibold text-bull hover:bg-bull/25 md:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-bull" style={{ animation: 'pulse-dot 1.2s infinite' }} />Rekomendasi Beli Hari Ini
        </button>
        <form onSubmit={find} className={home ? 'hidden' : 'hidden md:block'}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari saham, Enter…" className="w-40 rounded-full border border-edge bg-panel/50 px-3 py-1 text-xs text-white outline-none focus:border-cyan" />
        </form>
        <div className={`${home ? 'hidden' : 'hidden xl:flex'} items-center gap-2 rounded-full border border-bull/40 bg-bull/10 px-3 py-1 font-mono text-[11px]`}>
          <span className="h-1.5 w-1.5 rounded-full bg-bull" style={{ animation: 'pulse-dot 1.4s infinite' }} />
          <span className="text-bull">Risk-On</span><span className="text-slate-600">|</span>
          <span>IHSG <span className={ihsg < 0 ? 'text-bear' : 'text-bull'}>{ihsg >= 0 ? '+' : ''}{ihsg.toFixed(2)}%</span></span><span className="text-slate-600">|</span>
          <span>Latensi: <span className="text-cyan">{latency}ms</span></span>
        </div>
        <button onClick={toggleTheme} aria-label="Ganti tema" title={theme === 'dark' ? 'Mode terang' : 'Mode gelap'} className="grid h-8 w-8 place-items-center rounded-full border border-edge bg-panel/60 text-cyan hover:border-cyan">
          {theme === 'dark'
            ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
            : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>}
        </button>
      </div>
      <div className="overflow-hidden border-t border-edge/40 py-1 font-mono text-[11px]">
        <div className="flex w-max gap-8 whitespace-nowrap" style={{ animation: 'ticker 50s linear infinite' }}>
          {[0, 1].map((k) => (
            <div key={k} className="flex gap-8">
              {STOCKS.map((s) => (
                <button key={s.code + k} onClick={() => select(s.code, true)} className="hover:text-white">
                  <span className="text-slate-300">{s.code}</span> {live[s.code].toLocaleString('id-ID')} <span className={s.chg < 0 ? 'text-bear' : 'text-bull'}>{s.chg > 0 ? '+' : ''}{s.chg}%</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </header>
  )
}

function Copilot() {
  const { ticker, select, go, rules } = useStore()
  const [msg, setMsg] = useState('')
  const [reply, setReply] = useState('')
  const [thinking, setThinking] = useState(false)
  const answer = (m: string) => {
    const low = m.toLowerCase()
    const hit = STOCKS.find((s) => low.includes(s.code.toLowerCase()) || low.includes(s.name.split(' ')[0].toLowerCase()))
    if (hit) {
      select(hit.code)
      return `${hit.code}: bias ${hit.bias} (keyakinan ${hit.conf}%, skor ${hit.score}). Pendukung: ${hit.support[0]}. Risiko: ${hit.counter[0][0]}. Skenario dasar menuju ${hit.scen.base[1].toLocaleString('id-ID')} (${hit.scen.base[0]}%).`
    }
    if (/bagus|pilih|rekomendasi|saham apa/.test(low)) {
      const t = [...STOCKS].sort((a, b) => b.score - a.score).slice(0, 3)
      return `Tiga saham dengan skor tertinggi: ${t.map((s) => `${s.code} (${s.score})`).join(', ')}. Buka menu Pilihan Saham untuk filter lengkap.`
    }
    if (/berita|news|isu/.test(low)) {
      const n = NEWS.filter((x) => x.tickers.includes(ticker))[0] ?? NEWS[0]
      return `Berita terbaru ${ticker}: "${n.title}" (${n.source}). Buka Berita & Isu untuk melihat penyaluran dampaknya.`
    }
    if (/risiko|risk|tesis|invalid/.test(low)) {
      const r = rules.filter((x) => x.ticker === ticker).sort((a, b) => b.value - a.value)[0]
      return r ? `Trigger terdekat ${ticker}: "${r.text}" di ${r.value.toFixed(0)}% menuju pemicu.` : `Belum ada aturan falsifikasi untuk ${ticker}. Tambahkan di menu Risiko & Tesis.`
    }
    if (/kontradiksi|counter|lawan/.test(low)) {
      const s = stockOf(ticker)
      return `Bukti penyeimbang ${ticker}: ${s.counter.map((c) => c[0]).join('; ')}.`
    }
    const s = stockOf(ticker)
    return `Untuk ${ticker}, bias ${s.bias} dengan keyakinan ${s.conf}%. Coba tanyakan kode saham, "saham apa yang bagus", berita, atau risiko.`
  }
  const send = (m: string) => {
    if (!m.trim()) return
    setMsg(''); setThinking(true); setReply('')
    setTimeout(() => { setReply(answer(m)); setThinking(false) }, 700)
    if (/bagus|pilih|rekomendasi|saham apa/.test(m.toLowerCase())) go('saham')
    else if (/berita|news|isu/.test(m.toLowerCase())) go('berita')
    else if (/risiko|risk|tesis|invalid/.test(m.toLowerCase())) go('risiko')
  }
  return (
    <div className="fixed inset-x-0 bottom-4 z-40 px-4">
      <div className="glass mx-auto max-w-3xl p-3 shadow-[0_0_40px_-6px_rgba(56,168,255,.4)]">
        {(reply || thinking) && (
          <div className="mb-2 rounded-md bg-ink/80 p-2.5 text-xs text-slate-300">
            <span className="font-semibold text-cyan">Copilot · </span>{thinking ? 'Menganalisis aliran dana, broker, dan berita…' : reply}
            {!thinking && <button onClick={() => setReply('')} className="float-right text-slate-600 hover:text-white">✕</button>}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(msg) }} className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cyan/15 text-[11px] font-bold text-cyan">AI</span>
          <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Tanyakan pasar atau minta analisis tesis…" className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500" />
          <button className="rounded-full bg-bull px-4 py-1.5 text-xs font-semibold text-ink hover:brightness-110">Kirim</button>
        </form>
        <div className="mt-2 flex flex-wrap gap-1.5 pl-10">
          {TAGS.map((t) => <button key={t} onClick={() => send(t)} className="rounded-full border border-edge px-2.5 py-0.5 text-[10px] text-slate-400 hover:border-cyan hover:text-cyan">{t}</button>)}
        </div>
      </div>
    </div>
  )
}

function Shell() {
  const { route } = useStore()
  const Page = { '': Landing, command: Command, saham: Saham, berita: Berita, aliran: Aliran, risiko: Risiko }[route as 'saham'] ?? Landing
  return (
    <div className="relative min-h-screen pb-44">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -left-40 -top-40 h-[600px] w-[600px] rounded-full bg-cyan/20 blur-[140px]" />
        <div className="absolute -right-40 top-40 h-[500px] w-[500px] rounded-full bg-bull/10 blur-[140px]" />
        <div className="grid-bg absolute inset-0" />
      </div>
      <Header />
      <main className="relative z-10 mx-auto max-w-[1600px] space-y-4 px-4 pt-4"><Page /></main>
      <Copilot />
      <Reco />
    </div>
  )
}

export default function App() {
  return <Provider><Shell /></Provider>
}
