import { GoogleGenAI } from '@google/genai';
const ai = new GoogleGenAI({});
const hasil = await ai.interactions.create({
  model: process.env.GEMINI_MODEL,
  input: 'Apa perbedaan RAM dan ROM? Jawab singkat.',
});
console.log(hasil.output_text);
