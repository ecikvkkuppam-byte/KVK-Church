import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, MessageSquare, Send, Upload, X, Copy, Check } from 'lucide-react';
import { LangCode } from '../utils/bilingual.ts';
import { ChatModelMode } from '../utils/aiHelpers.ts';
import { UI_STRINGS } from '../lib/i18n.ts';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  model?: string;
}

interface ImageAnalysisResult {
  summaryEn?: string;
  summaryTa?: string;
  altTextEn?: string;
  altTextTa?: string;
  tags?: string[];
}

interface AiCompanionModalProps {
  lang: LangCode;
}

const MODEL_OPTIONS: Array<{
  mode: ChatModelMode;
  labelEn: string;
  labelTa: string;
  modelName: string;
}> = [
  { mode: 'general', labelEn: 'Balanced (Default)', labelTa: 'பொதுவானது', modelName: 'gemini-4-hydrogen' },
  { mode: 'fast', labelEn: 'Fast Lite', labelTa: 'விரைவு', modelName: 'gemini-3.1-flash-lite' },
  { mode: 'interactive', labelEn: 'Interactive', labelTa: 'உரையாடல்+', modelName: 'gemini-4-neon' },
  { mode: 'reasoning', labelEn: 'Deep Study', labelTa: 'ஆழமான ஆய்வு', modelName: 'gemini-4-carbon' },
];

