# EVIDA — Evidence-Driven Market Intelligence Platform

> **See the Market. Test the Thesis.**  
> Platform intelijen pasar saham Indonesia (IDX / IHSG) berbasis bukti yang menggabungkan data pasar *real-time*, berita finansial, indikator teknikal, skenario valuasi, dan aturan falsifikasi tesis dalam satu *command center*.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://evida-omega.vercel.app)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-Build-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.11-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)

🌐 **Live Demo:** [https://evida-omega.vercel.app](https://evida-omega.vercel.app)

---

## Fitur Utama

- **Beranda Interaktif (`Landing`):** Visualisasi globe 3D, ringkasan sinyal pasar, dan pratinjau emiten pilihan dengan target harga dinamis.
- **Command Center:** Grafik historis saham IDX lintas rentang waktu (`5D`–`1Y`), rasio fundamental (`PER`, `PBV`, `ROE`, `Dividend Yield`), serta evaluasi skenario **Bull / Base / Bear**.
- **Rekomendasi Hari Ini:** Modal pemeringkatan otomatis 3 saham teratas secara *live* lengkap dengan Zona Beli, Target 1 & 2, Stop Loss, rasio Risk/Reward, serta berita terbaru terkait emiten/sektor.
- **Pilihan Saham:** Daftar saham IDX dengan skor multi-faktor, filter sektor dan bias (`Positif`, `Netral`, `Negatif`), serta fitur *Watchlist*.
- **Berita & Isu:** Umpan berita pasar terbaru secara *real-time* dari RSS **CNBC Indonesia** lengkap dengan klasifikasi sentimen dan pemetaan dampak ke emiten.
- **Aliran Dana:** Visualisasi aliran dana dan ringkasan akumulasi/distribusi broker per sektor.
- **Risiko & Tesis (Falsification Rules):** Pemantauan kedekatan harga terhadap batas gugur tesis menggunakan indikator teknikal aktual (`VWAP 20 sesi`, `RSI(14)`, `MA20`, dan `Support 20 hari`), ditambah kemampuan menambah aturan kustom.
- **Sinkronisasi Otomatis & Tema:** Pembaruan data pasar otomatis setiap 60 detik dengan indikator latensi API serta dukungan mode **Dark / Light**.

---

## Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS |
| **Backend** | Python 3.11, FastAPI, Uvicorn |
| **Sumber Data** | `yfinance` (harga saham IDX, IHSG, historis & fundamental), `feedparser` (RSS CNBC Indonesia) |
| **Deployment** | Vercel Monorepo (Vite Static Frontend + Python Serverless Function) & Docker-ready |

---

## Struktur Direktori

```text
evida/
├── api/
│   └── index.py              # Entry point Python Serverless Function untuk Vercel
├── backend/
│   ├── main.py               # Aplikasi utama FastAPI & logika pemrosesan data pasar
│   ├── requirements.txt      # Dependensi Python backend
│   └── Dockerfile            # Konfigurasi container backend
├── frontend/
│   ├── public/               # Aset statis & favicon
│   ├── src/
│   │   ├── components/       # Globe, Terminal, FlowTorus, NewsFlow, Reco, Logo
│   │   ├── pages/            # Landing.tsx & Pages.tsx (modul utama)
│   │   ├── api.ts            # Klien pemanggilan API backend
│   │   ├── data.ts           # Skema tipe & data dasar saham/berita
│   │   ├── store.tsx         # State global & sinkronisasi live tiap 60 detik
│   │   └── App.tsx           # Layout utama & routing
│   ├── package.json
│   ├── vite.config.ts
│   ├── Dockerfile
│   └── nginx.conf
├── requirements.txt          # Dependensi root untuk runtime Python Vercel
└── vercel.json               # Konfigurasi build frontend & rewrite route /api/*
```

---

## Endpoint API

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Mengecek status kesehatan layanan API backend. |
| `GET` | `/api/market-pulse` | Mengambil data IHSG, harga terkini saham IDX, perubahan harian, skor, skenario, serta indikator teknikal (`VWAP`, `RSI14`, `MA20`, `Support 20D`). |
| `GET` | `/api/stock/{ticker}?period=3mo` | Mengambil data historis harga dan metrik fundamental untuk emiten tertentu (contoh: `BBRI`, `BMRI`, `AMMN`). |
| `GET` | `/api/news?limit=15` | Mengambil feed berita pasar terbaru dari CNBC Indonesia beserta analisis sentimen dan pemetaan sektor/emiten. |

---

## Menjalankan Secara Lokal

### Prasyarat
- **Node.js** v18+ & **npm** (atau **pnpm**)
- **Python** 3.11+

### 1. Clone Repositori
```bash
git clone [https://github.com/naufalln85/evida.git](https://github.com/naufalln85/evida.git)
cd evida
```

### 2. Jalankan Backend (FastAPI)
```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
API backend dapat diakses melalui `http://localhost:8000/api/health`.

### 3. Jalankan Frontend (React + Vite)
Buka terminal baru dari root repositori:
```bash
cd frontend
npm install
npm run dev
```
Aplikasi frontend dapat diakses di alamat lokal yang ditampilkan Vite (umumnya `http://localhost:5173`).

---

## Deployment (Vercel)

Repositori ini dikonfigurasi untuk deployment *fullstack* terpadu di **Vercel** melalui `vercel.json` di root:
- **Frontend:** Menjalankan `cd frontend && npm install` dan `cd frontend && npm run build` dengan direktori keluaran `frontend/dist`.
- **Backend:** Permintaan ke `/api/*` otomatis diarahkan ke Python Serverless Function pada `api/index.py` dengan dependensi dari `requirements.txt` di root.

---

## Catatan Data & Disclaimer

- Harga saham IDX, pergerakan IHSG, data historis, rasio fundamental, indikator teknikal, dan berita CNBC Indonesia diambil secara *live* melalui backend API.
- Data **Net Asing** dan **Broker Summary** bersifat estimasi/simulasi untuk keperluan demonstrasi karena tidak tersedia melalui API Yahoo Finance publik.
- Seluruh informasi, skor, dan skenario pada EVIDA ditujukan semata-mata untuk **edukasi dan demonstrasi proyek**, **bukan merupakan nasihat atau rekomendasi investasi**.

---

## Tim Pengembang

- **Muhammad Fakhri Rizal Ramdhani**
- **Naufal Maulana Hasan**
- **Wikky Fawwaz Al Maki**
