"use strict";

/* =====================================================
   Loketa: pendaftaran dan antrean pasien
   1. Data dan konfigurasi   4. Data pasien
   2. Fungsi bantu           5. Formulir
   3. Dashboard              6. Navigasi dan mulai
   ===================================================== */

/* ---------- 1. Data dan konfigurasi ---------- */
const KUNCI = "loketa.pasien";
const POLI = { "Poli Umum": "U", "Poli Gigi": "G", "Poli Anak": "A", "Poli KIA": "K" };
const STATUS = ["Menunggu", "Dilayani", "Selesai", "Batal"];

// Setiap objek di sini diubah menjadi elemen formulir oleh buatKolom()
const KOLOM = [
  { bagian: "Identitas pasien", isi: [
    { nama: "nama", label: "Nama lengkap", wajib: true, penuh: true, atribut: { maxlength: 80, autocomplete: "off" } },
    { nama: "lahir", label: "Tanggal lahir", tipe: "date", wajib: true, bantuan: "Usia dihitung otomatis." },
    { nama: "kelamin", label: "Jenis kelamin", tipe: "radio", wajib: true, pilihan: ["Perempuan", "Laki-laki"] },
    { nama: "telepon", label: "Nomor telepon (opsional)", tipe: "tel", atribut: { maxlength: 16, autocomplete: "off" } },
    { nama: "alamat", label: "Alamat (opsional)", atribut: { maxlength: 120, autocomplete: "off" } }
  ]},
  { bagian: "Kunjungan", isi: [
    { nama: "poli", label: "Poli tujuan", tipe: "select", wajib: true, pilihan: Object.keys(POLI) },
    { nama: "tanggal", label: "Tanggal kunjungan", tipe: "date", wajib: true },
    { nama: "bayar", label: "Pembayaran", tipe: "radio", wajib: true, penuh: true, pilihan: ["BPJS", "Umum", "Asuransi lain"] },
    { nama: "keluhan", label: "Keluhan", tipe: "textarea", wajib: true, penuh: true, atribut: { rows: 3, maxlength: 300 } }
  ]}
];

let pasien = muat();
let idEdit = null;      // id pasien yang sedang diedit
let alergi = [];        // daftar alergi pada formulir

/* ---------- 2. Fungsi bantu ---------- */
const $ = (id) => document.getElementById(id);

// Membuat elemen DOM. Teks masuk lewat textContent sehingga aman dari sisipan HTML.
function el(tag, atribut = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atribut)) {
    if (k === "teks") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, "");
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...anak);
  return e;
}

function isoTanggal(geser = 0) {
  const t = new Date();
  t.setDate(t.getDate() + geser);
  return [t.getFullYear(), String(t.getMonth() + 1).padStart(2, "0"), String(t.getDate()).padStart(2, "0")].join("-");
}

function tanggalIndo(iso) {
  if (!iso) return "";
  return new Date(iso + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function usia(lahir) {
  const l = new Date(lahir + "T00:00"), n = new Date();
  let bulan = (n.getFullYear() - l.getFullYear()) * 12 + n.getMonth() - l.getMonth();
  if (n.getDate() < l.getDate()) bulan--;
  return bulan < 24 ? `${Math.max(bulan, 0)} bulan` : `${Math.floor(bulan / 12)} tahun`;
}

function muat() {
  try {
    const data = JSON.parse(localStorage.getItem(KUNCI));
    if (Array.isArray(data)) return data;
  } catch { /* data rusak atau penyimpanan diblokir */ }
  return dataContoh();
}

function simpan() {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(pasien));
    return true;
  } catch {
    return false;
  }
}

function perbarui(teks) {
  const tersimpan = simpan();
  tampilkanSemua();
  if (!tersimpan) pesan("Browser menolak penyimpanan. Data akan hilang saat halaman ditutup.");
  else if (teks) pesan(teks);
}

let waktuPesan;
function pesan(teks) {
  $("pesan").textContent = teks;
  $("pesan").classList.add("tampil");
  clearTimeout(waktuPesan);
  waktuPesan = setTimeout(() => $("pesan").classList.remove("tampil"), 3500);
}

