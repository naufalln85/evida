export type Bias = 'Positif' | 'Netral' | 'Negatif'
export interface Stock {
  code: string; name: string; sector: string; price: number; chg: number
  score: number; bias: Bias; conf: number; pe: number; div: number; foreign: number
  support: string[]; counter: [string, 'amber' | 'bear'][]
  scen: { bull: [number, number]; base: [number, number]; bear: [number, number] }
  brokers: [string, number][]; horizon: string
}

export const SECTORS = ['Perbankan', 'Energi', 'Telekomunikasi', 'Teknologi', 'Tambang', 'Konsumer', 'Otomotif']

export const STOCKS: Stock[] = [
  { code: 'BBRI', name: 'Bank Rakyat Indonesia', sector: 'Perbankan', price: 4720, chg: 1.8, score: 82, bias: 'Positif', conf: 74, pe: 11.2, div: 6.1, foreign: 640,
    support: ['Net foreign beli 5 sesi beruntun (+Rp 640M)', 'Broker YP akumulasi 38% volume', 'Harga bertahan di atas VWAP dengan volume naik', 'Panduan NIM dinaikkan 3 dari 5 analis'],
    counter: [['Yield obligasi naik 8bps, menekan valuasi', 'amber'], ['RSI 71, jenuh beli jangka pendek', 'amber'], ['Ritel distribusi saat harga naik', 'bear'], ['Rupiah melemah terhadap USD', 'bear']],
    scen: { bull: [32, 5100], base: [46, 4880], bear: [22, 4450] }, brokers: [['YP', 38], ['CC', 21], ['KZ', -12]], horizon: '10 hari' },
  { code: 'BMRI', name: 'Bank Mandiri', sector: 'Perbankan', price: 6125, chg: 1.2, score: 78, bias: 'Positif', conf: 69, pe: 9.8, div: 6.8, foreign: 510,
    support: ['Kredit korporasi tumbuh 12% YoY', 'Foreign inflow konsisten 4 sesi', 'NPL turun ke level terendah 3 tahun'],
    counter: [['Biaya dana (CoF) masih tinggi', 'amber'], ['Valuasi mendekati rata-rata 5 tahun', 'amber'], ['Risiko pelemahan rupiah', 'bear']],
    scen: { bull: [30, 6600], base: [48, 6300], bear: [22, 5750] }, brokers: [['CC', 29], ['YP', 17], ['AK', -8]], horizon: '10 hari' },
  { code: 'BBCA', name: 'Bank Central Asia', sector: 'Perbankan', price: 9850, chg: 0.4, score: 71, bias: 'Positif', conf: 63, pe: 22.4, div: 2.9, foreign: 120,
    support: ['Kualitas aset terbaik di sektor', 'CASA ratio di atas 80%'],
    counter: [['Valuasi premium PER 22x', 'amber'], ['Pertumbuhan laba melambat', 'amber'], ['Foreign mulai ambil untung', 'bear']],
    scen: { bull: [26, 10500], base: [52, 10000], bear: [22, 9300] }, brokers: [['BK', 14], ['KZ', 9], ['YP', -11]], horizon: '15 hari' },
  { code: 'TLKM', name: 'Telkom Indonesia', sector: 'Telekomunikasi', price: 3210, chg: -0.6, score: 52, bias: 'Netral', conf: 51, pe: 12.5, div: 5.9, foreign: -85,
    support: ['Dividen yield menarik 5,9%', 'Rencana spin-off menara (unlocking value)'],
    counter: [['Pendapatan seluler stagnan', 'amber'], ['Beban depresiasi naik', 'amber'], ['Foreign net jual 3 sesi', 'bear']],
    scen: { bull: [24, 3600], base: [50, 3250], bear: [26, 2950] }, brokers: [['AK', 15], ['CC', -9], ['YP', -14]], horizon: '15 hari' },
  { code: 'ASII', name: 'Astra International', sector: 'Otomotif', price: 5075, chg: 0.9, score: 58, bias: 'Netral', conf: 55, pe: 7.9, div: 7.4, foreign: 40,
    support: ['Valuasi murah PER 7,9x', 'Dividen yield tinggi 7,4%'],
    counter: [['Penjualan mobil turun 6% YoY', 'bear'], ['Persaingan mobil listrik China', 'amber']],
    scen: { bull: [25, 5600], base: [48, 5150], bear: [27, 4700] }, brokers: [['KZ', 18], ['BK', 7], ['YP', -6]], horizon: '15 hari' },
  { code: 'ADRO', name: 'Adaro Energy', sector: 'Energi', price: 2540, chg: -1.4, score: 38, bias: 'Negatif', conf: 66, pe: 4.1, div: 9.2, foreign: -310,
    support: ['Valuasi sangat murah PER 4x', 'Diversifikasi ke batu bara metalurgi'],
    counter: [['Harga batu bara turun 3 minggu berturut', 'bear'], ['Foreign jual Rp 310M', 'bear'], ['Kebijakan DMO makin ketat', 'amber']],
    scen: { bull: [18, 2900], base: [42, 2500], bear: [40, 2200] }, brokers: [['CC', -22], ['YP', -17], ['AK', 6]], horizon: '10 hari' },
  { code: 'GOTO', name: 'GoTo Gojek Tokopedia', sector: 'Teknologi', price: 68, chg: 3.0, score: 47, bias: 'Netral', conf: 48, pe: 0, div: 0, foreign: 25,
    support: ['EBITDA positif kuartal ini', 'Efisiensi biaya berjalan'],
    counter: [['Belum mencetak laba bersih', 'bear'], ['Volatilitas ekstrem', 'amber'], ['Isu lock-up pemegang saham', 'amber']],
    scen: { bull: [28, 85], base: [40, 70], bear: [32, 55] }, brokers: [['XL', 24], ['PD', 12], ['YP', -10]], horizon: '5 hari' },
  { code: 'AMMN', name: 'Amman Mineral', sector: 'Tambang', price: 8950, chg: 2.6, score: 76, bias: 'Positif', conf: 68, pe: 31, div: 0.4, foreign: 420,
    support: ['Harga tembaga menguat, tertinggi 6 bulan', 'Smelter mulai beroperasi', 'Foreign inflow Rp 420M'],
    counter: [['Valuasi tinggi PER 31x', 'amber'], ['Risiko penundaan ekspansi', 'amber'], ['Volatilitas harga komoditas', 'bear']],
    scen: { bull: [34, 10200], base: [42, 9300], bear: [24, 8000] }, brokers: [['YP', 27], ['BK', 16], ['CC', -9]], horizon: '10 hari' },
  { code: 'ANTM', name: 'Aneka Tambang', sector: 'Tambang', price: 1650, chg: 1.5, score: 64, bias: 'Positif', conf: 57, pe: 13.7, div: 3.2, foreign: 95,
    support: ['Harga emas rekor baru', 'Hilirisasi nikel jalan terus'],
    counter: [['Harga nikel masih tertekan', 'amber'], ['Kenaikan biaya produksi', 'amber']],
    scen: { bull: [29, 1850], base: [47, 1680], bear: [24, 1500] }, brokers: [['AK', 20], ['YP', 10], ['KZ', -7]], horizon: '10 hari' },
  { code: 'UNVR', name: 'Unilever Indonesia', sector: 'Konsumer', price: 2380, chg: -0.2, score: 41, bias: 'Negatif', conf: 59, pe: 18, div: 4.5, foreign: -140,
    support: ['Merek kuat dan arus kas stabil'],
    counter: [['Daya beli melemah, volume turun', 'bear'], ['Boikot produk berdampak penjualan', 'bear'], ['Tekanan margin dari bahan baku', 'amber']],
    scen: { bull: [20, 2700], base: [44, 2380], bear: [36, 2100] }, brokers: [['CC', -15], ['AK', -8], ['KZ', 5]], horizon: '15 hari' },
]
export const stockOf = (c: string) => STOCKS.find((s) => s.code === c)!

