import { Message } from "./thread.type";

interface MessageListProps {
  messages: Message[];
  selectedId: string;
  onSelect: (msg: Message) => void;
}

export default function MessageList({
  messages,
  selectedId,
  onSelect,
}: MessageListProps) {
  return (
    <ul>
      {messages.map((msg) => (
        <li
          key={msg.id}
          className={`p-3 mb-2 cursor-pointer rounded ${
            msg.id === selectedId ? "bg-primary-soft" : "hover:bg-surface"
          }`}
          onClick={() => onSelect(msg)}
        >
          <h3 className="font-semibold">{msg.subject}</h3>
          <p className="text-sm text-ink-2 truncate">{msg.snippet}</p>
        </li>
      ))}
    </ul>
  );
}