function konfirmasi(judul, teks, tombol, lanjut) {
  const d = $("dialog");
  $("dialogJudul").textContent = judul;
  $("dialogTeks").textContent = teks;
  $("dialogYa").textContent = tombol;
  d.returnValue = "";
  d.onclose = () => { if (d.returnValue === "ya") lanjut(); };
  d.showModal();
}

const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Nomor antrean: huruf poli + urutan pada tanggal itu, misalnya U-003
function nomorBerikut(poli, tanggal, daftar = pasien) {
  const urut = daftar.filter((p) => p.poli === poli && p.tanggal === tanggal).map((p) => Number(p.nomor.slice(2)));
  return `${POLI[poli]}-${String(Math.max(0, ...urut) + 1).padStart(3, "0")}`;
}

function dataContoh() {
  const baris = [
    ["Rahmawati Saleh", "1988-04-12", "Perempuan", "Poli Umum", 0, "Selesai", "Demam sejak dua hari yang lalu", "BPJS", []],
    ["Andi Firmansyah", "1995-09-30", "Laki-laki", "Poli Gigi", 0, "Dilayani", "Gigi geraham kanan bawah berlubang", "Umum", []],
    ["Nur Aisyah", "2021-02-17", "Perempuan", "Poli Anak", 0, "Menunggu", "Batuk pilek dan susah tidur", "BPJS", ["Telur"]],
    ["Budi Santoso", "1962-11-05", "Laki-laki", "Poli Umum", 0, "Menunggu", "Kontrol tekanan darah", "BPJS", ["Penisilin"]],
    ["Melati Kusuma", "1997-06-21", "Perempuan", "Poli KIA", 0, "Menunggu", "Pemeriksaan kehamilan rutin", "Asuransi lain", []],
    ["Yusuf Hidayat", "2001-01-08", "Laki-laki", "Poli Umum", 1, "Menunggu", "Nyeri lambung setelah makan", "Umum", []],
    ["Siti Khadijah", "1979-07-14", "Perempuan", "Poli Gigi", -1, "Selesai", "Pembersihan karang gigi", "Umum", []]
  ];
  const hasil = [];
  baris.forEach(([nama, lahir, kelamin, poli, geser, status, keluhan, bayar, alergi], i) => {
    const tanggal = isoTanggal(geser);
    hasil.push({ id: "contoh" + i, contoh: true, urut: i, nomor: nomorBerikut(poli, tanggal, hasil),
      nama, lahir, kelamin, poli, tanggal, status, keluhan, bayar, alergi, telepon: "", alamat: "" });
  });
  return hasil;
}

/* ---------- 3. Dashboard ---------- */
const hariIni = () => pasien.filter((p) => p.tanggal === isoTanggal()).sort((a, b) => a.urut - b.urut);

function tampilkanDashboard() {
  const data = hariIni();
  const hitung = (s, d = data) => d.filter((p) => p.status === s).length;
  const kini = data.find((p) => p.status === "Dilayani");
  const tunggu = data.filter((p) => p.status === "Menunggu");

  $("tiketLabel").textContent = kini ? "Sedang dilayani" : "Loket kosong";
  $("tiketNomor").textContent = kini ? kini.nomor : "0";
  $("tiketNama").textContent = kini ? kini.nama : tunggu.length ? "Siap memanggil pasien" : "Belum ada antrean";
  $("tiketPoli").textContent = kini ? kini.poli : "";
  $("tiketBerikut").textContent = tunggu.length ? `Berikutnya ${tunggu[0].nomor}, ${tunggu[0].nama}` : "Tidak ada pasien yang menunggu.";
  $("panggil").textContent = tunggu.length || !kini ? "Panggil berikutnya" : "Selesaikan";
  $("panggil").disabled = !tunggu.length && !kini;

  const baris = tunggu.slice(0, 5).map((p) => el("li", {},
    el("span", { class: "nomor", teks: p.nomor }),
    el("span", {}, p.nama, el("small", { teks: p.poli }))));
  if (tunggu.length > 5) baris.push(el("li", {}, "", el("a", { href: "#pasien", teks: `${tunggu.length - 5} pasien lagi` })));
  if (!tunggu.length) baris.push(el("p", { teks: "Pasien yang didaftarkan untuk hari ini akan muncul di sini." }));
  $("daftarTunggu").replaceChildren(...baris);

  const angka = [["pasien hari ini", data.length], ["menunggu", hitung("Menunggu")], ["selesai", hitung("Selesai")], ["total tercatat", pasien.length]];
  $("ringkasan").replaceChildren(...angka.map(([t, n]) => el("div", {}, el("dt", { teks: t }), el("dd", { teks: n }))));

  $("isiPoli").replaceChildren(...Object.keys(POLI).map((nama) => {
    const d = data.filter((p) => p.poli === nama);
    return el("tr", {}, el("td", { teks: nama }),
      ...["Menunggu", "Dilayani", "Selesai"].map((s) => el("td", { teks: hitung(s, d) })),
      el("td", { teks: d.length }));
  }));
}

