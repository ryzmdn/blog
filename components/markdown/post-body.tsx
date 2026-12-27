import React from "react";
import Link from "next/link";
import { MarkdownAsync, type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode from "rehype-pretty-code";
import { CopyHeader } from "@/components/copy-header";
import { ImageViewer } from "@/components/media-viewer";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  rehypePrettyCodeOptions,
  remarkAccordionDirective,
} from "@/lib/markdown";

interface PostBodyProps {
  content: string;
}

interface AccordionElementProps {
  children?: React.ReactNode;
  "data-title"?: string;
  "data-value"?: string;
}

function createHeadingRenderer(level: number) {
  return function MarkdownHeading({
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

const markdownComponents = {
  h1: createHeadingRenderer(1),
  h2: createHeadingRenderer(2),
  h3: createHeadingRenderer(3),
  h4: createHeadingRenderer(4),
  h5: createHeadingRenderer(5),
  h6: createHeadingRenderer(6),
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
  a: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
    if (!href) {
      return <a {...props}>{children}</a>;
    }
    if (href.startsWith("/") || href.startsWith("#")) {
      return (
        <Link href={href} {...props}>
          {children}
        </Link>
      );
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
      </a>
    );
  },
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

export async function PostBody({ content }: PostBodyProps) {
  return (
    <MarkdownAsync
      remarkPlugins={[remarkGfm, remarkDirective, remarkAccordionDirective]}
      rehypePlugins={[
        rehypeSlug,
        [rehypePrettyCode, rehypePrettyCodeOptions],
      ]}
      components={markdownComponents}
    >
      {content}
    </MarkdownAsync>
  );
}
