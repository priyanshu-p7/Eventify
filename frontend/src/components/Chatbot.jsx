import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, Loader2, Calendar, MapPin, Tag, Users, Zap, HelpCircle, PlusCircle, Globe, BookOpen } from 'lucide-react';
import { askChatbot } from '../services/api';

const QUICK_QUESTIONS = [
  { label: 'Upcoming events', icon: Calendar, query: 'Show me upcoming events' },
  { label: 'How to book?', icon: BookOpen, query: 'How do I book a ticket?' },
  { label: 'Events by location', icon: MapPin, query: 'Show me events by location' },
  { label: 'Tech events', icon: Zap, query: 'Show me technology events' },
  { label: 'Host an event', icon: PlusCircle, query: 'How do I create and host an event?' },
  { label: 'What is Eventify?', icon: HelpCircle, query: 'What is Eventify?' },
];

// Parse bot text into plain text segments or structured event card objects
const parseMessage = (text) => {
  const segments = [];
  const lines = text.split('\n');
  let currentEvent = null;
  let plainBuffer = [];

  const flushPlain = () => {
    const joined = plainBuffer.join('\n').trim();
    if (joined) segments.push({ type: 'text', content: joined });
    plainBuffer = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed === '---') {
      if (currentEvent) {
        flushPlain();
        segments.push({ type: 'event', data: currentEvent });
        currentEvent = null;
      } else {
        currentEvent = {};
      }
    } else if (trimmed.startsWith('[TITLE]')) {
      if (!currentEvent) currentEvent = {};
      flushPlain();
      currentEvent.title = trimmed.replace('[TITLE]', '').trim();
    } else if (currentEvent && trimmed.startsWith('[DATE]')) {
      currentEvent.datetime = trimmed.replace('[DATE]', '').trim();
    } else if (currentEvent && trimmed.startsWith('[LOCATION]')) {
      currentEvent.location = trimmed.replace('[LOCATION]', '').trim();
    } else if (currentEvent && trimmed.startsWith('[CATEGORY]')) {
      currentEvent.category = trimmed.replace('[CATEGORY]', '').trim();
    } else if (currentEvent && trimmed.startsWith('[SEATS]')) {
      currentEvent.seats = trimmed.replace('[SEATS]', '').trim();
    } else {
      if (!currentEvent) plainBuffer.push(line);
    }
  }

  if (currentEvent && currentEvent.title) {
    segments.push({ type: 'event', data: currentEvent });
  }
  flushPlain();

  return segments;
};

const EventCard = ({ data }) => (
  <div className="bg-white border border-gray-200 rounded-lg p-3 my-1.5 hover:border-blue-300 hover:shadow-sm transition-all">
    <p className="font-bold text-gray-900 text-[13px] mb-2">{data.title}</p>
    <div className="space-y-1.5">
      {data.datetime && (
        <div className="flex items-center gap-2 text-[11px] text-gray-500">
          <Calendar size={11} className="text-gray-400 shrink-0" />
          <span>{data.datetime}</span>
        </div>
      )}
      {data.location && (
        <div className="flex items-center gap-2 text-[11px] text-gray-500">
          <MapPin size={11} className="text-gray-400 shrink-0" />
          <span>{data.location}</span>
        </div>
      )}
    </div>
    <div className="flex items-center gap-2 mt-2 flex-wrap">
      {data.category && (
        <span className="flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-600 border border-blue-100 rounded-full text-[10px] font-semibold uppercase tracking-wide">
          <Tag size={9} /> {data.category}
        </span>
      )}
      {data.seats && (
        <span className="flex items-center gap-1 px-2 py-0.5 bg-gray-50 text-gray-600 border border-gray-200 rounded-full text-[10px] font-semibold">
          <Users size={9} /> {data.seats}
        </span>
      )}
    </div>
  </div>
);