function panggilBerikutnya() {
  const data = hariIni();
  const berikut = data.find((p) => p.status === "Menunggu");
  data.forEach((p) => { if (p.status === "Dilayani") p.status = "Selesai"; });
  if (berikut) berikut.status = "Dilayani";
  perbarui(berikut ? `Memanggil ${berikut.nomor}, ${berikut.nama}` : "Pelayanan selesai");
  $("tiket").classList.remove("baru");
  void $("tiket").offsetWidth; // memulai ulang animasi
  $("tiket").classList.add("baru");
}

/* ---------- 4. Data pasien ---------- */
function hasilSaring() {
  const kata = $("cari").value.trim().toLowerCase();
  const kini = isoTanggal(), waktu = $("saringWaktu").value;
  return pasien.filter((p) =>
    (!kata || [p.nama, p.nomor, p.keluhan].some((t) => t.toLowerCase().includes(kata))) &&
    (!$("saringPoli").value || p.poli === $("saringPoli").value) &&
    (!$("saringStatus").value || p.status === $("saringStatus").value) &&
    (!waktu || (waktu === "hari" ? p.tanggal === kini : waktu === "nanti" ? p.tanggal > kini : p.tanggal < kini))
  ).sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.urut - b.urut);
}

function barisPasien(p) {
  const sel = (label, ...isi) => el("td", { "data-label": label }, el("div", {}, ...isi));
  const status = el("select", { class: "status", "data-status": p.status, "aria-label": `Status ${p.nama}`,
    onchange: (e) => ubahStatus(p.id, e.target.value) },
    ...STATUS.map((s) => el("option", { teks: s, value: s, selected: s === p.status,
      disabled: s === "Dilayani" && p.tanggal !== isoTanggal() })));
  const identitas = [p.nama, el("small", { teks: `${p.kelamin}, ${usia(p.lahir)}` })];
  if (p.telepon) identitas.push(el("small", { teks: p.telepon }));
  if (p.alergi.length) identitas.push(el("small", { class: "alergi", teks: `Alergi: ${p.alergi.join(", ")}` }));

  return el("tr", {},
    sel("Nomor", el("span", { class: "nomor", teks: p.nomor })),
    sel("Pasien", ...identitas),
    sel("Kunjungan", tanggalIndo(p.tanggal), el("small", { teks: `${p.poli}, ${p.bayar}` })),
    sel("Keluhan", p.keluhan),
    sel("Status", status),
    el("td", { "data-label": "Aksi", class: "aksi" }, el("div", {},
      el("button", { type: "button", class: "tautan", teks: "Edit", "aria-label": `Edit ${p.nama}`, onclick: () => mulaiEdit(p.id) }),
      el("button", { type: "button", class: "tautan merah", teks: "Hapus", "aria-label": `Hapus ${p.nama}`, onclick: () => hapus(p.id) }))));
}

