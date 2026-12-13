import React, { useState } from 'react';
import { Loader2, Send, X } from 'lucide-react';
import type { ChatMessage, RankedCompany, ResearchProject } from '../lib/types';

interface ResearchAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  activeProject: ResearchProject | null;
  rankedCompanies: RankedCompany[];
  geminiConfigured: boolean;
  onAskAssistant: (question: string) => Promise<string>;
}

const SUGGESTED_PROMPTS = [
  'Why did the #1 company receive this score?',
  'What information is missing across the top candidates?',
  'Compare the top two companies based on evidence.',
  'How does changing criterion weights affect rankings?',
];

export const ResearchAssistantDrawer: React.FC<ResearchAssistantDrawerProps> = ({
  open,
  onClose,
  activeProject,
  rankedCompanies,
  geminiConfigured,
  onAskAssistant,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Ask me about company scores, missing financial disclosures, risk profiles, or top-two comparisons in your active research project.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const sendQuestion = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const answer = await onAskAssistant(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: answer,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content:
            err instanceof Error
              ? err.message
              : 'Unable to reach the research assistant right now.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside
      aria-label="AI Research Assistant"
      className="fixed right-0 top-0 bottom-0 w-full sm:w-[420px] bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-slate-800 shadow-2xl z-50 flex flex-col"
    >
      <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-semibold text-sm">InvestIQ Research Assistant</h2>
          <div className="text-[11px] text-slate-500 truncate max-w-[260px]">
            {activeProject
              ? `Context: ${activeProject.title} (${rankedCompanies.length} companies)`
              : 'No active project loaded'}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI Research Assistant"
          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {!geminiConfigured && (
        <div className="px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-200">
          Live Gemini API key not detected in Secrets; deterministic session-context explanations remain available for demonstration data.
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendQuestion(q)}
              className="text-left text-[11px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-600 dark:text-slate-300 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`p-3.5 rounded-xl text-xs leading-relaxed whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-blue-600 text-white ml-8'
                  : 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-6'
              }`}
            >
              {m.content}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 p-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Analyzing session evidence...</span>
            </div>
          )}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuestion(input);
        }}
        className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
      >
        <label htmlFor="assistant-input" className="sr-only">
          Ask research assistant
        </label>
        <input
          id="assistant-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about scores, evidence, or risks..."
          className="flex-1 px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send question"
          className="p-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
};
