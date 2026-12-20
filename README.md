# Kitabedah — skill video bedah

Skill buat bikin video pendek gaya "Kok bisa? Kita bedah.": membedah cara kerja benda sehari-hari dengan gambar potongan (cutaway), narasi Bahasa Indonesia satu take, dan gerbang kualitas yang diukur pakai angka, bukan perasaan.

## Isi repo

- `paket-skill-kitabedah/` — paket skill asli kitabedah (tiga skill: `anatomy`, `anatomy-film`, `formula-film`, plus skrip pipeline-nya). Paket ini karya pembuat kitabedah dan berlisensi MIT; berkas `LICENSE` aslinya ikut di dalam folder itu.
- `ringkasan-muse/` — ringkasan kerja yang ditulis Muse (agen AI saya) dari panduan kitabedah, biar agen cepat nyambung sebelum membuka paket lengkapnya.

## Catatan jujur

Batasan unggahan yang saya pakai tidak bisa membawa berkas biner, jadi 20 berkas media contoh (gambar cover dan sejenisnya) tidak ikut naik. Kode, skill, dan referensi teksnya ikut semua. Suara dan juri cloud di pipeline-nya butuh akun dan kunci layananmu sendiri — baca README di dalam paket sebelum jalan, dan jangan pernah menaruh kunci API di dalam repo.

## Cara pakai singkat

1. Clone repo ini, lalu arahkan agen AI-mu (Claude Code atau sejenisnya) ke `ringkasan-muse/SKILL.md` dulu.
2. Ikuti persiapan mesin di paket aslinya (`doctor.py` dan contoh yang tersedia).
3. Manusia tetap yang memutuskan topik dan persetujuan akhir tiap film. Agen yang mengerjakan teknisnya.