function tampilkanTabel() {
  const hasil = hasilSaring();
  $("isiPasien").replaceChildren(...hasil.map(barisPasien));
  $("jumlahHasil").textContent = `Menampilkan ${hasil.length} dari ${pasien.length} pasien`;
  $("tabelPasien").hidden = !hasil.length;
  $("ekspor").disabled = !hasil.length;
  $("kosong").hidden = hasil.length > 0;
  if (hasil.length) return;
  $("kosong").replaceChildren(...(pasien.length
    ? [el("h2", { teks: "Tidak ada pasien yang cocok" }), el("p", { teks: "Ubah kata pencarian atau hapus semua saringan." }),
       el("button", { type: "button", class: "tombol", teks: "Hapus saringan", onclick: () => { $("saring").reset(); tampilkanTabel(); } })]
    : [el("h2", { teks: "Belum ada pasien" }), el("p", { teks: "Daftarkan pasien pertama untuk memulai antrean." }),
       el("a", { class: "tombol utama", href: "#daftar", teks: "Daftarkan pasien" })]));
}

function ubahStatus(id, status) {
  const p = pasien.find((x) => x.id === id);
  // Hanya satu pasien yang dilayani pada satu waktu
  if (status === "Dilayani") hariIni().forEach((x) => { if (x.status === "Dilayani") x.status = "Selesai"; });
  p.status = status;
  perbarui(`Status ${p.nama}: ${status}`);
}

function hapus(id) {
  const p = pasien.find((x) => x.id === id);
  konfirmasi("Hapus data pasien?", `Data ${p.nama} (${p.nomor}) akan dihapus dan tidak bisa dikembalikan.`, "Hapus", () => {
    pasien = pasien.filter((x) => x.id !== id);
    if (idEdit === id) aturForm();
    perbarui(`Data ${p.nama} dihapus`);
  });
}

