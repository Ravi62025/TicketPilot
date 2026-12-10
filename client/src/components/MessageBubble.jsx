import { Check } from "lucide-react";

export default function MessageBubble({ message, me, showSender }) {
  const isOwn = me && message.sender && message.sender._id === me.id;
  const senderName = message.sender?.name || "Unknown";
  const time = new Date(message.createdAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className={`flex flex-col ${isOwn ? "items-end" : "items-start"} ${
        showSender ? "mt-3" : "mt-1"
      }`}
    >
      {!isOwn && showSender && (
        <div className="flex items-center gap-2 mb-1">
          <div className="h-6 w-6 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xs font-medium">
            {senderName.charAt(0).toUpperCase()}
          </div>
          <span className="text-xs text-slate-500">{senderName}</span>
        </div>
      )}
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm break-words whitespace-pre-wrap ${
          isOwn
            ? "bg-indigo-600 text-white rounded-tr-md"
            : "bg-white text-brand-text border border-slate-200 rounded-tl-md"
        }`}
      >
        {message.body}
      </div>
      <div className="flex items-center gap-1 mt-0.5">
        <span className="text-[10px] text-slate-400">{time}</span>
        {isOwn && <Check className="h-3.5 w-3.5 text-slate-400" />}
      </div>
    </div>
  );
}