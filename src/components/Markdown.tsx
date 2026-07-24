import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownProps {
  content: string;
  /** 'default' for the main answer; 'muted' for secondary content like
   * the thinking block, which should read as smaller and de-emphasized
   * relative to the real answer. */
  variant?: 'default' | 'muted';
}

/**
 * Renders assistant responses as formatted markdown (bold, lists,
 * headings, code blocks, links) instead of raw text with visible
 * asterisks and dashes. react-markdown ships no default styling, so
 * every element below gets an explicit class tied to our color tokens
 * — otherwise text would render unstyled (browser defaults) rather
 * than matching the rest of the app.
 */
export function Markdown({ content, variant = 'default' }: MarkdownProps) {
  const isMuted = variant === 'muted';

  return (
    <div
      className={
        isMuted
          ? 'markdown-body text-[13px] leading-relaxed text-text-secondary'
          : 'markdown-body text-[15px] leading-relaxed text-text-primary'
      }
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
          h1: ({ children }) => (
            <h1
              className={`mb-2 mt-4 font-semibold first:mt-0 ${
                isMuted ? 'text-base' : 'text-xl'
              }`}
            >
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2
              className={`mb-2 mt-4 font-semibold first:mt-0 ${
                isMuted ? 'text-sm' : 'text-lg'
              }`}
            >
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3
              className={`mb-1.5 mt-3 font-semibold first:mt-0 ${
                isMuted ? 'text-sm' : 'text-base'
              }`}
            >
              {children}
            </h3>
          ),
          ul: ({ children }) => (
            <ul className="mb-3 ml-5 list-disc space-y-1 last:mb-0">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-3 ml-5 list-decimal space-y-1 last:mb-0">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-0.5">{children}</li>,
          strong: ({ children }) => (
            <strong
              className={`font-semibold ${
                isMuted ? 'text-text-secondary' : 'text-text-primary'
              }`}
            >
              {children}
            </strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline underline-offset-2"
            >
              {children}
            </a>
          ),
          blockquote: ({ children }) => (
            <blockquote className="mb-3 border-l-2 border-base-border pl-3 text-text-secondary last:mb-0">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-4 border-base-border" />,
          code: ({ className, children, ...props }) => {
            // Inline code (`like this`) has no language className; fenced
            // code blocks (```js) do — different treatment for each.
            const isInline = !className;
            const inlineSize = isMuted ? 'text-[11px]' : 'text-[13px]';
            if (isInline) {
              return (
                <code
                  className={`rounded bg-base-card-hover px-1.5 py-0.5 font-mono ${inlineSize}`}
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <code
                className={`font-mono ${inlineSize} ${className ?? ''}`}
                {...props}
              >
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="mb-3 overflow-x-auto rounded-xl bg-base-card-hover p-3 last:mb-0">
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="mb-3 overflow-x-auto last:mb-0">
              <table className="w-full border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-base-border px-2 py-1.5 font-medium text-text-secondary">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-base-border px-2 py-1.5">
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export default Markdown;