function eksporCsv() {
  const judul = ["Nomor", "Nama", "Tanggal lahir", "Jenis kelamin", "Telepon", "Alamat", "Poli", "Tanggal kunjungan", "Pembayaran", "Keluhan", "Alergi", "Status"];
  // Tanda ' mencegah isian dibaca sebagai rumus oleh Excel
  const aman = (v) => `"${String(v).replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`;
  const baris = hasilSaring().map((p) => [p.nomor, p.nama, p.lahir, p.kelamin, p.telepon, p.alamat, p.poli, p.tanggal, p.bayar, p.keluhan, p.alergi.join("; "), p.status]);
  const url = URL.createObjectURL(new Blob(["\ufeff" + [judul, ...baris].map((b) => b.map(aman).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  el("a", { href: url, download: `pasien-${isoTanggal()}.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  pesan(`${baris.length} data pasien diunduh`);
}

/* ---------- 5. Formulir ---------- */
const form = $("formPasien");

function buatKolom(k) {
  const id = `f-${k.nama}`, kelas = "kolom" + (k.penuh ? " penuh" : "");
  const dasar = { id, name: k.nama, "aria-describedby": `${id}-bantuan ${id}-galat`, "aria-required": k.wajib ? "true" : null, ...k.atribut };
  const kaki = [el("p", { class: "bantuan", id: `${id}-bantuan`, teks: k.bantuan || "", hidden: !k.bantuan }),
                el("p", { class: "galat", id: `${id}-galat`, hidden: true })];

  if (k.tipe === "radio") {
    return el("div", { class: kelas, role: "radiogroup", "aria-labelledby": `${id}-label`, "aria-describedby": `${id}-galat` },
      el("label", { id: `${id}-label`, teks: k.label }),
      el("div", { class: "pilihan" }, ...k.pilihan.map((p) => el("label", {}, el("input", { type: "radio", name: k.nama, value: p }), " " + p))), ...kaki);
  }
  let isian;
  if (k.tipe === "select") {
    isian = el("select", dasar, el("option", { value: "", teks: "Pilih poli" }), ...k.pilihan.map((p) => el("option", { value: p, teks: p })));
  } else if (k.tipe === "textarea") isian = el("textarea", dasar);
  else isian = el("input", { type: k.tipe || "text", ...dasar });
  return el("div", { class: kelas }, el("label", { for: id, teks: k.label }), isian, ...kaki);
}

function bangunForm() {
  const bagian = KOLOM.map((b) => el("fieldset", {}, el("legend", { teks: b.bagian }), ...b.isi.map(buatKolom)));
  // Alergi: butir ditambah dan dihapus langsung di DOM
  bagian[1].append(el("div", { class: "kolom penuh" },
    el("label", { for: "f-alergi", teks: "Alergi (opsional)" }),
    el("div", { class: "tambah" },
      el("input", { id: "f-alergi", type: "text", maxlength: 40, placeholder: "Contoh: penisilin", autocomplete: "off",
        onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); tambahAlergi(); } } }),
      el("button", { type: "button", class: "tombol", teks: "Tambah", onclick: tambahAlergi })),
    el("ul", { class: "butir", id: "butirAlergi" })));
  form.append(...bagian, el("div", { class: "deret" },
    el("button", { type: "submit", class: "tombol utama", id: "kirim" }),
    el("button", { type: "button", class: "tombol", id: "batalForm", onclick: () => {
      const edit = idEdit;
      aturForm();
      if (edit) location.hash = "pasien";
    } })));
}

function tambahAlergi() {
  const teks = $("f-alergi").value.trim();
  if (teks && !alergi.some((a) => a.toLowerCase() === teks.toLowerCase())) alergi.push(teks);
  $("f-alergi").value = "";
  $("f-alergi").focus();
  tampilkanAlergi();
}

function tampilkanAlergi() {
  $("butirAlergi").replaceChildren(...alergi.map((a) => el("li", {}, a,
    el("button", { type: "button", teks: "×", "aria-label": `Hapus alergi ${a}`, onclick: () => {
      alergi = alergi.filter((x) => x !== a);
      tampilkanAlergi();
      $("f-alergi").focus();
    } }))));
}

// Mengosongkan formulir, atau mengisinya dengan data pasien yang diedit
function aturForm(p = null) {
  form.reset();
  idEdit = p ? p.id : null;
  alergi = p ? [...p.alergi] : [];
  KOLOM.flatMap((b) => b.isi).forEach((k) => {
    if (p) form.elements[k.nama].value = p[k.nama];
    galat(k.nama, "");
  });
  if (!p) form.elements.tanggal.value = isoTanggal();
  form.elements.lahir.max = isoTanggal();
  $("judul-daftar").textContent = p ? "Edit data pasien" : "Daftarkan pasien";
  $("kirim").textContent = p ? "Simpan perubahan" : "Daftarkan pasien";
  $("batalForm").textContent = p ? "Batal" : "Kosongkan";
  tampilkanAlergi();
  pratinjau();
}

function mulaiEdit(id) {
  aturForm(pasien.find((p) => p.id === id));
  location.hash = "daftar";
}

function nomorForm(poli, tanggal) {
  const lama = pasien.find((p) => p.id === idEdit);
  return lama && lama.poli === poli && lama.tanggal === tanggal ? lama.nomor : nomorBerikut(poli, tanggal);
}

function pratinjau() {
  const { nama, poli, tanggal, lahir } = Object.fromEntries(new FormData(form));
  $("praPoli").textContent = poli || "Pilih poli tujuan";
  $("praNomor").textContent = poli && tanggal ? nomorForm(poli, tanggal) : "000";
  $("praNama").textContent = nama.trim() || "Nama pasien";
  $("praTanggal").textContent = tanggalIndo(tanggal);
  $("f-lahir-bantuan").textContent = lahir && lahir <= isoTanggal() ? `Usia ${usia(lahir)}` : "Usia dihitung otomatis.";
}

function galat(nama, teks) {
  const p = $(`f-${nama}-galat`), isian = $(`f-${nama}`);
  p.textContent = teks;
  p.hidden = !teks;
  if (isian) isian.setAttribute("aria-invalid", teks ? "true" : "false");
}

function periksa(d) {
  const g = {};
  if (d.nama.length < 3) g.nama = "Isi nama lengkap, minimal 3 huruf.";
  if (!d.lahir) g.lahir = "Isi tanggal lahir.";
  else if (d.lahir > isoTanggal() || d.lahir < "1900-01-01") g.lahir = "Periksa lagi tanggal lahir ini.";
  if (!d.kelamin) g.kelamin = "Pilih jenis kelamin.";
  if (d.telepon && !/^\+?[\d\s-]{9,16}$/.test(d.telepon)) g.telepon = "Gunakan angka saja, minimal 9 digit.";
  if (!d.poli) g.poli = "Pilih poli tujuan.";
  const lama = pasien.find((p) => p.id === idEdit);
  if (!d.tanggal) g.tanggal = "Isi tanggal kunjungan.";
  else if (d.tanggal < isoTanggal() && !(lama && lama.tanggal === d.tanggal)) g.tanggal = "Pilih hari ini atau tanggal setelahnya.";
  if (!d.bayar) g.bayar = "Pilih cara pembayaran.";
  if (d.keluhan.length < 5) g.keluhan = "Tulis keluhan, minimal 5 huruf.";
  return g;
}

function kirimForm(e) {
  e.preventDefault();
  if ($("f-alergi").value.trim()) tambahAlergi();
  const d = { kelamin: "", bayar: "" };
  new FormData(form).forEach((v, k) => { d[k] = v.trim(); });
  const g = periksa(d);
  KOLOM.flatMap((b) => b.isi).forEach((k) => galat(k.nama, g[k.nama] || ""));
  const pertama = Object.keys(g)[0];
  if (pertama) {
    const isian = form.elements[pertama];
    (isian instanceof RadioNodeList ? isian[0] : isian).focus();
    return;
  }

  d.alergi = [...alergi];
  d.nomor = nomorForm(d.poli, d.tanggal);
  const lama = pasien.find((p) => p.id === idEdit);
  if (lama) {
    // Pasien yang dipindah ke tanggal lain kembali menunggu
    if (lama.tanggal !== d.tanggal) lama.status = "Menunggu";
    Object.assign(lama, d);
    delete lama.contoh;
  } else {
    pasien.push({ id: idBaru(), urut: Date.now(), status: "Menunggu", ...d });
  }
  aturForm();
  perbarui(lama ? `Perubahan ${d.nama} disimpan` : `${d.nama} didaftarkan dengan nomor ${d.nomor}`);
  location.hash = lama || d.tanggal !== isoTanggal() ? "pasien" : "dashboard";
}

/* ---------- 6. Navigasi dan mulai ---------- */
function tampilkanSemua() {
  $("infoContoh").hidden = !pasien.some((p) => p.contoh);
  tampilkanDashboard();
  tampilkanTabel();
  pratinjau();
}

function pindahHalaman() {
  const tujuan = location.hash.slice(1);
  if (tujuan === "konten") return;
  const nama = ["dashboard", "pasien", "daftar"].includes(tujuan) ? tujuan : "dashboard";
  // Meninggalkan formulir membatalkan mode edit
  if (nama !== "daftar" && idEdit) aturForm();
  document.querySelectorAll(".halaman").forEach((h) => { h.hidden = h.id !== `hal-${nama}`; });
  document.querySelectorAll(".menu a").forEach((a) => {
    if (a.hash === `#${nama}`) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
}

let hariTampil = isoTanggal();
function detakJam() {
  $("jam").textContent = new Date().toLocaleString("id-ID", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  if (hariTampil !== isoTanggal()) { hariTampil = isoTanggal(); tampilkanSemua(); }
}

Object.keys(POLI).forEach((p) => $("saringPoli").append(el("option", { value: p, teks: p })));
STATUS.forEach((s) => $("saringStatus").append(el("option", { value: s, teks: s })));
bangunForm();
aturForm();

form.addEventListener("submit", kirimForm);
form.addEventListener("input", (e) => {
  pratinjau();
  if (e.target.name) galat(e.target.name, "");
});
$("panggil").addEventListener("click", panggilBerikutnya);
$("ekspor").addEventListener("click", eksporCsv);
$("saring").addEventListener("input", tampilkanTabel);
$("saring").addEventListener("submit", (e) => e.preventDefault());
$("hapusContoh").addEventListener("click", () =>
  konfirmasi("Hapus data contoh?", "Pasien yang kamu daftarkan sendiri tetap tersimpan.", "Hapus", () => {
    pasien = pasien.filter((p) => !p.contoh);
    aturForm();
    perbarui("Data contoh dihapus");
  }));
window.addEventListener("hashchange", pindahHalaman);
// Menyamakan data bila aplikasi dibuka di dua tab
window.addEventListener("storage", (e) => { if (e.key === KUNCI) { pasien = muat(); tampilkanSemua(); } });

tampilkanSemua();
pindahHalaman();
detakJam();
setInterval(detakJam, 10000);