export interface News {
  id: number; title: string; source: string; mins: number; tickers: string[]; sector: string
  sent: 1 | 0 | -1; impact: number; issue: string; summary: string
}
export const SOURCES = ['Bloomberg', 'CNBC Indonesia', 'Kontan', 'Bisnis.com', 'IDX Channel', 'Reuters']
export const ISSUES = ['Suku Bunga BI', 'Nilai Tukar Rupiah', 'Harga Komoditas', 'Hilirisasi', 'Dividen', 'Regulasi', 'Aksi Korporasi']

export const NEWS: News[] = [
  { id: 1, title: 'Bank Indonesia tahan suku bunga di 6,00%, sinyal pemangkasan semester II', source: 'Bloomberg', mins: 3, tickers: ['BBRI', 'BMRI', 'BBCA'], sector: 'Perbankan', sent: 1, impact: 5, issue: 'Suku Bunga BI', summary: 'Gubernur BI menyatakan ruang pelonggaran terbuka jika inflasi terjaga. Bank dengan porsi kredit mikro paling diuntungkan.' },
  { id: 2, title: 'Harga tembaga tembus level tertinggi 6 bulan di tengah pasokan ketat', source: 'Reuters', mins: 11, tickers: ['AMMN', 'ANTM'], sector: 'Tambang', sent: 1, impact: 4, issue: 'Harga Komoditas', summary: 'Gangguan pasokan di Chile dan Peru mendorong harga tembaga naik 4% dalam sepekan.' },
  { id: 3, title: 'Harga batu bara Newcastle turun tiga pekan beruntun, permintaan China lemah', source: 'CNBC Indonesia', mins: 18, tickers: ['ADRO'], sector: 'Energi', sent: -1, impact: 4, issue: 'Harga Komoditas', summary: 'Stok di pelabuhan China menumpuk dan impor melambat, menekan emiten batu bara.' },
  { id: 4, title: 'Rupiah melemah ke 16.340 per USD, asing catat net sell di SBN', source: 'Kontan', mins: 26, tickers: ['BBRI', 'BMRI', 'TLKM'], sector: 'Perbankan', sent: -1, impact: 3, issue: 'Nilai Tukar Rupiah', summary: 'Penguatan dolar AS membuat rupiah tertekan; emiten dengan utang valas rentan.' },
  { id: 5, title: 'Telkom kaji spin-off menara, nilai potensi Rp 45 triliun', source: 'Bisnis.com', mins: 34, tickers: ['TLKM'], sector: 'Telekomunikasi', sent: 1, impact: 3, issue: 'Aksi Korporasi', summary: 'Manajemen menyebut aksi korporasi masih tahap kajian, namun pasar merespons positif.' },
  { id: 6, title: 'Smelter Amman Mineral mulai produksi komersial, kapasitas naik bertahap', source: 'IDX Channel', mins: 47, tickers: ['AMMN'], sector: 'Tambang', sent: 1, impact: 4, issue: 'Hilirisasi', summary: 'Produksi katoda tembaga diharapkan menambah margin mulai kuartal depan.' },
  { id: 7, title: 'Penjualan mobil nasional turun 6% YoY, segmen LCGC paling tertekan', source: 'CNBC Indonesia', mins: 62, tickers: ['ASII'], sector: 'Otomotif', sent: -1, impact: 3, issue: 'Regulasi', summary: 'Gaikindo mencatat penurunan akibat daya beli dan suku bunga pembiayaan yang tinggi.' },
  { id: 8, title: 'BBRI umumkan dividen interim Rp 120 per saham, cum date pekan depan', source: 'Kontan', mins: 78, tickers: ['BBRI'], sector: 'Perbankan', sent: 1, impact: 3, issue: 'Dividen', summary: 'Dividen interim memberi katalis jangka pendek menjelang cum date.' },
  { id: 9, title: 'Harga emas catat rekor, ANTM diuntungkan penjualan logam mulia', source: 'Bloomberg', mins: 95, tickers: ['ANTM'], sector: 'Tambang', sent: 1, impact: 3, issue: 'Harga Komoditas', summary: 'Permintaan safe haven mendorong emas ke rekor tertinggi sepanjang masa.' },
  { id: 10, title: 'Seruan boikot produk konsumer global berdampak pada volume penjualan UNVR', source: 'Bisnis.com', mins: 118, tickers: ['UNVR'], sector: 'Konsumer', sent: -1, impact: 3, issue: 'Regulasi', summary: 'Analis memangkas proyeksi volume penjualan 2 persen untuk tahun berjalan.' },
  { id: 11, title: 'OJK siapkan aturan baru rasio pencadangan kredit bank umum', source: 'IDX Channel', mins: 140, tickers: ['BBCA', 'BMRI', 'BBRI'], sector: 'Perbankan', sent: 0, impact: 2, issue: 'Regulasi', summary: 'Aturan masih konsultasi publik; dampak ke laba diperkirakan terbatas.' },
  { id: 12, title: 'GoTo catat EBITDA positif, tetapi ada isu lock-up saham pemegang awal', source: 'Reuters', mins: 165, tickers: ['GOTO'], sector: 'Teknologi', sent: 0, impact: 3, issue: 'Aksi Korporasi', summary: 'Kinerja membaik, namun potensi tekanan jual saat lock-up berakhir.' },
  { id: 13, title: 'Pemerintah perketat kebijakan DMO batu bara, kuota ekspor dikurangi', source: 'Kontan', mins: 190, tickers: ['ADRO'], sector: 'Energi', sent: -1, impact: 4, issue: 'Regulasi', summary: 'Kenaikan kewajiban pasok domestik berpotensi memangkas pendapatan ekspor.' },
  { id: 14, title: 'Hilirisasi nikel: pemerintah tambah insentif pajak smelter baru', source: 'Bisnis.com', mins: 210, tickers: ['ANTM'], sector: 'Tambang', sent: 1, impact: 2, issue: 'Hilirisasi', summary: 'Insentif tax holiday diperpanjang bagi proyek pengolahan nikel terintegrasi.' },
]
