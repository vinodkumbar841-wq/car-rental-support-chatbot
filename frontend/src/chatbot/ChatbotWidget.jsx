import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Minimize2,
  Maximize2,
  Send,
  Paperclip,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Trash2,
  Headphones,
  Star,
  CheckCheck,
  AlertTriangle,
  History,
  ShieldCheck,
  CarFront,
  Calendar,
  CreditCard,
  HelpCircle,
  Sparkles,
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  Zap,
  FileText,
  Download,
  SlidersHorizontal,
  MessageCircleQuestion,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import RobotMascot from '../components/RobotMascot';
import BookingModal from '../components/BookingModal';
import RazorpayCheckoutModal from '../components/RazorpayCheckoutModal';

const QUESTION_BANK = {
  'Fleet & Prices': [
    'Show available SUVs',
    'What are the cheapest cars available?',
    'Show available electric cars',
    'Show luxury cars',
    'Show 7-seater or 8-seater family vans',
    'Compare Tesla Model 3 and BMW 530i',
  ],
  'Booking & Pay': [
    'How to Book?',
    'Can I pay via Razorpay or UPI?',
    'How can I modify or extend my booking?',
    'How do I download my booking invoice or PDF receipt?',
    'Check my booking status',
  ],
  Policies: [
    'What documents are required to rent a car?',
    'What is the minimum age to rent a vehicle?',
    'What is the cancellation and refund policy?',
    'What is the security deposit policy?',
    'Is insurance and roadside assistance included?',
    'What fuel and EV charging policy do you follow?',
    'What are the late return charges and grace period?',
    'Are there any mileage or kilometer limits?',
  ],
  Support: [
    'Can I add an additional driver to my booking?',
    'Where are pickup and drop-off locations available?',
    'What should I do in case of a breakdown or accident?',
    'How can a car dealer partner with the platform?',
  ],
};

const LANGUAGES = [
  { code: 'en', label: 'EN' },
  { code: 'es', label: 'ES' },
  { code: 'fr', label: 'FR' },
  { code: 'de', label: 'DE' },
  { code: 'hi', label: 'HI' },
  { code: 'ar', label: 'AR' },
];

