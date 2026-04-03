"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";

interface Message {
  id: string;
  text: string;
  timestamp: Date;
  status: "sending" | "sent" | "error";
}

const SCRIPT_URL = process.env.NEXT_PUBLIC_GOOGLE_SCRIPT_URL;

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isSyncing, setIsSyncing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    const text = inputValue.trim();
    if (!text || isSyncing) return;

    const messageId = Math.random().toString(36).substr(2, 9);
    const newMessage: Message = {
      id: messageId,
      text,
      timestamp: new Date(),
      status: "sending",
    };

    setMessages((prev) => [...prev, newMessage]);
    setInputValue("");
    setIsSyncing(true);

    if (!SCRIPT_URL) {
      console.error("Google Script URL is missing in .env.local");
      setMessages((prev) =>
        prev.map((msg) => (msg.id === messageId ? { ...msg, status: "error" } : msg))
      );
      setIsSyncing(false);
      return;
    }

    try {
      // 구글 시트로 전송 (GAS 특성상 no-cors로 보내는 경우가 많으며, 성공 확인은 응답 메시지 타입에 따라 달라질 수 있습니다.)
      await fetch(SCRIPT_URL, {
        method: "POST",
        mode: "no-cors", // CORS 이슈 방지를 위해 GAS 연동 시 주로 사용
        cache: "no-cache",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: text }),
      });

      // no-cors 모드는 결과 확인이 제한적이지만, 에러 없이 넘어왔다면 성공으로 간주
      setMessages((prev) =>
        prev.map((msg) => (msg.id === messageId ? { ...msg, status: "sent" } : msg))
      );
    } catch (error) {
      console.error("Failed to sync message:", error);
      setMessages((prev) =>
        prev.map((msg) => (msg.id === messageId ? { ...msg, status: "error" } : msg))
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-screen bg-sky-50 dark:bg-zinc-950 font-sans">
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-6 bg-white/70 backdrop-blur-md dark:bg-black/70 border-b border-sky-100 dark:border-white/10 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-2xl bg-sky-400/10 dark:bg-sky-500/20">
            <Image
              className="dark:invert opacity-80"
              src="/next.svg"
              alt="Next.js"
              width={60}
              height={12}
            />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-sky-950 dark:text-sky-100">
            Bubble Message v2
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-[10px] uppercase font-bold tracking-widest px-2 py-1 rounded bg-green-400/10 text-green-600 dark:text-green-400">
            Sheet Sync Active
          </div>
          <div className="text-xs font-medium px-3 py-1 rounded-full bg-pink-400/10 text-pink-600 dark:bg-pink-500/20 dark:text-pink-300">
            {messages.length}
          </div>
        </div>
      </header>

      {/* Message Area */}
      <main className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth custom-scrollbar">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
            <div className="w-16 h-16 rounded-full bg-sky-100 dark:bg-sky-900 animate-pulse flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <p className="text-lg font-medium text-sky-900 dark:text-sky-100">
              메시지가 시트에 동기화됩니다!
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col animate-in slide-in-from-bottom-2 duration-300 items-end`}
            >
              <div className={`max-w-[85%] rounded-3xl rounded-tr-sm px-6 py-4 text-white shadow-xl shadow-pink-200/40 dark:shadow-none transition-colors duration-500 ${
                msg.status === 'error' ? 'bg-red-500' : 'bg-gradient-to-br from-pink-400 via-pink-500 to-pink-600'
              }`}>
                <p className="text-base leading-relaxed break-words">{msg.text}</p>
                <div className="mt-2 flex items-center justify-end gap-2 text-[10px] opacity-70 font-medium">
                  <span>{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {msg.status === 'sending' && (
                    <div className="w-2 h-2 rounded-full border-2 border-white/30 border-t-white animate-spin"></div>
                  )}
                  {msg.status === 'sent' && (
                    <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20"><path d="M0 11l2-2 5 5L18 3l2 2L7 18z"/></svg>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Input Area */}
      <footer className="p-6 bg-white/50 backdrop-blur-xl dark:bg-black/50 border-t border-sky-100 dark:border-white/10">
        <div className="max-w-4xl mx-auto flex items-end gap-3 bg-white dark:bg-zinc-900 rounded-3xl p-2 shadow-lg shadow-sky-900/5 dark:shadow-none ring-1 ring-sky-100 dark:ring-white/10 focus-within:ring-sky-400 transition-all duration-300">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
            disabled={isSyncing}
            placeholder={isSyncing ? "전송 중..." : "구글 시트로 메시지 보내기..."}
            className="flex-1 max-h-32 min-h-[44px] bg-transparent border-none focus:ring-0 p-3 text-base text-zinc-800 dark:text-zinc-100 resize-none placeholder:text-zinc-400 disabled:opacity-50"
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || isSyncing}
            className="p-3 mb-1 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white transition-all disabled:opacity-30 disabled:hover:bg-sky-500 shadow-md shadow-sky-500/30"
          >
            {isSyncing ? (
               <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 fill-none stroke-current" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            )}
          </button>
        </div>
        <p className="mt-3 text-center text-[10px] text-zinc-400 font-medium tracking-wider">
          Syncing to: {SCRIPT_URL?.substring(0, 40)}...
        </p>
      </footer>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.05); border-radius: 10px; }
        .dark .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); }
      `}</style>
    </div>
  );
}
