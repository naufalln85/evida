import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { NEWS, STOCKS, type Bias, type News } from './data'

export interface Rule { id: number; text: string; ticker: string; value: number }
export const ROUTES = [
  ['', 'Beranda'], ['command', 'Command Center'], ['saham', 'Pilihan Saham'], ['berita', 'Berita & Isu'], ['aliran', 'Aliran Dana'], ['risiko', 'Risiko & Tesis'],
] as const

interface Ctx {
  route: string; go: (r: string) => void
  ticker: string; select: (c: string, goHome?: boolean) => void
  live: Record<string, number>
  watch: string[]; toggleWatch: (c: string) => void
  rules: Rule[]; addRule: (t: string, ticker: string) => void; removeRule: (id: number) => void
  theme: 'dark' | 'light'; toggleTheme: () => void
  ihsg: number; latency: number
  reco: boolean; setReco: (v: boolean) => void
}
const C = createContext<Ctx>(null!)
export const useStore = () => useContext(C)

const parse = () => location.hash.replace(/^#\/?/, '')

export function Provider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState(parse())
  const [ticker, setTicker] = useState('BBRI')
  const [live, setLive] = useState<Record<string, number>>(() => Object.fromEntries(STOCKS.map((s) => [s.code, s.price])))
  const [watch, setWatch] = useState<string[]>(['BBRI', 'AMMN'])
  const [reco, setReco] = useState(() => !sessionStorage.getItem('reco-seen') && parse() !== '')
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('theme') as 'light') || 'dark')
  useEffect(() => { document.documentElement.classList.toggle('light', theme === 'light'); localStorage.setItem('theme', theme) }, [theme])
  const [ihsg, setIhsg] = useState(0)
  const [latency, setLatency] = useState(0)
  const [syncTick, setSyncTick] = useState(0)
  const [rules, setRules] = useState<Rule[]>([
    { id: 1, text: 'Close di bawah VWAP 20 sesi', ticker: 'BBRI', value: 35 },
    { id: 2, text: 'RSI(14) turun di bawah 35', ticker: 'BBRI', value: 45 },
    { id: 3, text: 'Tembus support 20 hari', ticker: 'BBRI', value: 50 },
    { id: 4, text: 'Close di bawah MA20', ticker: 'BMRI', value: 40 },
    { id: 5, text: 'Tembus support 20 hari', ticker: 'AMMN', value: 30 },
  ])

  useEffect(() => {
    const h = () => setRoute(parse())
    addEventListener('hashchange', h)

    let active = true
    const syncLiveMarket = async () => {
      try {
        const t0 = performance.now()
        const [pulseRes, newsRes] = await Promise.all([
          fetch('/api/market-pulse'),
          fetch('/api/news?limit=15'),
        ])
        const elapsed = Math.max(1, Math.round(performance.now() - t0))

        if (!active) return
        setLatency(elapsed)

        if (pulseRes.ok) {
          const pulse = await pulseRes.json()
          if (typeof pulse.change_pct === 'number') {
            setIhsg(pulse.change_pct)
          }
          if (Array.isArray(pulse.top_movers)) {
            const moverMap: Record<string, any> = {}
            setLive((prev) => {
              const next = { ...prev }
              for (const m of pulse.top_movers) {
                moverMap[m.ticker] = m
                if (typeof m.price === 'number' && m.price > 0) {
                  next[m.ticker] = m.price
                  const ref = STOCKS.find((s) => s.code === m.ticker)
                  if (ref) {
                    ref.price = m.price
                    if (typeof m.change_pct === 'number') ref.chg = m.change_pct
                    if (typeof m.pe === 'number') ref.pe = m.pe
                    if (typeof m.div === 'number') ref.div = m.div
                    if (typeof m.score === 'number') ref.score = m.score
                    if (m.bias === 'Positif' || m.bias === 'Netral' || m.bias === 'Negatif') {
                      ref.bias = m.bias as Bias
                    }
                    if (typeof m.conf === 'number') ref.conf = m.conf
                    if (Array.isArray(m.support) && m.support.length > 0) {
                      ref.support = m.support
                    }
                    if (Array.isArray(m.counter) && m.counter.length > 0) {
                      ref.counter = m.counter as [string, 'amber' | 'bear'][]
                    }
                    if (m.scen?.bull && m.scen?.base && m.scen?.bear) {
                      ref.scen = m.scen
                    }
                  }
                }
              }
              return next
            })

            // Sinkronkan persentase kedekatan batas gugur (falsification) dengan data teknikal riil
            setRules((prevRules) =>
              prevRules.map((r) => {
                const m = moverMap[r.ticker]
                if (!m) return r
                if (r.id === 1 && m.vwap20) {
                  const pct = m.price < m.vwap20 ? 85 : Math.max(15, Math.min(75, Math.round(50 - ((m.price - m.vwap20) / m.vwap20) * 500)))
                  return { ...r, text: `Close di bawah VWAP 20 sesi (Rp ${m.vwap20.toLocaleString('id-ID')})`, value: pct }
                }
                if (r.id === 2 && typeof m.rsi14 === 'number') {
                  const pct = Math.max(10, Math.min(95, Math.round(((70 - m.rsi14) / 40) * 100)))
                  return { ...r, text: `RSI(14) saat ini ${m.rsi14} (batas bawah 35)`, value: pct }
                }
                if ((r.id === 3 || r.id === 5) && m.support_20d) {
                  const dist = ((m.price - m.support_20d) / m.price) * 100
                  const pct = Math.max(12, Math.min(96, Math.round(100 - dist * 8)))
                  return { ...r, text: `Tembus support 20 hari Rp ${m.support_20d.toLocaleString('id-ID')}`, value: pct }
                }
                if (r.id === 4 && m.ma20) {
                  const pct = m.price < m.ma20 ? 88 : Math.max(15, Math.min(75, Math.round(50 - ((m.price - m.ma20) / m.ma20) * 500)))
                  return { ...r, text: `Close di bawah MA20 (Rp ${m.ma20.toLocaleString('id-ID')})`, value: pct }
                }
                return r
              })
            )
          }
        }

        if (newsRes.ok) {
          const newsData = await newsRes.json()
          if (Array.isArray(newsData.articles) && newsData.articles.length > 0) {
            const liveNews: News[] = newsData.articles.map((a: any, i: number) => ({
              id: a.id ?? i + 1,
              title: a.title || '',
              source: a.source || 'CNBC Indonesia',
              mins: typeof a.mins === 'number' ? a.mins : (i + 1) * 5,
              tickers: Array.isArray(a.tickers) ? a.tickers : ['BBRI'],
              sector: a.sector || 'Perbankan',
              sent: (a.sent === 1 || a.sent === -1 ? a.sent : 0) as 1 | 0 | -1,
              impact: typeof a.impact === 'number' ? a.impact : 3,
              issue: a.issue || 'Regulasi',
              summary: a.summary || '',
            }))
            NEWS.splice(0, NEWS.length, ...liveNews)
          }
        }

        setSyncTick((n) => n + 1)
      } catch (err) {
        console.error('Gagal sinkronisasi data pasar:', err)
      }
    }

    syncLiveMarket()
    const timer = setInterval(syncLiveMarket, 60000)

    return () => {
      active = false
      removeEventListener('hashchange', h)
      clearInterval(timer)
    }
  }, [])

  const v = useMemo<Ctx>(() => ({
    route, go: (r) => { location.hash = '/' + r; scrollTo({ top: 0 }) },
    ticker, select: (c, goHome) => { setTicker(c); setReco(false); if (goHome) { location.hash = '/command'; scrollTo({ top: 0 }) } },
    live, watch, toggleWatch: (c) => setWatch((w) => (w.includes(c) ? w.filter((x) => x !== c) : [...w, c])),
    rules, addRule: (text, t) => setRules((r) => [...r, { id: Date.now(), text, ticker: t, value: 25 }]),
    removeRule: (id) => setRules((r) => r.filter((x) => x.id !== id)),
    theme, toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    ihsg, latency, reco, setReco: (x) => { if (!x) sessionStorage.setItem('reco-seen', '1'); setReco(x) },
  }), [route, ticker, live, watch, rules, ihsg, latency, reco, theme, syncTick])

  return <C.Provider value={v}>{children}</C.Provider>
}
