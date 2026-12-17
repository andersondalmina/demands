import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** Renders markdown without ever interpreting raw HTML; unsafe URL schemes are dropped by react-markdown. */
export function Markdown({ source }: { source: string }) {
  if (!source.trim()) return <p className="m-0 text-[13px] text-muted-foreground">No description yet. Switch to Edit to write one.</p>
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
          table: ({ node: _node, ...props }) => (
            <div className="md-table">
              <table {...props} />
            </div>
          )
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  )
}
