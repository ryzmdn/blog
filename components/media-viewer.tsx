"use client";

import { cn } from "@/lib/utils";

interface MediaViewerProps {
  src: string;
  alt?: string;
  title?: string;
  type?: "image" | "video";
  className?: string;
  width?: number;
  height?: number;
}

export function MediaViewer({
  src,
  alt = "",
  title,
  type = "image",
  className,
  width,
  height,
}: MediaViewerProps) {
  const mediaProps = {
    src,
    alt,
    className: cn(
      "w-full h-full object-cover rounded-lg border overflow-hidden aspect-video",
      className
    ),
    ...(width && height ? { width, height } : {}),
  };

  const renderMedia = () => {
    if (type === "video") {
      return (
        <video {...mediaProps} controls loop>
          Your browser does not support the video tag.
        </video>
      );
    }

    return <img {...mediaProps} alt={alt} />;
  };

  return (
    <figure className="my-6 w-full not-prose">
      <div className="relative w-full aspect-video">{renderMedia()}</div>
      {title ? (
        <figcaption className="mt-2 text-center text-xs text-muted-foreground">
          {title}
        </figcaption>
      ) : null}
    </figure>
  );
}

export function ImageViewer(props: Omit<MediaViewerProps, "type">) {
  return <MediaViewer {...props} type="image" />;
}

export function VideoViewer(props: Omit<MediaViewerProps, "type">) {
  return <MediaViewer {...props} type="video" />;
}