export function AiCompanionModal({ lang }: AiCompanionModalProps) {
  const t = UI_STRINGS[lang].ai;
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'photo'>('chat');
  const [modelMode, setModelMode] = useState<ChatModelMode>('general');

  // Multi-turn Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: t.chatWelcome },
  ]);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<{ message: string; requiresPaidKey?: boolean } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Image Understanding State
  const [selectedFileUrl, setSelectedFileUrl] = useState<string | null>(null);
  const [selectedMime, setSelectedMime] = useState<string>('image/jpeg');
  const [photoPrompt, setPhotoPrompt] = useState('');
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ImageAnalysisResult | null>(null);
  const [copiedAlt, setCopiedAlt] = useState(false);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].role === 'model') {
        return [{ role: 'model', text: t.chatWelcome }];
      }
      return prev;
    });
  }, [t.chatWelcome]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || chatLoading) return;

    const historySnapshot = [...messages];
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setChatLoading(true);
    setChatError(null);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historySnapshot.map((m) => ({ role: m.role, text: m.text })),
          lang,
          modelMode,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setChatError({
          message: json.error || 'Chat request failed',
          requiresPaidKey: Boolean(json.requiresPaidKey),
        });
        return;
      }
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: json.reply || '', model: json.model },
      ]);
    } catch (err: any) {
      setChatError({ message: err.message || 'Unable to connect to assistant.' });
    } finally {
      setChatLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError(
        lang === 'ta'
          ? 'JPG, PNG அல்லது WebP படத்தைத் தேர்ந்தெடுக்கவும்.'
          : 'Please choose a JPG, PNG, or WebP image.'
      );
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setPhotoError(
        lang === 'ta'
          ? 'படத்தின் அளவு 4MB-க்கு குறைவாக இருக்க வேண்டும்.'
          : 'Image size must be under 4 MB.'
      );
      return;
    }
    setPhotoError(null);
    setAnalysis(null);
    setSelectedMime(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedFileUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const analyzePhoto = async () => {
    if (!selectedFileUrl || photoLoading) return;
    setPhotoLoading(true);
    setPhotoError(null);
    try {
      const res = await fetch('/api/ai/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: selectedFileUrl,
          mimeType: selectedMime,
          prompt: photoPrompt,
          lang,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to analyze image.');
      setAnalysis(json);
    } catch (err: any) {
      setPhotoError(err.message || 'Unable to analyze this image.');
    } finally {
      setPhotoLoading(false);
    }
  };

  const copyAltText = async () => {
    if (!analysis) return;
    const text = `EN: ${analysis.altTextEn || ''}\nTA: ${analysis.altTextTa || ''}`;
    await navigator.clipboard.writeText(text);
    setCopiedAlt(true);
    setTimeout(() => setCopiedAlt(false), 2000);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.openAssistant}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#17365D] text-white text-sm font-semibold shadow-lg hover:bg-[#102644] transition-colors border border-[#C8A45D]/50 min-h-[44px] cursor-pointer"
      >
        <MessageSquare className="w-4 h-4 text-[#C8A45D]" aria-hidden="true" />
        <span className="whitespace-nowrap">{t.openAssistant}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#202938]/50 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.title}
        >
          <div className="bg-[#FFFFFF] w-full sm:max-w-xl h-[88vh] sm:h-[680px] rounded-t-2xl sm:rounded-2xl border border-[#E5E7EB] shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-[#17365D] text-white flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold">{t.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={lang === 'ta' ? 'மூடு' : 'Close'}
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Segmented Mode Tabs + Model Selector */}
            <div className="px-5 py-2.5 bg-[#FAF9F6] border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('chat')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors min-h-[36px] cursor-pointer ${
                    activeTab === 'chat'
                      ? 'bg-[#17365D] text-white'
                      : 'text-[#6B7280] hover:text-[#202938]'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  {t.chatTab}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('photo')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors min-h-[36px] cursor-pointer ${
                    activeTab === 'photo'
                      ? 'bg-[#17365D] text-white'
                      : 'text-[#6B7280] hover:text-[#202938]'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  {t.photoTab}
                </button>
              </div>

              {activeTab === 'chat' && (
                <select
                  aria-label={lang === 'ta' ? 'மாதிரி தேர்வு' : 'Select AI model'}
                  value={modelMode}
                  onChange={(e) => setModelMode(e.target.value as ChatModelMode)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-xs font-medium text-[#17365D]"
                >
                  {MODEL_OPTIONS.map((opt) => (
                    <option key={opt.mode} value={opt.mode}>
                      {lang === 'ta' ? opt.labelTa : opt.labelEn}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Chat Panel */}
            {activeTab === 'chat' ? (
              <>
                <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAF9F6]">
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                          m.role === 'user'
                            ? 'bg-[#17365D] text-white'
                            : 'bg-[#FFFFFF] text-[#202938] border border-[#E5E7EB]'
                        }`}
                      >
                        {m.text}
                        {m.role === 'model' && m.model && (
                          <div className="mt-1.5 text-[10px] text-[#6B7280] font-mono">
                            {m.model}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl px-4 py-2.5 text-xs text-[#6B7280]">
                        {lang === 'ta' ? 'பதில் தயாராகிறது...' : 'Preparing response...'}
                      </div>
                    </div>
                  )}
                  {chatError && (
                    <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700 space-y-1">
                      <p>{chatError.message}</p>
                      {chatError.requiresPaidKey && modelMode !== 'general' && (
                        <button
                          type="button"
                          onClick={() => {
                            setModelMode('general');
                            setChatError(null);
                          }}
                          className="font-semibold text-[#17365D] underline cursor-pointer"
                        >
                          {lang === 'ta'
                            ? 'Balanced (gemini-4-hydrogen) மாதிரிக்கு மாறவும்'
                            : 'Switch back to Balanced (gemini-4-hydrogen)'}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Quick Starter Prompts */}
                {messages.length <= 2 && (
                  <div className="px-5 py-2 bg-[#FFFFFF] border-t border-[#E5E7EB] flex flex-wrap gap-1.5">
                    {t.quickPrompts.map((qp, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => sendMessage(qp)}
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-[#FAF9F6] border border-[#E5E7EB] text-[#17365D] hover:border-[#C8A45D] transition-colors cursor-pointer text-left"
                      >
                        {qp}
                      </button>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendMessage(input);
                  }}
                  className="p-4 bg-[#FFFFFF] border-t border-[#E5E7EB] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={t.chatPlaceholder}
                    aria-label={t.chatPlaceholder}
                    className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D] min-h-[44px]"
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !input.trim()}
                    aria-label={t.send}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] disabled:opacity-50 min-h-[44px] cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">{t.send}</span>
                  </button>
                </form>
              </>
            ) : (
              /* Image Understanding Panel */
              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAF9F6]">
                <p className="text-sm text-[#6B7280] leading-relaxed">{t.photoEmptyHint}</p>

                <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-4 space-y-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#17365D] text-[#17365D] text-sm font-semibold hover:bg-[#17365D]/5 cursor-pointer min-h-[44px]">
                    <Upload className="w-4 h-4" />
                    <span>{t.uploadPhoto}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>

                  {selectedFileUrl && (
                    <div className="space-y-3">
                      <img
                        src={selectedFileUrl}
                        alt="Uploaded preview"
                        className="w-full max-h-52 object-contain rounded-lg border border-[#E5E7EB] bg-[#FAF9F6]"
                      />
                      <div>
                        <label
                          htmlFor="ai-photo-prompt"
                          className="block text-xs font-medium text-[#202938] mb-1"
                        >
                          {t.photoPromptLabel}
                        </label>
                        <input
                          id="ai-photo-prompt"
                          type="text"
                          value={photoPrompt}
                          onChange={(e) => setPhotoPrompt(e.target.value)}
                          placeholder={t.photoPromptPlaceholder}
                          className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={analyzePhoto}
                        disabled={photoLoading}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] disabled:opacity-50 min-h-[44px] cursor-pointer"
                      >
                        {photoLoading ? t.analyzing : t.analyzeButton}
                      </button>
                    </div>
                  )}

                  {photoError && (
                    <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                      {photoError}
                    </div>
                  )}
                </div>

                {analysis && (
                  <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-4 space-y-4">
                    <div>
                      <h3 className="text-xs font-semibold text-[#17365D] mb-1">
                        {t.tamilSummary}
                      </h3>
                      <p className="text-sm text-[#202938] leading-relaxed">
                        {analysis.summaryTa}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#E5E7EB]">
                      <h3 className="text-xs font-semibold text-[#17365D] mb-1">
                        {t.englishSummary}
                      </h3>
                      <p className="text-sm text-[#202938] leading-relaxed">
                        {analysis.summaryEn}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-[#E5E7EB] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-[#6B7280]">{t.altTextTitle}</h3>
                        <button
                          type="button"
                          onClick={copyAltText}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#17365D] hover:underline cursor-pointer"
                        >
                          {copiedAlt ? (
                            <Check className="w-3.5 h-3.5 text-[#287D54]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedAlt ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <p className="text-xs text-[#202938]">TA: {analysis.altTextTa}</p>
                      <p className="text-xs text-[#202938]">EN: {analysis.altTextEn}</p>
                    </div>
                    {analysis.tags && analysis.tags.length > 0 && (
                      <div className="pt-2 border-t border-[#E5E7EB] text-xs text-[#6B7280]">
                        {analysis.tags.join(' · ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
