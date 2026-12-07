import { useEffect, useRef, useState } from "react";
import { Bot, MessageSquare, Send, Sparkles, Trash2, X } from "lucide-react";
import { supabase } from "../../../services/supabase";
import { useAuth } from "../../../store/AuthContext";

const SUGGESTIONS = {
  admin: [
    "What are the overall live stats and fee summary?",
    "How many student service requests are pending?",
    "What features are available in the portal?",
  ],
  teacher: [
    "Which courses are assigned to me?",
    "Show my upcoming assignments and notices",
    "How do I update attendance and results?",
  ],
  student: [
    "What is my current attendance and results summary?",
    "Do I have any pending fees?",
    "What are the latest notices and upcoming events?",
  ],
};

export default function ChatWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const send = async (text) => {
    const content = text.trim();
    if (!content || busy) return;

    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setBusy(true);

    try {
      if (!supabase) {
        throw new Error("Supabase is not configured.");
      }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const res = await fetch("/.netlify/functions/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          messages: next.map(({ role, content }) => ({ role, content })),
        }),
      });

      const raw = await res.text();
      let json = null;
      try {
        json = raw ? JSON.parse(raw) : null;
      } catch {
        json = null;
      }

      if (!json) {
        if (raw.trim().startsWith("<")) {
          throw new Error(
            "AI endpoint unreachable. Run 'npx netlify dev' locally or deploy to Netlify."
          );
        }
        throw new Error(`Empty response from server (status ${res.status}).`);
      }
      if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);

      setMessages((m) => [...m, { role: "assistant", content: json.reply }]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: `Sorry, an error occurred: ${err.message}` },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const suggestions = SUGGESTIONS[user?.role] ?? SUGGESTIONS.student;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open AI assistant"
        title="AI Chatbot (Ask Anything)"
        className="fixed bottom-5 right-5 z-50 flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-xl shadow-brand/35 transition hover:scale-105 active:scale-95"
      >
        {open ? <X size={22} /> : <MessageSquare size={22} />}
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex h-[500px] w-[360px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#13151b]">
          <div className="flex items-center justify-between border-b border-stone-200 bg-gradient-to-r from-stone-900 to-stone-800 px-4 py-3 text-white dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-brand text-white">
                <Bot size={17} />
              </span>
              <div>
                <p className="flex items-center gap-1 text-sm font-bold">
                  UniManage AI <Sparkles size={12} className="text-brand" />
                </p>
                <p className="text-[11px] capitalize text-white/60">Ask Anything · {user?.role} mode</p>
              </div>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                title="Clear chat"
                aria-label="Clear chat"
                className="rounded-lg p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                  Hi {user?.name?.split(" ")[0] || "there"}! Ask me anything:
                </p>
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="block w-full rounded-xl bg-stone-100 px-3 py-2 text-left text-xs font-medium text-stone-700 transition hover:bg-stone-200 dark:bg-white/[0.06] dark:text-stone-200 dark:hover:bg-white/10"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === "user"
                      ? "bg-brand text-white"
                      : "bg-stone-100 text-stone-800 dark:bg-white/[0.08] dark:text-stone-100"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {busy && <p className="text-xs text-stone-400">Checking live data...</p>}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2 border-t border-stone-200 p-3 dark:border-white/10"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything..."
              className="h-10 flex-1 rounded-xl bg-stone-100 px-3 text-xs text-stone-900 outline-none placeholder:text-stone-400 focus:ring-2 focus:ring-brand/30 dark:bg-[#1e2330] dark:text-stone-100"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="flex h-10 items-center gap-1 rounded-xl bg-brand px-3.5 text-xs font-bold text-white transition hover:bg-brand-hover disabled:opacity-50"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
