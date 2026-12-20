import { cn } from "@/lib/utils";
import { UsersIcon } from "@/shared/ui/icons";
import { PersonAvatar } from "@/shared/ui/person-avatar";

import type { ChatSummary } from "../api";

/** A person's photo or initials; a group gets its own mark. */
export function ChatAvatar({
  chat,
  size = "md",
  className,
}: {
  chat: Pick<ChatSummary, "kind" | "name" | "avatarUrl">;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  if (chat.kind === "group") {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary",
          size === "sm" ? "size-8 [&_svg]:size-4" : size === "lg" ? "size-11 [&_svg]:size-5" : "size-[38px] [&_svg]:size-[18px]",
          className,
        )}
      >
        <UsersIcon />
      </span>
    );
  }
  return <PersonAvatar name={chat.name} src={chat.avatarUrl} size={size} className={className} />;
}
