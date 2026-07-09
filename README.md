# Dosen Virtual - AI Bimbingan Skripsi

## Tampilan Aplikasi

![Tampilan aplikasi 1](Screenshots/DV-1.png)
![Tampilan aplikasi 2](Screenshots/DV-2.png)
![Tampilan aplikasi 3](Screenshots/DV-3.png)
![Tampilan aplikasi 4](Screenshots/DV-4.png)
![Tampilan aplikasi 5](Screenshots/DV-5.png)

Dosen Virtual adalah chatbot berbasis AI yang membantu mahasiswa dalam proses penyusunan skripsi, mulai dari penentuan topik, perumusan judul, penyusunan arah pembahasan Bab 1 sampai Bab 5, hingga revisi bahasa akademik.

Project ini dibuat sebagai Final Project program **AI Productivity and AI API Integration for Developers**.

---

## 1. Use Case

Chatbot ini ditujukan untuk mahasiswa yang membutuhkan arahan awal dalam penyusunan skripsi.

Dosen Virtual dapat membantu:

- Menentukan topik skripsi
- Membuat alternatif judul skripsi
- Menyusun arah pembahasan Bab 1
- Menyusun arah pembahasan Bab 2
- Menyusun arah pembahasan Bab 3
- Memberikan arahan Bab 4 dan Bab 5
- Merevisi kalimat agar lebih formal dan akademis

Chatbot ini tidak menggantikan dosen pembimbing resmi. Jawaban yang diberikan hanya sebagai arahan awal dan tetap perlu dikonsultasikan dengan dosen pembimbing.

---

## 2. Fitur Utama

### a. Rekomendasi Topik Skripsi
Mahasiswa dapat meminta saran topik berdasarkan jurusan, minat, metode penelitian, dan judul sementara.

### b. Generator Judul Skripsi
Chatbot dapat memberikan beberapa alternatif judul skripsi yang lebih akademis dan realistis.

### c. Bimbingan Bab 1 sampai Bab 5
Chatbot dapat membantu memberikan struktur pembahasan untuk setiap bab skripsi.

### d. Revisi Bahasa Akademik
Chatbot dapat membantu mengubah kalimat informal menjadi bahasa akademik yang lebih formal.

### e. Profil Mahasiswa
Pengguna dapat mengisi:
- Jurusan / Program Studi
- Minat Topik
- Metode Penelitian
- Judul Sementara

Profil tersebut digunakan sebagai konteks tambahan saat chatbot menjawab pertanyaan.

### f. Memory Lokal
Riwayat percakapan disimpan sementara di browser menggunakan localStorage.

---

## 3. Parameter Kreatif Gemini AI

Chatbot menggunakan konfigurasi parameter berikut:

| Parameter | Nilai | Tujuan |
|---|---:|---|
| temperature | 0.35 | Menjaga jawaban tetap stabil dan akademis |
| topP | 0.8 | Membuat jawaban tetap natural tetapi terarah |
| topK | 32 | Membatasi variasi respons agar lebih fokus |
| systemInstruction | Ada | Membentuk persona chatbot sebagai Dosen Virtual |

---

## 4. Teknologi yang Digunakan

- Node.js
- Express.js
- Vanilla JavaScript
- HTML
- CSS
- Gemini AI API
- Package `@google/genai`
- dotenv
- cors

---

## 5. Struktur Project

```text
dosen-virtual-chatbot/
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── .env.example
├── .gitignore
├── index.js
├── package.json
└── README.md
