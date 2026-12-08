import { api } from '../../api/apiClient';

export interface AiChatResponse {
  conversationId: string;
  messageId: number;
  reply: string;
}

export async function sendAiChatMessage(
  message: string,
  city?: string,
  conversationId?: string,
): Promise<AiChatResponse> {
  const res = await api.post<AiChatResponse>('/api/ai/chat', {
    message,
    city,
    conversationId,
  });
  return res.data;
}

export async function submitAiFeedback(
  conversationId: string,
  messageId: number,
  rating: number,
  comment?: string,
): Promise<void> {
  await api.post('/api/ai/feedback', {
    conversationId,
    messageId,
    rating,
    comment,
  });
}
