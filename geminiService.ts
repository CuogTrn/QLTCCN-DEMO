
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { ImageSize, AspectRatio } from "../types";

// Fix: Implement robust checking for candidates to handle potential safety filtering in image generation
export const generateImageWithNanoPro = async (
  prompt: string,
  size: ImageSize = '1K',
  ratio: AspectRatio = '1:1'
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [{ text: prompt }],
    },
    config: {
      imageConfig: {
        aspectRatio: ratio,
        imageSize: size,
      },
    },
  });

  // Ensure candidates exist before accessing content
  if (!response.candidates || response.candidates.length === 0) {
    throw new Error("Không có phản hồi từ Gemini. Có thể do bộ lọc an toàn hoặc giới hạn tài khoản.");
  }

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Không thể tạo hình ảnh");
};

// Fix: Implement robust checking for candidates and ensure proper base64 data extraction for image editing
export const editImageWithNanoFlash = async (
  base64Image: string,
  prompt: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response: GenerateContentResponse = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Image.split(',')[1],
            mimeType: 'image/png',
          },
        },
        { text: prompt },
      ],
    },
  });

  // Ensure candidates exist before accessing content
  if (!response.candidates || response.candidates.length === 0) {
    throw new Error("Không có phản hồi từ Gemini. Có thể do bộ lọc an toàn.");
  }

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("Không thể chỉnh sửa hình ảnh");
};
