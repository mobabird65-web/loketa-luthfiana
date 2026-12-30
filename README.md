# Loketa

Aplikasi pendaftaran dan antrean pasien klinik, dibuat dengan HTML, CSS, dan JavaScript tanpa framework.

**Demo:** https://Luthfiana.github.io/loketa/

## Pemenuhan ketentuan tugas

| Ketentuan | Penerapan |
|---|---|
| Halaman utama atau dashboard | Tiket antrean, daftar tunggu, ringkasan, dan rekap per poli |
| Formulir input data pasien, elemen dibuat | Semua kolom dibuat `buatKolom()` dengan `document.createElement` |
| Manipulasi DOM | Tabel, tiket, pesan galat, daftar alergi, dan pratinjau berubah tanpa memuat ulang halaman |
| Tampilan responsif | Tabel menjadi kartu di layar kecil, menu pindah ke bawah di ponsel |

## Fitur

- Mendaftarkan, mengedit, dan menghapus data pasien
- Nomor antrean otomatis per poli dan tanggal
- Memanggil pasien berikutnya
- Pencarian serta saringan poli, status, dan tanggal
- Validasi formulir dan perhitungan usia otomatis
- Unduh data sebagai CSV

## Struktur

```
index.html   struktur halaman
style.css    tampilan dan aturan responsif
script.js    data, manipulasi DOM, dan interaksi
```

## Menjalankan

Buka `index.html` di browser. Tidak perlu instalasi.

Data disimpan di `localStorage` browser. Aplikasi ini untuk pembelajaran, jangan dipakai menyimpan data pasien sungguhan.
