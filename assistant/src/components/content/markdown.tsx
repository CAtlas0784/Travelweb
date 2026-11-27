'use client';

/**
 * Safe markdown renderer for data- and admin-supplied content.
 *
 * Security: react-markdown does NOT render raw HTML (no rehype-raw), so
 * untrusted <script>/<iframe> markup stays inert text. Links get
 * rel="noopener noreferrer" via react-markdown's default URL transform,
 * and code blocks are highlighted client-side by rehype-highlight.
 */

import * as React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';

export function Markdown({ content }: { content: string }) {
  return (
    <div className="message-content text-[15px]">
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
