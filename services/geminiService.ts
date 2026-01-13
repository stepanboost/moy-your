
import { GoogleGenAI } from "@google/genai";

export async function getAiResponse(prompt: string, history: { role: string, content: string }[]): Promise<string> {
  const apiKey = process.env.API_KEY;

  if (!apiKey || apiKey === "change_me" || apiKey === "") {
    await new Promise(r => setTimeout(r, 1500));
    return `[DEMO MODE] Это симуляция ответа. Чтобы включить реальный интеллект, добавьте API_KEY в переменные окружения. \n\nВы спросили: ${prompt}`;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const modelName = 'gemini-3-pro-preview';
    
    // Преобразование истории в формат API
    const contents = history.map(h => ({
      role: h.role === 'USER' ? 'user' : 'model',
      parts: [{ text: h.content }]
    }));
    
    contents.push({ role: 'user', parts: [{ text: prompt }] });

    const response = await ai.models.generateContent({
      model: modelName,
      contents: contents as any,
    });

    return response.text || "Ошибка получения текста.";
  } catch (error: any) {
    console.error("Gemini Error:", error);
    return "Техническая ошибка связи с ИИ. Попробуйте позже.";
  }
}
