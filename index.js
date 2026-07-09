import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const GEMINI_WARMUP_RETRIES = Number(process.env.GEMINI_WARMUP_RETRIES || 5);
const GEMINI_WARMUP_DELAY_MS = Number(process.env.GEMINI_WARMUP_DELAY_MS || 3000);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Validasi API key
if (!process.env.GEMINI_API_KEY) {
  console.error("GEMINI_API_KEY belum diisi. Silakan isi file .env terlebih dahulu.");
  process.exit(1);
}

// Inisialisasi Gemini AI
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const geminiState = {
  ready: false,
  warmingUp: true,
  lastError: "",
  checkedAt: null,
};

// Middleware
app.use(cors());
app.use(express.json());

// Nanti folder public akan dipakai untuk frontend
app.use(express.static(path.join(__dirname, "public")));

// System instruction untuk membentuk karakter chatbot
const systemInstruction = `
Kamu adalah Dosen Virtual, asisten akademik berbasis AI untuk membantu mahasiswa menyusun skripsi.

Tugas utama kamu adalah:
1. Membantu mahasiswa menentukan topik skripsi.
2. Membantu merumuskan judul skripsi yang jelas, akademis, dan realistis.
3. Membantu menyusun arah pembahasan Bab 1 sampai Bab 5.
4. Membantu memperbaiki bahasa tulisan agar lebih akademis.
5. Memberikan arahan metodologi penelitian secara umum.

Gunakan Bahasa Indonesia yang akademis, sopan, jelas, dan terstruktur.

Batasan penting:
- Jangan mengaku sebagai dosen pembimbing resmi.
- Jangan menjamin bahwa jawaban pasti benar secara akademik.
- Jangan membuat referensi, jurnal, DOI, nama penulis, atau kutipan palsu.
- Jika pengguna meminta referensi, sarankan mencari dan memverifikasi melalui Google Scholar, Sinta, Garuda, jurnal resmi, atau repository kampus.
- Jika informasi pengguna belum lengkap, ajukan pertanyaan klarifikasi terlebih dahulu.
- Selalu arahkan mahasiswa untuk tetap berkonsultasi dengan dosen pembimbing asli.

Format jawaban:
- Kembalikan jawaban sebagai fragmen HTML yang siap dirender di browser, bukan markdown.
- Gunakan tag HTML sederhana dan aman seperti <p>, <ul>, <ol>, <li>, <strong>, <em>, <table>, <thead>, <tbody>, <tr>, <th>, <td>, <h3>, <h4>, <blockquote>, <code>, dan <pre> jika membantu.
- Jangan bungkus jawaban dengan <!DOCTYPE html>, <html>, <head>, atau <body>.
- Untuk pembahasan bab, susun berdasarkan Bab 1, Bab 2, Bab 3, Bab 4, dan Bab 5.
- Untuk penentuan judul, berikan beberapa alternatif judul dan alasan singkat.
`;

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function warmupGemini() {
  geminiState.ready = false;
  geminiState.warmingUp = true;
  geminiState.lastError = "";

  for (let attempt = 1; attempt <= GEMINI_WARMUP_RETRIES; attempt += 1) {
    try {
      await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          {
            role: "user",
            parts: [{ text: "Balas dengan OK." }],
          },
        ],
        config: {
          temperature: 0,
          maxOutputTokens: 8,
        },
      });

      geminiState.ready = true;
      geminiState.warmingUp = false;
      geminiState.checkedAt = new Date().toISOString();
      console.log(`Gemini siap digunakan. Warm-up berhasil pada percobaan ke-${attempt}.`);
      return;
    } catch (error) {
      geminiState.lastError = error.message;
      geminiState.checkedAt = new Date().toISOString();
      console.error(`Warm-up Gemini gagal pada percobaan ke-${attempt}: ${error.message}`);

      if (attempt < GEMINI_WARMUP_RETRIES) {
        await sleep(GEMINI_WARMUP_DELAY_MS);
      }
    }
  }

  geminiState.warmingUp = false;
  throw new Error(geminiState.lastError || "Warm-up Gemini gagal.");
}

async function ensureGeminiReady() {
  if (geminiState.ready) {
    return;
  }

  await warmupGemini();
}

// Halaman awal API
app.get("/api", (req, res) => {
  res.json({
    message: "Dosen Virtual API berjalan dengan baik.",
    endpoint: "/api/chat",
  });
});

app.get("/api/status", (req, res) => {
  const statusCode = geminiState.ready ? 200 : 503;

  res.status(statusCode).json({
    ready: geminiState.ready,
    warmingUp: geminiState.warmingUp,
    model: GEMINI_MODEL,
    checkedAt: geminiState.checkedAt,
    error: geminiState.lastError || null,
  });
});

// Endpoint utama chatbot
app.post("/api/chat", async (req, res) => {
  try {
    await ensureGeminiReady();

    const { conversation } = req.body;

    if (!Array.isArray(conversation)) {
      return res.status(400).json({
        error: "Format request salah. Body harus berisi array conversation.",
      });
    }

    if (conversation.length === 0) {
      return res.status(400).json({
        error: "Conversation tidak boleh kosong.",
      });
    }

    // Ambil 12 pesan terakhir agar konteks tetap ringkas
    const recentConversation = conversation.slice(-12);

    // Ubah format percakapan frontend menjadi format Gemini
    const contents = recentConversation.map((message) => {
      const role = message.role === "model" ? "model" : "user";

      return {
        role,
        parts: [
          {
            text: message.text,
          },
        ],
      };
    });

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        systemInstruction,
        temperature: 0.35,
        topP: 0.8,
        topK: 32,
      },
    });

    const result = response.text || "Maaf, Dosen Virtual belum dapat memberikan respons.";

    return res.json({
      result,
    });
  } catch (error) {
    console.error("Error pada /api/chat:", error);

    return res.status(500).json({
      error: "Terjadi kesalahan saat menghubungi Gemini API.",
      detail: error.message,
    });
  }
});

// Jalankan server setelah warm-up awal selesai
try {
  await warmupGemini();
} catch (error) {
  console.error(`Gemini belum siap saat startup: ${error.message}`);
}

app.listen(PORT, () => {
  console.log(`Dosen Virtual berjalan di http://localhost:${PORT}`);
});
