"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};

export default function ResumeChat({ resumeId }: { resumeId: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  async function send() {
    if (!query.trim()) return;

    const userMsg: ChatMessage = { role: "user", text: query };
    setMessages((m) => [...m, userMsg]);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume_id: resumeId, question: query }),
      });

      const json = await res.json();

      const botMsg: ChatMessage = {
        role: "assistant",
        text: json.answer ?? "Error",
      };

      setMessages((m) => [...m, botMsg]);
    } catch (err) {
      console.log(err);
      const errMsg: ChatMessage = {
        role: "assistant",
        text: "Network error. Please try again.",
      };
      setMessages((m) => [...m, errMsg]);
    } finally {
      setQuery("");
      setLoading(false);
    }
  }

  // scroll to bottom whenever messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    // send on Enter (without shift) to keep quick UX
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!loading) send();
    }
  }

  return (
    <div className="max-w-xl mx-auto border rounded-lg shadow-sm p-4 bg-white">
      <header className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 flex items-center justify-center rounded-full bg-linear-to-br from-indigo-500 to-purple-500 text-white font-semibold">
            R
          </div>
          <div>
            <div className="text-sm font-medium">Resume Chat</div>
            <div className="text-xs text-muted-foreground">ID: {resumeId}</div>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">AI Assistant</div>
      </header>

      <div
        ref={scrollRef}
        className="h-64 overflow-auto p-3 rounded border bg-surface space-y-3"
      >
        {messages.length === 0 && (
          <div className="text-center text-sm text-muted-foreground">Ask something about this resume — for example: &quot;How can I improve the experience section?&quot;</div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[78%] whitespace-pre-wrap wrap-break-word  px-4 py-2 rounded-lg shadow-sm ${
              m.role === "user" ? "bg-indigo-50 text-right" : "bg-gray-50"
            }`}>
              <div className="text-sm">{m.text}</div>
              <div className={`mt-1 text-[11px] text-muted-foreground ${m.role === "user" ? "text-right" : "text-left"}`}>
                {m.role === "user" ? "You" : "Assistant"}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex gap-2 items-center">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask about this resume..."
          className="flex-1"
          disabled={loading}
        />

        <Button onClick={send} disabled={loading}>
          {loading ? (
            <svg
              className="animate-spin h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
            </svg>
          ) : (
            "Send"
          )}
        </Button>

        <Button variant="ghost" onClick={() => { setMessages([]); setQuery(""); }}>
          Clear
        </Button>
      </div>
    </div>
  );
}
