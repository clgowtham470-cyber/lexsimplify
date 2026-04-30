import Groq from 'groq-sdk';
import { config } from '../config';

const groq = new Groq({
  apiKey: config.groq.apiKey,
});

// Using a high-speed instant model to ensure stability during high-volume analysis
const MODEL = 'llama-3.1-8b-instant';

export async function callAI(systemPrompt: string, userPrompt: string, json: boolean = true): Promise<string> {
  const completion = await groq.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    model: MODEL,
    temperature: 0.1,
    max_tokens: 4096,
    ...(json ? { response_format: { type: 'json_object' } } : {}),
  });

  return completion.choices[0]?.message?.content || '';
}

export async function* streamAI(systemPrompt: string, messages: Array<{ role: 'user' | 'assistant'; content: string }>) {
  const stream = await groq.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    ],
    model: MODEL,
    temperature: 0.5,
    max_tokens: 2048,
    stream: true,
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.delta?.content || '';
    if (content) {
      yield content;
    }
  }
}

export function parseJsonResponse(text: string): any {
  try {
    return JSON.parse(text);
  } catch (e) {
    // Strip markdown code fences if present
    let cleaned = text.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.slice(7);
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.slice(3);
    }
    if (cleaned.endsWith('```')) {
      cleaned = cleaned.slice(0, -3);
    }
    return JSON.parse(cleaned.trim());
  }
}
