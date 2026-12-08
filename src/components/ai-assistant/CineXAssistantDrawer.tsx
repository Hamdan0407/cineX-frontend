import React, { useState } from 'react';
import { sendAiChatMessage } from '../../services/ai/assistantService';

interface ChatMessage {
  role: 'USER' | 'ASSISTANT';
  content: string;
}

interface CineXAssistantDrawerProps {
  city?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const CineXAssistantDrawer: React.FC<CineXAssistantDrawerProps> = ({
  city,
  isOpen,
  onClose,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'ASSISTANT',
      content: 'Ask me about movies, live showtimes, seat availability, or CineX policies.',
    },
  ]);
  const [input, setInput] = useState('');
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  if (!isOpen) {
    return null;
  }

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) {
      return;
    }

    setMessages((prev) => [...prev, { role: 'USER', content: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const res = await sendAiChatMessage(trimmed, city, conversationId);
      setConversationId(res.conversationId);
      setMessages((prev) => [...prev, { role: 'ASSISTANT', content: res.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'ASSISTANT', content: 'Unable to reach CineX AI right now. Please try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside
      aria-label="CineX AI Assistant"
      style={{
        position: 'fixed',
        bottom: '1rem',
        right: '1rem',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        width: '24rem',
        maxWidth: 'calc(100vw - 2rem)',
        height: '480px',
        backgroundColor: '#09090b',
        border: '1px solid #27272a',
        borderRadius: '0.75rem',
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
        color: '#ffffff',
      }}
    >
      <header className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-white">CineX AI</h3>
          <p className="text-xs text-zinc-400">Intelligent cinema assistant</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close assistant"
          className="rounded px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-white"
        >
          Close
        </button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`rounded-lg px-3 py-2 ${
              msg.role === 'USER'
                ? 'ml-8 bg-red-600 text-white'
                : 'mr-8 bg-zinc-900 text-zinc-200'
            }`}
          >
            {msg.content}
          </div>
        ))}
        {loading && <div className="mr-8 rounded-lg bg-zinc-900 px-3 py-2 text-zinc-400">Thinking...</div>}
      </div>

      <form onSubmit={handleSend} className="flex gap-2 border-t border-zinc-800 p-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything about movies..."
          className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </aside>
  );
};
