import React, { useState, useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { MessageSquare, Send, Users, Compass, HelpCircle, UserCheck, Flame, BellRing, Trash2 } from "lucide-react";
import { User, Course, ChatMessage, AppNotification } from "../types";
import { apiRequest } from "../lib/api";

interface ChatViewProps {
  user: User;
  courses: Course[];
  onNewNotification: (notif: AppNotification) => void;
  onRefreshCourses?: () => void;
}

export default function ChatView({ user, courses, onNewNotification, onRefreshCourses }: ChatViewProps) {
  // Socket states
  const [socket, setSocket] = useState<Socket | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("general");
  const [onlineUsers, setOnlineUsers] = useState<{ userId: string; name: string; role: string }[]>([]);
  const [connected, setConnected] = useState(false);
  const [typingUsers, setTypingUsers] = useState<{ userId: string; name: string }[]>([]);
  const [typingState, setTypingState] = useState(false);

  // Scroll ref
  const bottomScrollRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize Socket connection
  useEffect(() => {
    // Establish socket mapping back to current window location (Express proxy host)
    const newSocket = io();

    newSocket.on("connect", () => {
      setConnected(true);
      console.log("WebSocket connection established with SkillSphere server.");
    });

    newSocket.on("disconnect", () => {
      setConnected(false);
      setTypingUsers([]);
      console.log("WebSocket has disconnected.");
    });

    // Listeners
    newSocket.on("chat:history", (history: ChatMessage[]) => {
      setMessages(history);
    });

    newSocket.on("chat:message", (msg: ChatMessage) => {
      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    });

    newSocket.on("chat:deleted", (data: { messageId: string }) => {
      setMessages((prev) => prev.filter((m) => m._id !== data.messageId));
    });

    newSocket.on("chat:typing", (data: { userId: string; name: string; isTyping: boolean }) => {
      if (data.isTyping) {
        setTypingUsers((prev) => {
          if (prev.some((u) => u.userId === data.userId)) return prev;
          return [...prev, { userId: data.userId, name: data.name }];
        });
      } else {
        setTypingUsers((prev) => prev.filter((u) => u.userId !== data.userId));
      }
    });

    newSocket.on("presence:update", (users: any[]) => {
      setOnlineUsers(users);
    });

    newSocket.on("notification:new", (notif: AppNotification) => {
      onNewNotification(notif);
    });

    newSocket.on("courses:updated", () => {
      onRefreshCourses?.();
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  // Sync Room selection
  useEffect(() => {
    setTypingUsers([]);
    setTypingState(false);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    if (socket && connected) {
      // Announce profile entry
      socket.emit("user:join", {
        userId: user.id,
        name: user.name,
        role: user.role,
        room: selectedRoom,
      });
    }
  }, [socket, connected, selectedRoom]);

  // Adjust scroll position after messages update or typing indicator state changes
  useEffect(() => {
    bottomScrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUsers]);

  const handleSendMessageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!socket || !text.trim()) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    setTypingState(false);
    socket.emit("chat:typing", { isTyping: false });

    socket.emit("chat:send", {
      text: text.trim(),
    });

    setText("");
  };

  const handleTextInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setText(val);

    if (socket && connected) {
      if (!typingState && val.trim().length > 0) {
        setTypingState(true);
        socket.emit("chat:typing", { isTyping: true });
      } else if (val.trim().length === 0 && typingState) {
        setTypingState(false);
        socket.emit("chat:typing", { isTyping: false });
      }

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        setTypingState(false);
        socket.emit("chat:typing", { isTyping: false });
      }, 3000);
    }
  };

  // Broadcast lecture announcements - Mentors and peers alike
  const handleAnnounceNotice = () => {
    if (!socket) return;
    const alertMsg = window.prompt("Submit instant notification alert to students in this room:");
    if (!alertMsg) return;

    socket.emit("mentor:announce", {
      title: "Class Broadcast alert",
      message: `${user.name} posted: "${alertMsg}"`,
      courseId: selectedRoom,
    });
  };

  return (
    <div className="max-w-7xl mx-auto h-[71vh] flex flex-col md:flex-row items-stretch bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
      {/* Rooms Directory / Left segment (1/4 width) */}
      <aside className="w-full md:w-64 shrink-0 border-r border-slate-100 dark:border-slate-800 flex flex-col justify-between">
        <div className="p-4 space-y-4">
          <span className="block text-[10px] font-bold font-mono tracking-wider text-slate-400 uppercase text-left">
            Select Class Chat Room
          </span>

          <nav className="space-y-1.5 overflow-y-auto max-h-56 md:max-h-[280px] text-left pr-1">
            <button
              onClick={() => setSelectedRoom("general")}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold scrollbar-none text-left ${
                selectedRoom === "general"
                  ? "bg-sky-500/10 text-sky-505 text-sky-500"
                  : "hover:bg-slate-50 dark:hover:bg-slate-850"
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <Compass className="w-4 h-4 shrink-0" />
                <span className="truncate">🌍 Global Lounge foyer</span>
              </div>
            </button>

            {courses.map((c) => (
              <button
                key={c._id}
                onClick={() => setSelectedRoom(c._id)}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold scrollbar-none text-left ${
                  selectedRoom === c._id
                    ? "bg-indigo-500/10 text-indigo-505 text-indigo-500"
                    : "hover:bg-slate-50 dark:hover:bg-slate-850"
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <MessageSquare className="w-4 h-4 shrink-0 text-slate-400" />
                  <span className="truncate" title={c.title}>{c.title}</span>
                </div>
              </button>
            ))}
          </nav>
        </div>

        {/* Mentor dynamic dispatch hub */}
        {selectedRoom !== "general" && (
          <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30">
            <button
              onClick={handleAnnounceNotice}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-4 rounded-xl text-xs font-bold font-sans transition-colors flex items-center justify-center gap-1.5"
            >
              <BellRing className="w-4 h-4" />
              Dispatch Class Alert
            </button>
          </div>
        )}
      </aside>

      {/* Main chat messages list / Mid Segment */}
      <div className="flex-1 flex flex-col justify-between bg-slate-50/20 dark:bg-slate-950/20 min-w-0">
        {/* Active room status */}
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between z-10">
          <div className="text-left min-w-0">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Active Workspace Channel</span>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
              {selectedRoom === "general"
                ? "Global Lounge Foyer"
                : courses.find((c) => c._id === selectedRoom)?.title || "Active Course channel"}
            </h4>
          </div>

          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${connected ? "bg-emerald-555 bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
            <span className="text-[10.5px] font-mono text-slate-400">{connected ? "Live Realtime" : "Reconnecting..."}</span>
          </div>
        </div>

        {/* Message logs */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m) => {
            const isMe = m.senderId === user.id;

            return (
              <div key={m._id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[70%] rounded-2xl p-4 text-left space-y-1.5 ${
                  isMe
                    ? "bg-sky-505 bg-sky-500 text-white rounded-tr-none shadow-md shadow-sky-500/10"
                    : "bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-tl-none text-slate-900 dark:text-white"
                }`}>
                  <div className="flex justify-between items-center gap-3.5 border-b border-inherit bg-transparent pb-1">
                    <span className={`text-[9.5px] font-bold tracking-tight uppercase truncate ${isMe ? "text-sky-50" : "text-sky-500"}`}>
                      {m.senderName} ({m.senderRole})
                    </span>
                    <div className="flex items-center gap-2">
                      <span className={`text-[8.5px] font-mono ${isMe ? "text-sky-100" : "text-slate-450 text-slate-400"}`}>
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      {(isMe || user.role === "mentor") && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm("Are you sure you want to delete this message?")) {
                              try {
                                // Instantly remove the message from the UI using React state update
                                setMessages((prev) => prev.filter((msg) => msg._id !== m._id));
                                
                                // Delete the message from MongoDB using a DELETE API
                                await apiRequest(`/chat/messages/${m._id}`, { method: "DELETE" });
                              } catch (error) {
                                console.error("Failed to delete message via API:", error);
                                alert("Failed to delete message. Please try again.");
                              }
                            }
                          }}
                          className={`${
                            isMe ? "text-sky-200/80 hover:text-white" : "text-rose-500/80 hover:text-rose-600"
                          } cursor-pointer transition-colors p-0.5 rounded outline-none`}
                          title="Delete message"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs break-words whitespace-pre-wrap leading-relaxed select-text font-serif">
                    {m.text}
                  </p>
                </div>
              </div>
            );
          })}

          {typingUsers.length > 0 && (
            <div className="flex items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500 font-mono italic animate-pulse px-2 select-none">
              <div className="flex gap-1 items-center shrink-0">
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="truncate">
                {typingUsers.length === 1
                  ? `${typingUsers[0].name} is typing...`
                  : typingUsers.length === 2
                  ? `${typingUsers[0].name} and ${typingUsers[1].name} are typing...`
                  : "Multiple users are typing..."}
              </span>
            </div>
          )}

          <div ref={bottomScrollRef} />

          {messages.length === 0 && (
            <div className="py-24 text-center select-none space-y-3.5">
              <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-403 text-slate-400 font-mono">No messages posted to this channel Foyer yet.</p>
            </div>
          )}
        </div>

        {/* Input box */}
        <form onSubmit={handleSendMessageSubmit} className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex gap-3.5">
          <input
            type="text"
            required
            placeholder="Type your question or broadcast resource link here..."
            value={text}
            onChange={handleTextInputChange}
            className="flex-1 px-4.5 py-3 border border-slate-205 border-slate-200 dark:border-slate-800 rounded-2xl text-xs bg-transparent outline-none focus:ring-1 focus:ring-sky-500"
          />
          <button
            type="submit"
            className="bg-sky-505 bg-sky-500 hover:bg-sky-600 text-white p-3 rounded-2xl shadow-md"
            title="Post Message"
          >
            <Send className="w-4.5 h-4.5" />
          </button>
        </form>
      </div>

      {/* Online list / Right segment (1/4 width) */}
      <aside className="w-full md:w-56 shrink-0 border-l border-slate-100 dark:border-slate-800 flex flex-col p-4 space-y-4">
        <div className="flex items-center gap-1.5 border-b border-slate-105 border-slate-100 dark:border-slate-800 pb-2">
          <Users className="w-4.5 h-4.5 text-sky-500" />
          <span className="text-[10px] font-bold font-mono tracking-wider text-slate-400 uppercase text-left">
            Active Peers ({onlineUsers.length})
          </span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-left">
          {onlineUsers.map((p) => (
            <div key={p.userId} className="flex items-center gap-2.5">
              <div className="relative shrink-0">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10.5px] font-bold text-white uppercase ${
                  p.role === "mentor" ? "bg-indigo-500" : "bg-sky-500"
                }`}>
                  {p.name.substring(0, 2)}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-white dark:border-slate-900" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate leading-none">{p.name}</p>
                <span className="text-[8.5px] font-bold font-mono text-slate-400 uppercase mt-0.5 inline-block">{p.role} status</span>
              </div>
            </div>
          ))}

          {onlineUsers.length === 0 && (
            <div className="text-center py-6 text-xs text-slate-400">
              Quiet Lounge. No peers found.
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
