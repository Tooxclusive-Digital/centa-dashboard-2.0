"use client";

import { useCallback } from "react";
import Image from "next/image";
import { useDropzone } from "react-dropzone";

import { cn } from "@/lib/utils";
import { UploadIcon } from "@/shared/ui/icons";

/** Pick or drop one image. Hands the result back as a data URL. */
export function ImageDropzone({
  value,
  onChange,
  alt,
  round = false,
}: {
  value?: string | null;
  onChange: (dataUrl: string) => void;
  alt: string;
  round?: boolean;
}) {
  const onDrop = useCallback(
    (files: File[]) => {
      const file = files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => onChange(reader.result as string);
      reader.readAsDataURL(file);
    },
    [onChange],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    multiple: false,
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "flex size-32 shrink-0 cursor-pointer items-center justify-center overflow-hidden border-2 border-dashed border-line text-ink-3 transition-colors hover:border-primary",
        round ? "rounded-full" : "rounded-2xl",
        isDragActive && "border-primary bg-primary-soft",
      )}
    >
      <input {...getInputProps()} aria-label={alt} />
      {value ? (
        <Image src={value} alt={alt} width={128} height={128} unoptimized className="size-full object-contain" />
      ) : (
        <UploadIcon className="size-7" />
      )}
    </div>
  );
}
