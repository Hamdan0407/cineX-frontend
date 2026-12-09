import { Bot, Check, ChevronRight, Copy, MessageCircle, RotateCcw, Send, Sparkles, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { sendAiChatMessage, submitAiFeedback } from "../../services/ai/assistantService";

type ChatMessage = { role: "USER" | "ASSISTANT"; content: string; messageId?: number; feedback?: "up" | "down" };
type Props = { city?: string; isOpen: boolean; onClose: () => void };
const welcome: ChatMessage = { role: "ASSISTANT", content: "Hi! I’m your CineX guide. I can find movies, check live showtimes and seats, or explain booking policies." };
const prompts = ["What should I watch tonight?", "Show movies playing near me", "How do I cancel a booking?"];

export function CineXAssistantDrawer({ city, isOpen, onClose }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([welcome]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<number>();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, loading]);
  useEffect(() => { if (isOpen) window.setTimeout(() => inputRef.current?.focus(), 120); }, [isOpen]);
  if (!isOpen) return null;

  const reset = () => { setMessages([welcome]); setConversationId(undefined); setInput(""); };
  const sendMessage = async (value: string) => {
    const text = value.trim();
    if (!text || loading) return;
    setMessages((items) => [...items, { role: "USER", content: text }]); setInput(""); setLoading(true);
    try {
      const response = await sendAiChatMessage(text, city, conversationId);
      setConversationId(response.conversationId);
      setMessages((items) => [...items, { role: "ASSISTANT", content: response.reply, messageId: response.messageId }]);
    } catch { setMessages((items) => [...items, { role: "ASSISTANT", content: "I couldn’t connect to CineX right now. Please try again in a moment." }]); }
    finally { setLoading(false); }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void sendMessage(input); };
  const feedback = async (message: ChatMessage, rating: "up" | "down") => {
    if (!message.messageId || !conversationId || message.feedback) return;
    setMessages((items) => items.map((item) => item.messageId === message.messageId ? { ...item, feedback: rating } : item));
    try { await submitAiFeedback(conversationId, message.messageId, rating === "up" ? 5 : 1); }
    catch { setMessages((items) => items.map((item) => item.messageId === message.messageId ? { ...item, feedback: undefined } : item)); }
  };
  const copy = async (message: ChatMessage) => { await navigator.clipboard?.writeText(message.content); if (message.messageId) { setCopiedId(message.messageId); window.setTimeout(() => setCopiedId(undefined), 1400); } };

  return <aside className="cx-ai-drawer" aria-label="CineX AI Assistant">
    <header className="cx-ai-header"><div className="cx-ai-heading"><span className="cx-ai-avatar"><Sparkles size={16} /></span><div><h3>CineX Assistant</h3><p><span className="cx-ai-status-dot" /> {city ? `Live for ${city}` : "Your movie companion"}</p></div></div><div className="cx-ai-header-actions"><button type="button" className="cx-ai-icon-btn" onClick={reset} aria-label="Start a new conversation"><RotateCcw size={15} /></button><button type="button" className="cx-ai-icon-btn" onClick={onClose} aria-label="Close assistant"><X size={17} /></button></div></header>
    <div className="cx-ai-messages" ref={scrollRef}><div className="cx-ai-intro"><Bot size={18} /><span>Ask naturally. I’ll use your selected city when checking shows.</span></div>
      {messages.map((message, index) => <div key={`${message.messageId ?? "local"}-${index}`} className={`cx-ai-message cx-ai-message-${message.role.toLowerCase()}`}><div className="cx-ai-bubble">{message.content}</div>{message.role === "ASSISTANT" && message.messageId && <div className="cx-ai-message-actions"><button type="button" onClick={() => void copy(message)} aria-label="Copy response">{copiedId === message.messageId ? <Check size={13} /> : <Copy size={13} />}</button><button type="button" className={message.feedback === "up" ? "active" : ""} onClick={() => void feedback(message, "up")} aria-label="Helpful response"><ThumbsUp size={13} /></button><button type="button" className={message.feedback === "down" ? "active" : ""} onClick={() => void feedback(message, "down")} aria-label="Unhelpful response"><ThumbsDown size={13} /></button></div>}</div>)}
      {messages.length === 1 && !loading && <div className="cx-ai-quick-prompts"><span>Try asking</span>{prompts.map((prompt) => <button key={prompt} type="button" onClick={() => void sendMessage(prompt)}>{prompt}<ChevronRight size={13} /></button>)}</div>}
      {loading && <div className="cx-ai-message cx-ai-message-assistant"><div className="cx-ai-bubble cx-ai-thinking"><span /><span /><span /></div></div>}
    </div>
    <form className="cx-ai-composer" onSubmit={submit}><div className="cx-ai-input-wrap"><MessageCircle size={16} aria-hidden="true" /><input ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask about movies or showtimes…" aria-label="Message CineX Assistant" maxLength={500} disabled={loading} /><span className="cx-ai-char-count">{input.length}/500</span></div><button className="cx-ai-send-btn" type="submit" disabled={!input.trim() || loading} aria-label="Send message"><Send size={16} /></button></form>
  </aside>;
}
