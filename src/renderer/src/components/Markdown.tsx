import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** Renders markdown without ever interpreting raw HTML; unsafe URL schemes are dropped by react-markdown. */
export function Markdown({ source }: { source: string }) {
  if (!source.trim()) return <p className="text-muted text-sm">No description yet. Switch to “Edit markdown” to add one.</p>
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{ a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" /> }}
      >
        {source}
      </ReactMarkdown>
    </div>
  )
}
