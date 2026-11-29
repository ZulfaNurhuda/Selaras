<div align="center">

<img src="app/assets/icon.png" alt="Logo Selaras" width="120">

# Selaras

*Pelan-pelan, kenali dirimu.* Pendamping wellbeing harian yang tersambung ke dunia wisata dan kuis.

Tugas Besar II3160 Teknologi Sistem Terintegrasi × II3140 Pengembangan Web dan Aplikasi Mobile, konteks **Health & Wellbeing**

[![app](https://github.com/ZulfaNurhuda/Selaras/actions/workflows/app.yml/badge.svg)](https://github.com/ZulfaNurhuda/Selaras/actions/workflows/app.yml)
[![iacl](https://github.com/ZulfaNurhuda/Selaras/actions/workflows/iacl.yml/badge.svg)](https://github.com/ZulfaNurhuda/Selaras/actions/workflows/iacl.yml)
![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?style=flat-square&logo=expo&logoColor=white)
![React_Native](https://img.shields.io/badge/React_Native-0.88-20232A?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Go](https://img.shields.io/badge/Go-1.27-00ADD8?style=flat-square&logo=go&logoColor=white)
[![Conventional Commits](https://img.shields.io/badge/Conventional_Commits-1.0.0-FE5196?style=flat-square&logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/en/v1.0.0/)

[Tentang](#tentang) · [Arsitektur](#arsitektur) · [Memulai](#memulai) · [Konfigurasi](#konfigurasi) · [Pengujian](#pengujian) · [Rilis dan Deploy](#rilis-dan-deploy)

</div>

---

## Tentang

Selaras membantu pengguna mencatat harinya, membaca literasi kesehatan sesuai tren, mengerjakan kuis ringan, dan menemukan tempat liburan terdekat beserta panduan kunjungan sehatnya.

| Bagian | Fitur |
|---|---|
| Beranda | check-in mood, energi, tidur, stres, dan tren |
| Belajar | topik kesehatan, rekomendasi, progres, dan kuis (dari Kriwils) |
| Jelajah | destinasi terdekat (dari ExploreYuk), bintang, dan panduan kunjungan |
| Profil | akun, riwayat kuis, keluar, dan hapus akun |

## Arsitektur

```mermaid
flowchart LR
    subgraph Health
        A1[Selaras<br/>app] --> I1[Selaras<br/>IL] --> C1[(selaREST)]
    end
    subgraph Tourism
        A2[ExploreYuk<br/>app] --> I2[ExploreYuk<br/>IL] --> C2[(exPORTyaks)]
    end
    subgraph Education
        A3[Kriwils<br/>app] --> I3[Kriwils<br/>IL] --> C3[(kriWHEELS)]
    end
    I1 -.-> C2 & C3
    I2 -.-> C1 & C3
    I3 -.-> C1 & C2
    classDef here stroke-width:4px
    class A1,I1 here
```

Garis penuh adalah jalur milik konteks sendiri, garis putus-putus adalah integrasi lintas konteks. Aplikasi hanya memanggil *integration layer* (IL) miliknya, dan tiap layanan inti memiliki datanya sendiri.

IL repositori ini menangani orkestrasi destinasi terdekat, penanda, panduan kunjungan, dan kuis, dengan *cache* dan *circuit breaker*.

### Struktur Repositori

```
.
app/      aplikasi Expo (React Native, TypeScript, Expo Router)
iacl/     integration layer (Go)
```

## Memulai

Prasyarat: [Node.js](https://nodejs.org/) 22, [Go](https://go.dev/dl/) 1.27, dan Expo Go atau *browser*.

```powershell
git clone https://github.com/ZulfaNurhuda/Selaras.git
```

```powershell
cd Selaras
```

Integration layer (dari folder `iacl/`):

```powershell
$env:CORE_BASE_URL = "<url>"
$env:UPSTREAM_TOURISM_BASE_URL = "<url>"
$env:UPSTREAM_EDUCATION_BASE_URL = "<url>"
$env:HTTP_ADDR = ":8090"
go run ./cmd/il serve
```

Aplikasi (dari folder `app/`):

```powershell
npm ci
npx expo start
```

## Konfigurasi

| Variabel | Keterangan |
|---|---|
| `EXPO_PUBLIC_API_URL` | app: alamat IL, bawaan `http://localhost:8090` |
| `CORE_BASE_URL` | IL: alamat selaREST, termasuk `/api/v1` |
| `UPSTREAM_TOURISM_BASE_URL` | IL: alamat exPORTyaks |
| `UPSTREAM_EDUCATION_BASE_URL` | IL: alamat kriWHEELS |
| `UPSTREAM_TOURISM_API_KEY`, `UPSTREAM_EDUCATION_API_KEY` | IL: API key layanan tetangga (opsional) |

Daftar lengkap variabel IL ada di [`iacl/deploy/vps/.env.example`](iacl/deploy/vps/.env.example). Kontrak API IL ada di [`iacl/api/openapi/il.yaml`](iacl/api/openapi/il.yaml). Setelah kontrak berubah, tipe klien dapat dibuat ulang dengan `npm run gen:api`.

## Pengujian

Aplikasi (dari `app/`):

```powershell
npm test
```

```powershell
npm run typecheck
```

IL (dari `iacl/`):

```powershell
go test ./...
```

## Rilis dan Deploy

Build rilis Android memakai profil di [`app/eas.json`](app/eas.json):

```powershell
npx eas-cli@latest build -p android --profile release
```

IL di-deploy ke VPS (`linux/amd64`). Salin `iacl/deploy/vps/.env.example` menjadi `.env` di folder yang sama, isi nilainya, lalu jalankan dari *root* repositori:

```powershell
docker compose -f iacl/deploy/vps/compose.yaml up -d --build
```

## Repositori Terkait

| Konteks | Aplikasi + IL | Layanan inti |
|---|---|---|
| Health & Wellbeing | **Selaras** (repo ini) | [selaREST](https://github.com/ZulfaNurhuda/selaREST) |
| Education | [Kriwils](https://github.com/ZulfaNurhuda/Kriwils) | [kriWHEELS](https://github.com/ZulfaNurhuda/kriWHEELS) |
| Tourism | [ExploreYuk](https://github.com/ZulfaNurhuda/ExploreYuk) | [exPORTyaks](https://github.com/ZulfaNurhuda/exPORTyaks) |
