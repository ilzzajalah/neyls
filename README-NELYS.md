# Nelys Downloader Universal
Dev by ilzz

## Upload ke Vercel (cara tercepat)
1. Buat repo baru di GitHub, lalu unggah SEMUA isi folder ini (bukan folder induknya).
2. Buka vercel.com, pilih Add New > Project, lalu Import repo tadi.
3. Framework Preset: Other. Biarkan Build Command dan Output Directory kosong
   (vercel.json sudah mengatur). Tekan Deploy.
4. Selesai. Buka alamat .vercel.app yang diberikan, tempel tautan, tekan Ambil media.

Lewat Vercel CLI: `npm i -g vercel` lalu `vercel --prod` di folder ini.

## Jalankan lokal
    npm install
    npm start
Buka http://localhost:3000

## Struktur
- public/index.html : situs (disajikan statis oleh Vercel)
- api/dl.js         : satu-satunya endpoint publik (/api/dl)
- app.js            : aplikasi Express, memuat semua layanan
- secure.js         : pengaman (batas permintaan, cek asal, samarkan error)
- index.js          : server lokal

## Catatan
- Batas permintaan disimpan di memori per instans, jadi di Vercel sifatnya pembatas ringan.
- Fungsi Vercel Hobby punya batas waktu. Tautan yang lambat diproses bisa gagal; coba lagi.
- Domain sendiri di host lain? Isi env ALLOWED_ORIGINS dan API_BASE di public/index.html.

Mesin pengunduh: universalDownloader oleh Milan Bhandari (routes/, controllers/, services/).
