
import { GoogleGenAI, Type } from "@google/genai";
import { RentalLog } from "../types.ts";

const getAIInstance = () => {
  // Pengecekan aman untuk environment variable
  const apiKey = (window as any).process?.env?.API_KEY || "";
  
  if (!apiKey || apiKey === "") {
    return null;
  }
  
  try {
    return new GoogleGenAI({ apiKey });
  } catch (err) {
    console.error("Gemini initialization failed:", err);
    return null;
  }
};

export const getBusinessInsights = async (logs: RentalLog[]) => {
  const ai = getAIInstance();
  if (!ai || !logs || logs.length === 0) return "Analisis AI akan muncul setelah ada riwayat transaksi.";

  try {
    const summary = logs.map(l => ({
      console: l.consoleName,
      cost: l.totalCost,
      duration: l.duration
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analisis log rental PS ini dan berikan ringkasan performa serta 1 tips bisnis: ${JSON.stringify(summary)}`,
    });

    return response.text || "Insight tidak tersedia.";
  } catch (error) {
    return "Layanan AI sedang sibuk.";
  }
};

export const architectAppChange = async (request: string) => {
  const ai = getAIInstance();
  if (!ai) return "Konfigurasi API Key diperlukan untuk fitur Architect.";

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `Request: "${request}". Berikan spesifikasi teknis untuk modifikasi aplikasi PlayStation Rental Manager ini.`,
    });

    return response.text || "Architect tidak merespon.";
  } catch (error) {
    return "Gagal menghubungi AI Architect.";
  }
};