function renderInlineFormatting(text) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx} className="font-bold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="px-1 py-0.5 rounded bg-black/10 font-mono text-[10.5px]">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx} className="italic">{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedChatText({ text }) {
  if (!text) return null;
  const lines = String(text).split('\n');
  return (
    <div className="space-y-1 leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('• ') || trimmed.startsWith('- ')) {
          return (
            <div key={i} className="flex items-start gap-1.5 pl-0.5">
              <span className="text-[#1D63FF] font-bold mt-[1px]">•</span>
              <span>{renderInlineFormatting(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export function ChatAssistantCard({
  embedded = false,
  onClose,
  maximized = false,
  onToggleMaximize,
  onUnreadIncrement,
  externalTriggerCount = 0,
}) {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [config, setConfig] = useState({ name: 'Car Rental Assistant', aiConfigured: true, quickReplies: [] });
  const [input, setInput] = useState('');
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const [language, setLanguage] = useState('en');
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [listening, setListening] = useState(false);
  const [showCsat, setShowCsat] = useState(false);
  const [csatRating, setCsatRating] = useState(5);
  const [csatComment, setCsatComment] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [pastSessions, setPastSessions] = useState([]);
  const [bookingVehicle, setBookingVehicle] = useState(null);
  const [payBooking, setPayBooking] = useState(null);
  const [dismissNotice, setDismissNotice] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [likedMap, setLikedMap] = useState({});
  const [showQuestionsDrawer, setShowQuestionsDrawer] = useState(false);
  const [questionTab, setQuestionTab] = useState('Fleet & Prices');
  const [showQuickFinder, setShowQuickFinder] = useState(false);
  const [finderCategory, setFinderCategory] = useState('All');
  const [finderBudget, setFinderBudget] = useState('6000');

  const chatScrollRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (chatScrollRef.current && messages.length > 1) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const initSession = async (existingSessionId = null) => {
    try {
      const savedId = existingSessionId || sessionStorage.getItem('chat_session_id');
      const guestToken = sessionStorage.getItem('chat_guest_token') || '';
      const { data } = await api.post('/chat/sessions', {
        sessionId: savedId || undefined,
        guestToken: guestToken || undefined,
        language,
      });
      setSession(data.session);
      setMessages(data.messages || []);
      if (data.chatbotConfig) setConfig(data.chatbotConfig);
      sessionStorage.setItem('chat_session_id', data.session.sessionId);
      if (data.guestToken) sessionStorage.setItem('chat_guest_token', data.guestToken);
    } catch (_) {}
  };

  useEffect(() => {
    initSession();
  }, [externalTriggerCount]);

  useEffect(() => {
    if (!socket || !session?.sessionId) return undefined;
    const guestToken = sessionStorage.getItem('chat_guest_token') || '';
    socket.emit('join_session', { sessionId: session.sessionId, guestToken });

    const onNewMessage = (msg) => {
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      if (msg.senderRole !== 'customer' && msg.senderRole !== 'guest') {
        onUnreadIncrement?.();
      }
      if (ttsEnabled && ['bot', 'admin', 'dealer'].includes(msg.senderRole) && window.speechSynthesis) {
        const utter = new SpeechSynthesisUtterance(msg.message.replace(/[*`]/g, ''));
        utter.lang = language;
        window.speechSynthesis.speak(utter);
      }
    };

    const onAgentJoined = () => setSession((prev) => (prev ? { ...prev, status: 'agent_active' } : prev));
    const onClosed = () => setSession((prev) => (prev ? { ...prev, status: 'closed' } : prev));

    socket.on('new_message', onNewMessage);
    socket.on('agent_joined', onAgentJoined);
    socket.on('session_closed', onClosed);

    return () => {
      socket.off('new_message', onNewMessage);
      socket.off('agent_joined', onAgentJoined);
      socket.off('session_closed', onClosed);
    };
  }, [socket, session?.sessionId, ttsEnabled, language, onUnreadIncrement]);

  const sendMessage = async (textOverride = null) => {
    const textToSend = textOverride ?? input;
    if ((!textToSend.trim() && files.length === 0) || !session || sending) return;

    setSending(true);
    if (!textOverride) setInput('');

    try {
      const fd = new FormData();
      fd.append('sessionId', session.sessionId);
      fd.append('message', textToSend.trim());
      fd.append('language', language);
      const guestToken = sessionStorage.getItem('chat_guest_token') || '';
      if (guestToken) fd.append('guestToken', guestToken);
      files.forEach((f) => fd.append('attachments', f));
      setFiles([]);

      const { data } = await api.post('/chat/message', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSession(data.session);
      setMessages((prev) => {
        const next = [...prev];
        if (data.userMessage && !next.some((m) => m._id === data.userMessage._id)) next.push(data.userMessage);
        if (data.botMessage && !next.some((m) => m._id === data.botMessage._id)) next.push(data.botMessage);
        return next;
      });
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          _id: `err-${Date.now()}`,
          senderRole: 'system',
          message: err.response?.data?.message || 'Unable to send message right now.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      setInput((prev) => `${prev} ${transcript}`.trim());
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const handleEscalate = async () => {
    if (!session) return;
    try {
      const { data } = await api.post('/chat/escalate', {
        sessionId: session.sessionId,
        guestToken: sessionStorage.getItem('chat_guest_token') || '',
        reason: 'Customer requested human support agent via chat button',
      });
      setSession(data.session);
      if (data.messageObj) setMessages((prev) => [...prev, data.messageObj]);
    } catch (_) {}
  };

  const handleClear = async () => {
    if (!session) return;
    const { data } = await api.delete(`/chat/sessions/${session.sessionId}`, {
      data: { guestToken: sessionStorage.getItem('chat_guest_token') || '' },
    });
    setMessages(data.messages || []);
  };

  const handleLoadHistory = async () => {
    if (!user) return;
    const { data } = await api.get('/chat/sessions');
    setPastSessions(data.sessions || []);
    setShowHistory((s) => !s);
  };

  const handleCopy = (id, text) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleReaction = async (messageId, vote) => {
    setLikedMap((prev) => ({ ...prev, [messageId]: vote }));
    if (user && messageId && !String(messageId).startsWith('err-')) {
      api.post(`/chat/messages/${messageId}/react`, { emoji: vote === 'up' ? '👍' : '👎' }).catch(() => {});
    }
  };

  const handleExportTranscript = () => {
    const lines = messages.map(
      (m) => `[${new Date(m.timestamp || Date.now()).toLocaleString()}] ${String(m.senderRole).toUpperCase()}: ${m.message}`
    );
    const blob = new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat-transcript-${session?.sessionId || 'support'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleQuickFinderSearch = () => {
    const catPart = finderCategory === 'All' ? 'cars' : `${finderCategory} cars`;
    const prompt = `Show available ${catPart} under ₹${finderBudget}/day`;
    setShowQuickFinder(false);
    sendMessage(prompt);
  };

  const quickButtons = [
    { label: 'Check Car Availability', icon: CarFront },
    { label: 'Cheapest cars', icon: Zap },
    { label: 'Payment Info', icon: CreditCard },
    { label: 'FAQs', icon: HelpCircle },
  ];

  const latestBotIndex = messages.reduce((acc, m, idx) => (m.senderRole === 'bot' ? idx : acc), -1);

  return (
    <>
      <div
        className={`bg-white text-slate-800 rounded-2xl shadow-2xl border border-indigo-200/70 flex flex-col overflow-hidden ${
          embedded ? 'w-full h-[495px]' : 'w-full h-full'
        }`}
      >
        <div className="dash-rainbow-strip shrink-0" />
        {/* Executive Gemini AI Chat Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#071845] via-[#133898] to-[#1D63FF] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <RobotMascot size={40} />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#133898] animate-pulse" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-sm truncate flex items-center gap-1.5">
                <span>{config.name || 'Car Rental Assistant'}</span>
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              </p>
              <p className="text-[11px] text-cyan-200/95 truncate">
                {session?.status === 'agent_active'
                  ? 'Live Agent Connected'
                  : session?.status === 'escalated'
                  ? 'Escalated • Agent Notified'
                  : 'Gemini AI • Instant Sub-Second Help'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Language"
              className="px-1.5 py-0.5 rounded-md bg-white/15 text-[10px] text-white border border-white/20"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="text-slate-900">
                  {l.label}
                </option>
              ))}
            </select>
            <button type="button" onClick={() => setTtsEnabled((t) => !t)} className="p-1 rounded-lg hover:bg-white/15" title="Voice Output">
              {ttsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            {user && (
              <button type="button" onClick={handleLoadHistory} className="p-1 rounded-lg hover:bg-white/15" title="History">
                <History className="w-3.5 h-3.5" />
              </button>
            )}
            <button type="button" onClick={handleExportTranscript} className="p-1 rounded-lg hover:bg-white/15" title="Download Transcript">
              <Download className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={handleClear} className="p-1 rounded-lg hover:bg-white/15" title="Clear Chat">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            {!embedded && onToggleMaximize && (
              <button type="button" onClick={onToggleMaximize} className="p-1 rounded-lg hover:bg-white/15 hidden sm:block">
                {maximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
            )}
            {onClose && (
              <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/15" aria-label="Close chat">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {!config.aiConfigured && !dismissNotice && (
          <div className="px-3 py-1 bg-amber-50 border-b border-amber-200 text-[10px] text-amber-800 flex items-center justify-between gap-1.5 shrink-0">
            <span className="flex items-center gap-1.5 truncate">
              <AlertTriangle className="w-3 h-3 shrink-0 text-amber-600" />
              <span className="truncate">Gemini API key not set in backend/.env (Human handoff active)</span>
            </span>
            <button type="button" onClick={() => setDismissNotice(true)} className="text-amber-700 hover:text-amber-900 font-bold">
              ×
            </button>
          </div>
        )}

        {showHistory && (
          <div className="p-2.5 border-b border-slate-200 bg-slate-50 max-h-28 overflow-y-auto space-y-1 text-xs shrink-0">
            <p className="text-[10px] font-semibold text-[#1D63FF] uppercase">Saved Sessions</p>
            {pastSessions.map((ps) => (
              <button
                key={ps._id}
                type="button"
                onClick={() => {
                  initSession(ps.sessionId);
                  setShowHistory(false);
                }}
                className="w-full text-left p-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#1D63FF] flex justify-between"
              >
                <span className="truncate">{ps.conversationSummary || ps.sessionId}</span>
                <span className="text-[#1D63FF] ml-2">{ps.status}</span>
              </button>
            ))}
          </div>
        )}

        {/* Messages Body */}
        <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3.5 bg-gradient-to-b from-[#F5F8FF] to-[#EEF4FF] text-xs min-h-[150px]">
          {messages.map((m, idx) => {
            const isUser = m.senderRole === 'customer' || m.senderRole === 'guest';
            const isBot = m.senderRole === 'bot';
            const isLatestBot = idx === latestBotIndex;
            const responseTimeSec = m.metadata?.responseTimeMs != null ? (m.metadata.responseTimeMs / 1000).toFixed(2) : null;

            return (
              <div key={m._id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                <div className={`flex items-start gap-2 max-w-[94%] ${isUser ? 'flex-row-reverse' : ''}`}>
                  {!isUser && <RobotMascot size={26} className="shrink-0 mt-0.5" />}
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 space-y-2.5 shadow-sm ${
                      isUser
                        ? 'bg-gradient-to-br from-[#2575FC] to-[#1D63FF] text-white rounded-br-sm'
                        : m.messageType === 'emergency'
                        ? 'bg-rose-50 border border-rose-200 text-rose-900'
                        : 'bg-white border border-indigo-100/90 text-slate-800 rounded-tl-sm'
                    }`}
                  >
                    <FormattedChatText text={m.message} />

                    {m.attachments?.length > 0 && (
                      <div className="space-y-1 pt-1">
                        {m.attachments.map((att) =>
                          att.mimeType?.startsWith('image/') ? (
                            <img key={att.filename} src={att.url} alt={att.originalName} className="rounded-xl max-h-32 object-cover" />
                          ) : (
                            <a key={att.filename} href={att.url} target="_blank" rel="noreferrer" className="block underline text-[11px]">
                              📎 {att.originalName}
                            </a>
                          )
                        )}
                      </div>
                    )}

                    {/* Interactive Vehicle Cards */}
                    {m.metadata?.vehicles?.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {m.metadata.vehicles.map((v) => (
                          <div key={v.id} className="rounded-xl bg-gradient-to-br from-blue-50/90 to-indigo-50/70 border border-blue-200/80 overflow-hidden shadow-sm">
                            {v.image && (
                              <img src={v.image} alt={v.vehicleName} className="w-full h-24 object-cover" />
                            )}
                            <div className="p-2.5 space-y-1.5">
                              <div className="flex justify-between items-center gap-2">
                                <span className="font-bold text-[#0E46C7] truncate">{v.vehicleName}</span>
                                <span className="px-2 py-0.5 rounded-full bg-amber-300/90 text-slate-950 font-bold text-[10px] shrink-0">
                                  ₹{v.pricePerDay}/day
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600">
                                {v.category} · {v.fuelType} · {v.transmission} · {v.seats} seats · {v.location}
                              </p>
                              {v.estimatedTotal && (
                                <p className="text-[11px] font-semibold text-emerald-700">
                                  {v.days}-day quote: ₹{v.estimatedTotal}
                                </p>
                              )}
                              <button type="button" onClick={() => setBookingVehicle({ ...v, _id: v.id })} className="w-full py-1.5 rounded-lg btn-royal text-[11px]">
                                Book Now
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Interactive Booking Status Card */}
                    {m.metadata?.booking && (
                      <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-50/90 to-cyan-50/80 border border-emerald-200 space-y-1 text-[11px]">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-emerald-800">{m.metadata.booking.bookingId}</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-bold uppercase">
                            {m.metadata.booking.bookingStatus}
                          </span>
                        </div>
                        <p className="font-semibold text-slate-800">{m.metadata.booking.vehicleName}</p>
                        <p className="text-slate-600">
                          {m.metadata.booking.pickupLocation} → {m.metadata.booking.dropLocation}
                        </p>
                        <p className="font-semibold text-[#1D63FF]">
                          Total: ₹{m.metadata.booking.totalPrice} · Payment: {String(m.metadata.booking.paymentStatus || '').toUpperCase()}
                        </p>
                        {user && m.metadata.booking.paymentStatus !== 'paid' && (
                          <button
                            type="button"
                            onClick={() => setPayBooking({ ...m.metadata.booking, _id: m.metadata.booking.bookingId })}
                            className="w-full mt-1 py-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold flex items-center justify-center gap-1"
                          >
                            <CreditCard className="w-3 h-3" /> Pay Now (Razorpay)
                          </button>
                        )}
                      </div>
                    )}

                    {/* Interactive Policy / FAQ Cards */}
                    {m.metadata?.policies?.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        {m.metadata.policies.slice(0, 3).map((pol, pIdx) => (
                          <div key={pIdx} className="p-2 rounded-xl bg-violet-50/80 border border-violet-200/80 text-[11px] space-y-0.5">
                            <div className="flex items-center gap-1 font-bold text-violet-800">
                              <FileText className="w-3 h-3 shrink-0" />
                              <span>{pol.title}</span>
                            </div>
                            <p className="text-slate-600 leading-snug">{pol.content}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Meta Row: Timestamp, Response Speed, Copy & Helpful Feedback */}
                <div className="flex items-center gap-2 mt-1 px-8 text-[10px] text-slate-400">
                  <span>{new Date(m.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {isUser && <CheckCheck className="w-3 h-3 text-[#1D63FF]" />}
                  {isBot && responseTimeSec && (
                    <span className="inline-flex items-center gap-0.5 text-emerald-600 font-semibold">
                      <Zap className="w-2.5 h-2.5" /> {responseTimeSec}s
                    </span>
                  )}
                  {isBot && (
                    <div className="flex items-center gap-1 ml-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(m._id, m.message)}
                        className="p-0.5 rounded hover:text-[#1D63FF] transition"
                        title="Copy reply"
                      >
                        {copiedId === m._id ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReaction(m._id, 'up')}
                        className={`p-0.5 rounded transition ${likedMap[m._id] === 'up' ? 'text-emerald-600' : 'hover:text-emerald-600'}`}
                        title="Helpful"
                      >
                        <ThumbsUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReaction(m._id, 'down')}
                        className={`p-0.5 rounded transition ${likedMap[m._id] === 'down' ? 'text-rose-500' : 'hover:text-rose-500'}`}
                        title="Needs improvement"
                      >
                        <ThumbsDown className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Contextual Smart Follow-Up Chips below latest bot message */}
                {isLatestBot && m.metadata?.quickReplies?.length > 0 && !sending && (
                  <div className="flex flex-wrap gap-1.5 mt-2 pl-8">
                    {m.metadata.quickReplies.slice(0, 3).map((qr) => (
                      <button
                        key={qr}
                        type="button"
                        onClick={() => sendMessage(qr)}
                        className="px-2.5 py-1 rounded-full bg-white hover:bg-blue-50 border border-indigo-200 hover:border-[#1D63FF] text-[10.5px] font-semibold text-[#1D63FF] shadow-sm transition"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {messages.length <= 1 && !sending && (
            <div className="p-3 rounded-2xl bg-white/90 border border-indigo-100 space-y-2 shadow-sm">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#1D63FF] flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" /> Popular Questions to Ask
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(config.suggestedQuestions?.length ? config.suggestedQuestions.slice(0, 6) : QUESTION_BANK['Fleet & Prices'].slice(0, 4)).map((sq) => (
                  <button
                    key={sq}
                    type="button"
                    onClick={() => sendMessage(sq)}
                    className="px-2.5 py-1 rounded-full bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 border border-indigo-200/80 text-[10.5px] font-medium text-slate-700 transition text-left"
                  >
                    {sq}
                  </button>
                ))}
              </div>
            </div>
          )}

          {sending && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white border border-indigo-100 w-fit ml-8 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1D63FF] animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-bounce [animation-delay:0.12s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce [animation-delay:0.24s]" />
              <span className="text-[10px] text-slate-500 font-medium">Thinking...</span>
            </div>
          )}
        </div>

        {/* Expandable Question Bank Drawer */}
        {showQuestionsDrawer && (
          <div className="p-2.5 bg-gradient-to-b from-indigo-50/90 to-white border-t border-indigo-100 space-y-2 text-[11px] shrink-0 max-h-44 overflow-y-auto">
            <div className="flex items-center justify-between gap-1">
              <div className="flex flex-wrap gap-1">
                {Object.keys(QUESTION_BANK).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setQuestionTab(tab)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition ${
                      questionTab === tab ? 'btn-royal text-white' : 'bg-white border border-indigo-200 text-slate-600'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setShowQuestionsDrawer(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUESTION_BANK[questionTab].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setShowQuestionsDrawer(false);
                    sendMessage(q);
                  }}
                  className="px-2.5 py-1 rounded-xl bg-white hover:bg-blue-50 border border-indigo-200/80 text-left text-[10.5px] font-medium text-slate-700 shadow-sm transition"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Inline Quick Car Finder */}
        {showQuickFinder && (
          <div className="p-2.5 bg-gradient-to-r from-blue-50 to-cyan-50 border-t border-blue-200 space-y-2 text-[11px] shrink-0">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#0E46C7]">Quick Car Finder (₹/day)</span>
              <button type="button" onClick={() => setShowQuickFinder(false)} className="text-slate-500">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex gap-1.5">
              <select value={finderCategory} onChange={(e) => setFinderCategory(e.target.value)} className="flex-1 px-2 py-1 rounded-lg border border-blue-200 bg-white text-[11px]">
                {['All', 'SUV', 'Sedan', 'Luxury', 'Electric', 'Sports', 'Van', 'Compact'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select value={finderBudget} onChange={(e) => setFinderBudget(e.target.value)} className="flex-1 px-2 py-1 rounded-lg border border-blue-200 bg-white text-[11px]">
                {['3000', '5000', '8000', '12000', '16000'].map((amt) => (
                  <option key={amt} value={amt}>Max ₹{amt}/d</option>
                ))}
              </select>
              <button type="button" onClick={handleQuickFinderSearch} className="px-3 py-1 rounded-lg btn-royal text-[11px] font-semibold">
                Find
              </button>
            </div>
          </div>
        )}

        {/* 2x2 Pill Quick Action Grid */}
        <div className="px-3.5 py-2 bg-white border-t border-slate-100 grid grid-cols-2 gap-1.5 shrink-0">
          {quickButtons.map((qb) => (
            <button
              key={qb.label}
              type="button"
              onClick={() => sendMessage(qb.label)}
              className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-full border border-indigo-100 bg-gradient-to-r from-slate-50 to-blue-50/50 hover:from-blue-50 hover:to-indigo-50 hover:border-blue-300 text-[11px] font-medium text-slate-700 transition shadow-sm"
            >
              <qb.icon className="w-3.5 h-3.5 text-[#1D63FF] shrink-0" />
              <span className="truncate">{qb.label}</span>
            </button>
          ))}
        </div>

        {/* Smart Toolbar: More Questions · Quick Finder · Human Agent · Rate */}
        <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-500 shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setShowQuestionsDrawer((s) => !s);
                setShowQuickFinder(false);
              }}
              className="flex items-center gap-1 text-violet-600 font-semibold hover:underline"
            >
              <MessageCircleQuestion className="w-3 h-3" /> More Questions
            </button>
            <button
              type="button"
              onClick={() => {
                setShowQuickFinder((s) => !s);
                setShowQuestionsDrawer(false);
              }}
              className="flex items-center gap-1 text-emerald-600 font-semibold hover:underline"
            >
              <SlidersHorizontal className="w-3 h-3" /> Quick Finder
            </button>
          </div>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={handleEscalate} className="flex items-center gap-1 text-[#1D63FF] font-medium hover:underline">
              <Headphones className="w-3 h-3" /> Human
            </button>
            <button type="button" onClick={() => setShowCsat((s) => !s)} className="flex items-center gap-1 text-amber-600 font-medium hover:underline">
              <Star className="w-3 h-3" /> Rate
            </button>
          </div>
        </div>

        {showCsat && (
          <div className="p-2.5 bg-blue-50 border-t border-blue-100 space-y-1.5 text-xs shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-slate-700 font-medium">Rate support:</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setCsatRating(n)}>
                    <Star className={`w-4 h-4 ${n <= csatRating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'}`} />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-1.5">
              <input
                value={csatComment}
                onChange={(e) => setCsatComment(e.target.value)}
                placeholder="Optional comment..."
                className="flex-1 px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  await api.post('/chat/feedback', {
                    sessionId: session.sessionId,
                    guestToken: sessionStorage.getItem('chat_guest_token') || '',
                    rating: csatRating,
                    comment: csatComment,
                  });
                  setShowCsat(false);
                  setCsatComment('');
                }}
                className="px-3 py-1 rounded-lg btn-royal text-xs"
              >
                Submit
              </button>
            </div>
          </div>
        )}

        {files.length > 0 && (
          <div className="px-3 py-1.5 bg-blue-50/70 border-t border-blue-100 flex flex-wrap items-center gap-1.5 text-[10px]">
            {files.map((f, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-blue-200 text-slate-700">
                <span className="truncate max-w-[120px]">{f.name}</span>
                <button type="button" onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))} className="text-rose-500 font-bold">
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="px-3 py-2 bg-white border-t border-slate-200 flex items-center gap-1.5 shrink-0"
        >
          <label className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer text-slate-400" title="Attach image or document">
            <Paperclip className="w-4 h-4" />
            <input type="file" multiple className="hidden" onChange={(e) => setFiles(Array.from(e.target.files || []))} />
          </label>
          <button
            type="button"
            onClick={toggleVoiceInput}
            className={`p-1.5 rounded-lg hover:bg-slate-100 ${listening ? 'text-rose-500 animate-pulse' : 'text-slate-400'}`}
            title="Voice Input"
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={files.length ? `${files.length} file(s) attached...` : 'Ask about cars, pricing, bookings...'}
            className="flex-1 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          <button type="submit" disabled={sending} className="p-2 rounded-xl btn-royal disabled:opacity-50" aria-label="Send message">
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="py-1.5 bg-slate-50 border-t border-slate-100 text-center text-[10px] text-slate-400 flex items-center justify-center gap-1 shrink-0">
          <ShieldCheck className="w-3 h-3 text-[#1D63FF]" />
          <span>Powered by Google Gemini · Real-time DB Verified</span>
        </div>
      </div>

      {bookingVehicle && <BookingModal vehicle={bookingVehicle} onClose={() => setBookingVehicle(null)} />}
      {payBooking && (
        <RazorpayCheckoutModal
          booking={payBooking}
          onClose={() => setPayBooking(null)}
          onPaid={(verifyData) => {
            if (verifyData?.booking) {
              setMessages((prev) => [
                ...prev,
                {
                  _id: `rzp-${Date.now()}`,
                  senderRole: 'bot',
                  message: `Payment verified via Razorpay for **${verifyData.booking.bookingId}**! Your booking is now **CONFIRMED**.`,
                  timestamp: new Date().toISOString(),
                },
              ]);
            }
          }}
        />
      )}
    </>
  );
}

export default function ChatbotWidget({ isOpen, setIsOpen }) {
  const [maximized, setMaximized] = useState(false);
  const [unread, setUnread] = useState(1);

  return (
    <>
      {!isOpen && (
        <motion.button
          type="button"
          onClick={() => {
            setUnread(0);
            setIsOpen(true);
          }}
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.95 }}
          aria-label="Open Car Rental Assistant"
          className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-[#2575FC] via-[#1D63FF] to-[#8B5CF6] p-1 shadow-2xl border-2 border-white/80 flex items-center justify-center"
        >
          <RobotMascot size={44} />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
              {unread}
            </span>
          )}
        </motion.button>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            className={`fixed z-50 ${
              maximized
                ? 'inset-3 sm:inset-6'
                : 'bottom-4 right-4 w-[calc(100vw-2rem)] sm:w-[410px] h-[575px] max-h-[86vh]'
            }`}
          >
            <ChatAssistantCard
              maximized={maximized}
              onToggleMaximize={() => setMaximized((m) => !m)}
              onClose={() => setIsOpen(false)}
              onUnreadIncrement={() => {
                if (!isOpen) setUnread((u) => u + 1);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
