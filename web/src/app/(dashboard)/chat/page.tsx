'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { useApp } from '@/context/AppContext';
import { classifyBP } from '@/lib/bpUtils';
import type { Reading } from '@/lib/store';

interface Message {
  id: number;
  role: 'user' | 'ai';
  text: string;
  timestamp: string; // ISO string — safe for SSR
}

const SUGGESTIONS = [
  "What's my weekly average?",
  "Show my highest readings",
  "How am I doing this month?",
  "Give me health tips",
  "Am I improving?",
  "What causes high blood pressure?",
];

const avg = (arr: number[]) => arr.length ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : 0;

function generateAIResponse(message: string, readings: Reading[]): string {
  const msg = message.toLowerCase();

  if (readings.length === 0) {
    return `📊 You don't have any readings recorded yet. Add your first blood pressure reading to unlock personalised insights!\n\n👉 Go to **Add Reading** to get started.\n\n⚕️ *I provide informational insights based on your data. Not a substitute for medical advice.*`;
  }

  const all = [...readings].sort((a, b) => `${a.date}T${a.time}` < `${b.date}T${b.time}` ? -1 : 1);
  const recentSys = avg(all.slice(-7).map(r => r.systolic));
  const recentDia = avg(all.slice(-7).map(r => r.diastolic));
  const monthSys  = avg(all.slice(-30).map(r => r.systolic));
  const highest   = all.reduce((max, r) => r.systolic > max.systolic ? r : max, all[0]);
  const lowest    = all.reduce((min, r) => r.systolic < min.systolic ? r : min, all[0]);
  const last      = all[all.length - 1];
  const cls       = classifyBP(last.systolic, last.diastolic);

  if (msg.includes('highest') || msg.includes('maximum') || msg.includes('worst')) {
    return `📊 Your highest recorded reading was **${highest.systolic}/${highest.diastolic} mmHg** on ${highest.date}. That was classified as ${classifyBP(highest.systolic, highest.diastolic).label}. Compared to your recent average of ${recentSys}/${recentDia} mmHg — keep tracking!\n\n💡 *This information is for reference only. Always consult your doctor for medical guidance.*`;
  }

  if (msg.includes('lowest') || msg.includes('minimum') || msg.includes('best')) {
    return `📊 Your lowest recorded reading was **${lowest.systolic}/${lowest.diastolic} mmHg** on ${lowest.date}. That is in the ${classifyBP(lowest.systolic, lowest.diastolic).label} range — excellent!\n\n💡 *Not medical advice.*`;
  }

  if (msg.includes('average') || msg.includes('mean') || msg.includes('weekly')) {
    return `📈 Your **7-day average** is **${recentSys}/${recentDia} mmHg** (${classifyBP(recentSys, recentDia).label}).\n\nYour **30-day average** is **${monthSys}/${avg(all.slice(-30).map(r => r.diastolic))} mmHg**.\n\nYour **all-time average** is **${avg(all.map(r => r.systolic))}/${avg(all.map(r => r.diastolic))} mmHg** over ${all.length} readings.\n\n💡 *Regular monitoring is key. These figures are informational only.*`;
  }

  if (msg.includes('improv') || msg.includes('trend') || msg.includes('better') || msg.includes('worse')) {
    const firstWeek = avg(all.slice(0, 5).map(r => r.systolic));
    const lastWeek  = avg(all.slice(-5).map(r => r.systolic));
    const diff = firstWeek - lastWeek;
    return `📉 **${diff > 0 ? 'Great news!' : 'Keep working at it!'}** Comparing your earliest recorded readings to your most recent, your systolic average has ${diff > 0 ? `decreased by **${diff} mmHg**` : `increased by **${Math.abs(diff)} mmHg**`}.\n\nYour most recent reading (${last.systolic}/${last.diastolic}) is classified as **${cls.label}**.\n\n💡 *Trends are for informational purposes. Consult your doctor for clinical interpretation.*`;
  }

  if (msg.includes('tip') || msg.includes('recommend') || msg.includes('help') || msg.includes('advice') || msg.includes('lifestyle')) {
    return `💡 **Wellness Recommendations:**\n\n1. 🧂 **Reduce sodium** to under 2,300mg/day\n2. 🚶 **Walk 30 minutes daily**\n3. 💧 **Drink 6-8 glasses of water** daily\n4. 😴 **Aim for 7-9 hours of sleep**\n5. 🧘 **Practice stress reduction** — deep breathing for 10 mins daily\n6. 🍌 **Eat potassium-rich foods** (bananas, sweet potatoes)\n\n⚕️ *These are general wellness tips only. Always follow your doctor's recommendations.*`;
  }

  if (msg.includes('last reading') || msg.includes('latest') || msg.includes('current')) {
    return `📊 Your **most recent reading** (${last.date} at ${last.time}):\n\n🔴 Systolic: **${last.systolic} mmHg**\n🔵 Diastolic: **${last.diastolic} mmHg**\n♥ Pulse: **${last.pulse} bpm**\n\nClassification: **${cls.label}**\n${cls.advice}\n\n💡 *${cls.urgency === 'critical' ? '⚠️ Please seek medical attention immediately!' : 'Remember to keep monitoring regularly.'}*`;
  }

  return `🤖 I can help you understand your blood pressure data! Try asking me:\n\n• "What is my weekly average?"\n• "Show my highest readings"\n• "Am I improving over time?"\n• "Give me health tips"\n\n⚕️ *I provide informational insights based on your recorded data. I am not a substitute for professional medical advice.*`;
}