const BotMessage = ({ text }) => {
  const segments = parseMessage(text);
  return (
    <div className="space-y-0.5">
      {segments.map((seg, i) =>
        seg.type === 'event'
          ? <EventCard key={i} data={seg.data} />
          : <p key={i} className="text-[13px] text-gray-700 leading-relaxed whitespace-pre-line">{seg.content}</p>
      )}
    </div>
  );
};

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: "Hi! I'm Evie, your Eventify assistant.\n\nI can help you discover events, learn how to book tickets, host your own events, and more.\n\nWhat would you like to know?"
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(true);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const sendMessage = async (text) => {
    const userMessage = text.trim();
    if (!userMessage) return;
    setShowQuickReplies(false);
    setMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    setInput('');
    setIsLoading(true);
    try {
      const response = await askChatbot(userMessage);
      setMessages(prev => [...prev, { sender: 'bot', text: response.data.reply }]);
    } catch (error) {
      setMessages(prev => [...prev, { sender: 'bot', text: 'Sorry, I am having trouble connecting right now. Please try again.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    await sendMessage(input);
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 w-14 h-14 bg-gray-900 hover:bg-gray-800 text-white rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 z-[100] ${isOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}`}
      >
        <MessageCircle size={24} />
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center">
          <Globe size={9} className="text-white" />
        </span>
      </button>

      {/* Chat Window */}
      <div
        className={`fixed bottom-6 right-6 w-[360px] sm:w-[400px] h-[580px] max-h-[88vh] bg-white rounded-xl shadow-[0_20px_60px_rgba(0,0,0,0.18)] border border-gray-200 flex flex-col z-[100] transition-all duration-300 transform origin-bottom-right ${isOpen ? 'scale-100 opacity-100' : 'scale-75 opacity-0 pointer-events-none'}`}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gray-900 rounded-t-xl flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/10 border border-white/20 rounded-lg flex items-center justify-center">
              <Bot size={20} className="text-blue-400" />
            </div>
            <div>
              <h3 className="font-bold text-[15px] leading-tight">Evie</h3>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <p className="text-gray-400 text-[11px]">Eventify AI Assistant</p>
              </div>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors text-gray-400 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Message Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/60">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex gap-2.5 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${msg.sender === 'user' ? 'bg-gray-900 text-white' : 'bg-blue-100 text-blue-600'}`}>
                {msg.sender === 'user' ? <User size={14} /> : <Bot size={14} />}
              </div>
              <div className={`px-4 py-3 rounded-xl max-w-[80%] shadow-sm ${
                msg.sender === 'user'
                  ? 'bg-gray-900 text-white rounded-tr-sm'
                  : 'bg-white border border-gray-200 rounded-tl-sm'
              }`}>
                {msg.sender === 'bot'
                  ? <BotMessage text={msg.text} />
                  : <p className="text-[13px] leading-relaxed">{msg.text}</p>
                }
              </div>
            </div>
          ))}

          {/* Quick Reply Chips */}
          {showQuickReplies && (
            <div className="pt-1">
              <p className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider mb-2 px-1">Quick questions</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_QUESTIONS.map((q) => {
                  const Icon = q.icon;
                  return (
                    <button
                      key={q.query}
                      onClick={() => sendMessage(q.query)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-[12px] font-medium text-gray-700 hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-all shadow-sm"
                    >
                      <Icon size={12} />
                      {q.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Loading */}
          {isLoading && (
            <div className="flex gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                <Bot size={14} />
              </div>
              <div className="px-4 py-3 rounded-xl bg-white border border-gray-200 rounded-tl-sm shadow-sm flex items-center gap-2">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0ms'}} />
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '150ms'}} />
                  <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '300ms'}} />
                </div>
                <span className="text-[12px] text-gray-400 font-medium">Evie is thinking...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <form onSubmit={handleSend} className="p-3 bg-white border-t border-gray-100 rounded-b-xl flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Evie about events..."
            className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-gray-400 focus:bg-white transition-colors"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="w-10 h-10 bg-gray-900 hover:bg-gray-800 text-white rounded-lg flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            <Send size={16} className="translate-x-[1px]" />
          </button>
        </form>
      </div>
    </>
  );
};

export default Chatbot;

