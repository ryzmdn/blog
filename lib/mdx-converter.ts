function extractAttribute(attrs: string, name: string): string {
  const doubleQuoted = new RegExp(`${name}\\s*=\\s*"([^"]*)"`, "i").exec(attrs);
  if (doubleQuoted) {
    return doubleQuoted[1].trim();
  }
  const singleQuoted = new RegExp(`${name}\\s*=\\s*'([^']*)'`, "i").exec(attrs);
  if (singleQuoted) {
    return singleQuoted[1].trim();
  }
  return "";
}

function htmlListToMarkdown(html: string): string {
  let output = html
    .replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, "**$1**")
    .replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, "**$1**")
    .replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, "*$1*")
    .replace(/<i[^>]*>([\s\S]*?)<\/i>/gi, "*$1*")
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`");

  const listItems: string[] = [];
  output = output.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_match, inner: string) => {
    const cleaned = inner.replace(/\s+/g, " ").trim();
    if (cleaned) {
      listItems.push(`- ${cleaned}`);
    }
    return "";
  });

  if (listItems.length > 0) {
    const remainder = output
      .replace(/<\/?ul[^>]*>/gi, "")
      .replace(/<\/?ol[^>]*>/gi, "")
      .replace(/<\/?p[^>]*>/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    return remainder
      ? `${listItems.join("\n")}\n\n${remainder}`
      : listItems.join("\n");
  }

  return output
    .replace(/<[^>]+>/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function convertMdxToMarkdown(mdxBody: string): string {
  let result = mdxBody;

  result = result.replace(/<Author\b[^>]*\/>/gi, "");
  result = result.replace(/<Author\b[^>]*>[\s\S]*?<\/Author>/gi, "");

  result = result.replace(
    /<(?:ImageViewer|MediaViewer)\b([\s\S]*?)\/>/gi,
    (_match, attrs: string) => {
      const src = extractAttribute(attrs, "src");
      if (!src) {
        return "";
      }
      const alt = extractAttribute(attrs, "alt");
      const caption =
        extractAttribute(attrs, "caption") || extractAttribute(attrs, "title");
      const safeCaption = caption.replace(/"/g, '\\"');
      return safeCaption
        ? `![${alt}](${src} "${safeCaption}")`
        : `![${alt}](${src})`;
    }
  );

  result = result.replace(
    /<Accordion\b[^>]*>([\s\S]*?)<\/Accordion>/gi,
    (_match, innerAccordion: string) => {
      const items: string[] = [];
      const itemRegex =
        /<AccordionItem\b[^>]*>[\s\S]*?<AccordionTrigger\b[^>]*>([\s\S]*?)<\/AccordionTrigger>[\s\S]*?<AccordionContent\b[^>]*>([\s\S]*?)<\/AccordionContent>[\s\S]*?<\/AccordionItem>/gi;

      let itemMatch: RegExpExecArray | null;
      while ((itemMatch = itemRegex.exec(innerAccordion)) !== null) {
        const title = itemMatch[1].replace(/<[^>]+>/g, "").trim() || "Details";
        const body = htmlListToMarkdown(itemMatch[2]);
        const safeTitle = title.replace(/"/g, '\\"');
        items.push(`::::item{title="${safeTitle}"}\n${body}\n::::`);
      }

      if (items.length === 0) {
        return "";
      }

      return `:::accordion\n${items.join("\n")}\n:::`;
    }
  );

  return result.replace(/\n{3,}/g, "\n\n").trim();
}

export function parseReadTimeMinutes(
  rawReadTime: unknown,
  fallbackMarkdown: string
): number {
  if (typeof rawReadTime === "number" && Number.isFinite(rawReadTime)) {
    return Math.max(1, Math.round(rawReadTime));
  }
  if (typeof rawReadTime === "string") {
    const match = /\d+/.exec(rawReadTime);
    if (match) {
      return Math.max(1, Number.parseInt(match[0], 10));
    }
  }
  const words = fallbackMarkdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