export default function ChatPage() {
  const { readings } = useApp();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: 'ai',
      text: `👋 Hello! I'm your BPVision AI Health Assistant.\n\nI can answer questions about your blood pressure history, provide trend analysis, and offer wellness suggestions based on your data.\n\n⚕️ *Please note: I provide informational insights only — not medical diagnosis or treatment advice. Always consult your healthcare provider.*\n\nWhat would you like to know?`,
      timestamp: '2026-01-01T00:00:00.000Z',
    }
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim()) return;
    const now = new Date().toISOString();
    const userMsg: Message = { id: Date.now(), role: 'user', text, timestamp: now };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setTyping(true);
    await new Promise(r => setTimeout(r, 900 + Math.round(Math.random() * 600)));
    const aiResponse = generateAIResponse(text, readings);
    const aiMsg: Message = { id: Date.now() + 1, role: 'ai', text: aiResponse, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, aiMsg]);
    setTyping(false);
  }, [readings]);

  const formatText = (text: string) => {
    return text.split('\n').map((line, i) => {
      const bold = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
      return <p key={i} style={{ marginBottom: line === '' ? '0.5rem' : '0.2rem' }} dangerouslySetInnerHTML={{ __html: bold }} />;
    });
  };

  return (
    <div className="page-content animate-fade-in-up" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - var(--header-height) - 4rem)' }}>
      <div className="page-header">
        <h1 className="page-title">🤖 AI Chat Assistant</h1>
        <p className="page-subtitle">Ask questions about your blood pressure health — informational only, not medical advice</p>
      </div>

      {/* Suggestions */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {SUGGESTIONS.map(s => (
          <button
            key={s}
            className="badge"
            style={{ cursor: 'pointer', padding: '0.4rem 0.8rem', border: '1px solid var(--color-border)', fontSize: '0.9rem', background: 'var(--color-surface)' }}
            onClick={() => sendMessage(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="card" style={{ flex: 1, overflow: 'auto', padding: '1.5rem', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {messages.map(msg => (
          <div
            key={msg.id}
            style={{
              display: 'flex',
              gap: '0.75rem',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
              alignItems: 'flex-start',
            }}
            className="animate-fade-in"
          >
            <div style={{
              width: '40px', height: '40px', borderRadius: '50%', flexShrink: 0,
              background: msg.role === 'ai' ? 'var(--color-primary-subtle)' : 'var(--color-accent-glow)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem',
            }}>
              {msg.role === 'ai' ? '🤖' : '👤'}
            </div>
            <div style={{
              maxWidth: '75%',
              background: msg.role === 'user' ? 'var(--color-primary-subtle)' : 'var(--color-card)',
              border: `1px solid ${msg.role === 'user' ? 'var(--color-primary-glow)' : 'var(--color-border)'}`,
              borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
              padding: '1rem 1.25rem',
              lineHeight: 1.6,
            }}>
              <div style={{ fontSize: 'var(--font-size-base)' }}>{formatText(msg.text)}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-subtle)', marginTop: '0.5rem', textAlign: msg.role === 'user' ? 'right' : 'left' }}>
                {new Date(msg.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}

        {typing && (
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }} className="animate-fade-in">
            <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--color-primary-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🤖</div>
            <div style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '16px 16px 16px 4px', padding: '1rem 1.25rem', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              {[0, 1, 2].map(i => (
                <span key={i} style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-primary)', display: 'block', animation: `typing 1.2s ${i * 0.2}s ease-in-out infinite` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div style={{ display: 'flex', gap: '1rem' }}>
        <input
          type="text"
          className="form-input"
          placeholder="Ask about your blood pressure, trends, or health tips..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
          style={{ flex: 1, fontSize: 'var(--font-size-base)' }}
        />
        <button
          className="btn btn-primary"
          onClick={() => sendMessage(input)}
          disabled={!input.trim() || typing}
          style={{ minWidth: '60px', height: '56px', fontSize: '1.4rem' }}
        >
          →
        </button>
      </div>

      <p className="text-subtle" style={{ fontSize: '0.85rem', textAlign: 'center', marginTop: '0.75rem' }}>
        ⚕️ AI responses are informational only. Not a substitute for professional medical advice.
      </p>
    </div>
  );
}
