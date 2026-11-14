// Renders instructor-written Markdown (trusted: it comes from this repo, not from students).
// Relative image paths resolve to the assignment folder's bundled images.
import { useMemo } from 'react';
import { Marked } from 'marked';

export default function Markdown({ source, images = {} }) {
  const html = useMemo(() => {
    const marked = new Marked({
      gfm: true,
      walkTokens(token) {
        if (token.type === 'image' && images[token.href.replace(/^\.\//, '')]) {
          token.href = images[token.href.replace(/^\.\//, '')];
        }
        if (token.type === 'link' && /^https?:/.test(token.href)) token.external = true;
      },
      renderer: {
        link({ href, title, tokens, external }) {
          const text = this.parser.parseInline(tokens);
          const extra = external ? ' target="_blank" rel="noopener noreferrer"' : '';
          return `<a href="${href}"${title ? ` title="${title}"` : ''}${extra}>${text}</a>`;
        },
      },
    });
    return marked.parse(source);
  }, [source, images]);

  return <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />;
}
