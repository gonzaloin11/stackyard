import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const REMARK_PLUGINS = [remarkGfm];

// Links open in a new tab. react-markdown's default urlTransform already empties javascript: and
// other unsafe URLs, which then show as plain text, and raw HTML renders as text (no rehype-raw).
const COMPONENTS: Components = {
  a: ({ href, title, children }) =>
    href ? (
      <a href={href} title={title} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
};

// Markdown rendered with the .markdown-preview styles: a note's or prompt's content, or an AI
// explanation of code
export function MarkdownContent({ children }: { children: string }) {
  return (
    <div className="markdown-preview">
      <Markdown remarkPlugins={REMARK_PLUGINS} components={COMPONENTS}>
        {children}
      </Markdown>
    </div>
  );
}
