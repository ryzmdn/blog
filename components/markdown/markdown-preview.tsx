"use client";

import React from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import rehypeSlug from "rehype-slug";
import { CopyHeader } from "@/components/copy-header";
import { ImageViewer } from "@/components/media-viewer";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { remarkAccordionDirective } from "@/lib/markdown";

interface MarkdownPreviewProps {
  content: string;
}

interface AccordionElementProps {
  children?: React.ReactNode;
  "data-title"?: string;
  "data-value"?: string;
}

function createHeadingPreview(level: number) {
  return function PreviewHeading({
    children,
    ...props
  }: React.HTMLAttributes<HTMLHeadingElement>) {
    return (
      <CopyHeader level={level} {...props}>
        {children}
      </CopyHeader>
    );
  };
}

const previewComponents = {
  h1: createHeadingPreview(1),
  h2: createHeadingPreview(2),
  h3: createHeadingPreview(3),
  h4: createHeadingPreview(4),
  h5: createHeadingPreview(5),
  h6: createHeadingPreview(6),
  img: ({
    src,
    alt,
    title,
  }: React.ImgHTMLAttributes<HTMLImageElement>) => {
    if (typeof src !== "string" || !src) {
      return null;
    }
    return <ImageViewer src={src} alt={alt ?? ""} title={title} />;
  },
  pre: ({
    children,
    ...props
  }: React.HTMLAttributes<HTMLPreElement>) => (
    <pre
      className="my-6 overflow-x-auto rounded-lg border border-border bg-muted/40 p-4 text-sm font-mono leading-relaxed"
      {...props}
    >
      {children}
    </pre>
  ),
  "md-accordion": ({ children, ...props }: AccordionElementProps) => {
    const title = props["data-title"];
    if (title) {
      return (
        <Accordion
          type="multiple"
          className="w-full not-prose flex flex-col gap-2 my-6"
        >
          <AccordionItem value="item-single" className="flex flex-col gap-2">
            <AccordionTrigger className="cursor-pointer">
              {title}
            </AccordionTrigger>
            <AccordionContent className="flex flex-col gap-4">
              {children}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      );
    }
    return (
      <Accordion
        type="multiple"
        className="w-full not-prose flex flex-col gap-2 my-6"
      >
        {children}
      </Accordion>
    );
  },
  "md-accordion-item": ({ children, ...props }: AccordionElementProps) => {
    const title = props["data-title"] || "Details";
    const value = props["data-value"] || title;
    return (
      <AccordionItem value={value} className="flex flex-col gap-2">
        <AccordionTrigger className="cursor-pointer">{title}</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 text-balance">
          {children}
        </AccordionContent>
      </AccordionItem>
    );
  },
} as unknown as Components;

export function MarkdownPreview({ content }: MarkdownPreviewProps) {
  if (!content.trim()) {
    return (
      <p className="text-sm text-muted-foreground">
        Start writing markdown to see the live preview.
      </p>
    );
  }

  return (
    <Markdown
      remarkPlugins={[remarkGfm, remarkDirective, remarkAccordionDirective]}
      rehypePlugins={[rehypeSlug]}
      components={previewComponents}
    >
      {content}
    </Markdown>
  );
}
