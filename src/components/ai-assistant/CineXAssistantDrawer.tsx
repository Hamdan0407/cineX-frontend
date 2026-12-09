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
      className="cx-ai-drawer"
      style={{
        position: 'fixed',
        bottom: '1.25rem',
        right: '1.25rem',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        width: '24rem',
        maxWidth: 'calc(100vw - 2rem)',
        height: '500px',
        backgroundColor: '#0b0b0f',
        border: '1px solid #27272a',
        borderRadius: '0.75rem',
        boxShadow: '0 20px 45px rgba(0, 0, 0, 0.7)',
        color: '#ffffff',
        overflow: 'hidden',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.85rem 1rem',
          borderBottom: '1px solid #27272a',
          backgroundColor: '#111116',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: '#ffffff' }}>
            CineX AI
          </h3>
          <p style={{ margin: '0.15rem 0 0', fontSize: '0.75rem', color: '#a1a1aa' }}>
            Intelligent cinema assistant{city ? ` · ${city}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close assistant"
          style={{
            backgroundColor: '#27272a',
            color: '#e4e4e7',
            border: 'none',
            borderRadius: '0.375rem',
            padding: '0.35rem 0.65rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Close
        </button>
      </header>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          fontSize: '0.875rem',
          lineHeight: 1.45,
        }}
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            style={{
              alignSelf: msg.role === 'USER' ? 'flex-end' : 'flex-start',
              maxWidth: '85%',
              padding: '0.6rem 0.85rem',
              borderRadius: '0.65rem',
              backgroundColor: msg.role === 'USER' ? '#E50914' : '#18181b',
              color: msg.role === 'USER' ? '#ffffff' : '#e4e4e7',
              border: msg.role === 'USER' ? 'none' : '1px solid #27272a',
            }}
          >
            {msg.content}
          </div>
        ))}
        {loading && (
          <div
            style={{
              alignSelf: 'flex-start',
              padding: '0.6rem 0.85rem',
              borderRadius: '0.65rem',
              backgroundColor: '#18181b',
              color: '#a1a1aa',
              border: '1px solid #27272a',
            }}
          >
            Thinking...
          </div>
        )}
      </div>

      <form
        onSubmit={handleSend}
        style={{
          display: 'flex',
          gap: '0.5rem',
          padding: '0.75rem',
          borderTop: '1px solid #27272a',
          backgroundColor: '#111116',
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about movies, showtimes..."
          style={{
            flex: 1,
            backgroundColor: '#18181b',
            color: '#ffffff',
            border: '1px solid #3f3f46',
            borderRadius: '0.5rem',
            padding: '0.55rem 0.75rem',
            fontSize: '0.85rem',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            backgroundColor: '#E50914',
            color: '#ffffff',
            border: 'none',
            borderRadius: '0.5rem',
            padding: '0.55rem 0.9rem',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.6 : 1,
          }}
        >
          Send
        </button>
      </form>
    </aside>
  );
};
