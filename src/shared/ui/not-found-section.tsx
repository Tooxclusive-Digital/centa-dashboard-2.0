// File: /components/NotFoundSection.tsx

import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/shared/ui/button";

interface NotFoundSectionProps {
  title?: string;
  description?: string;
  buttonHref?: string;
  buttonText?: string;
  height?: string; // e.g., "h-screen" for full viewport height
}

export default function NotFoundSection({
  title = "404",
  description = "The page you are looking for doesn’t exist.",
  buttonHref = "/",
  buttonText = "Go Home",
  height = "h-screen",
}: NotFoundSectionProps) {
  return (
    <div className={`${height} flex items-center justify-center bg-white`}>
      <div className="text-center max-w-md">
        <span className="mx-auto mb-6 flex size-24 items-center justify-center rounded-full bg-primary/10 text-primary">
          <SearchX aria-hidden className="size-11" strokeWidth={1.5} />
        </span>
        <h2 className="text-4xl font-bold mb-2">{title}</h2>
        <p className="text-lg mb-4">{description}</p>
        <Link href={buttonHref}>
          <Button>{buttonText}</Button>
        </Link>
      </div>
    </div>
  );
}
