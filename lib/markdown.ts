import { visit } from "unist-util-visit";
import type { Options as RehypePrettyCodeOptions } from "rehype-pretty-code";

interface DirectiveNode {
  type: string;
  name?: string;
  attributes?: Record<string, string | null | undefined>;
  data?: {
    hName?: string;
    hProperties?: Record<string, unknown>;
  };
}

export function remarkAccordionDirective() {
  let itemCounter = 0;

  return (tree: unknown) => {
    visit(tree as Parameters<typeof visit>[0], (node) => {
      const directive = node as DirectiveNode;
      if (
        directive.type !== "containerDirective" &&
        directive.type !== "leafDirective"
      ) {
        return;
      }

      if (directive.name === "accordion") {
        directive.data = directive.data || {};
        directive.data.hName = "md-accordion";
        directive.data.hProperties = {
          "data-title": directive.attributes?.title ?? "",
        };
      } else if (
        directive.name === "item" ||
        directive.name === "accordion-item"
      ) {
        itemCounter += 1;
        directive.data = directive.data || {};
        directive.data.hName = "md-accordion-item";
        directive.data.hProperties = {
          "data-title": directive.attributes?.title ?? "Details",
          "data-value": directive.attributes?.value ?? `item-${itemCounter}`,
        };
      }
    });
  };
}

export const rehypePrettyCodeOptions: RehypePrettyCodeOptions = {
  theme: {
    dark: "github-dark-default",
    light: "github-light-default",
  },
  keepBackground: false,
};
