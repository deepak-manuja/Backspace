import { isHttpUrl } from '../lib/url.js'

const INLINE_TOKEN_RE =
  /!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/g

function renderInline(text, keyPrefix) {
  const nodes = []
  let lastIndex = 0
  let matchIndex = 0

  INLINE_TOKEN_RE.lastIndex = 0
  let match
  while ((match = INLINE_TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }

    const key = `${keyPrefix}-${matchIndex++}`
    if (match[1] !== undefined) {
      // Never auto-load images from model output; show inert placeholder text instead.
      nodes.push(
        <span key={key} className="text-ink-muted">
          [Image: {match[1] || 'image'}]
        </span>
      )
    } else if (match[3] !== undefined && match[4] !== undefined) {
      const label = match[3]
      const href = match[4]
      if (isHttpUrl(href)) {
        nodes.push(
          <button
            key={key}
            type="button"
            title={`Open ${href} in a new tab`}
            onClick={() => window.api.createTab(href)}
            className="inline cursor-pointer text-accent underline decoration-accent/50 underline-offset-2 hover:opacity-80"
          >
            {label}
          </button>
        )
      } else {
        nodes.push(label)
      }
    } else if (match[5] !== undefined) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-hover px-1 py-0.5 font-mono text-[12px] text-ink"
        >
          {match[5]}
        </code>
      )
    } else if (match[6] !== undefined) {
      nodes.push(
        <strong key={key} className="font-semibold text-ink">
          {match[6]}
        </strong>
      )
    } else if (match[7] !== undefined) {
      nodes.push(<em key={key}>{match[7]}</em>)
    }

    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }

  return nodes
}

function parseBlocks(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (!line.trim()) {
      i += 1
      continue
    }

    if (line.trimStart().startsWith('```')) {
      const codeLines = []
      i += 1
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) {
        codeLines.push(lines[i])
        i += 1
      }
      if (i < lines.length) i += 1
      blocks.push({ type: 'code', content: codeLines.join('\n') })
      continue
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/)
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        content: headingMatch[2]
      })
      i += 1
      continue
    }

    if (/^>\s?/.test(line)) {
      const quoteLines = []
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''))
        i += 1
      }
      blocks.push({ type: 'blockquote', content: quoteLines.join(' ') })
      continue
    }

    if (/^[-*]\s+/.test(line)) {
      const items = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, ''))
        i += 1
      }
      blocks.push({ type: 'ul', items })
      continue
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ''))
        i += 1
      }
      blocks.push({ type: 'ol', items })
      continue
    }

    const paraLines = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trimStart().startsWith('```') &&
      !/^(#{1,4})\s+/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !/^[-*]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i])
      i += 1
    }
    blocks.push({ type: 'paragraph', content: paraLines.join('\n') })
  }

  return blocks
}

// Pure React-element Markdown renderer: never uses dangerouslySetInnerHTML, renders
// raw HTML literally as escaped text, never auto-loads images, and opens http(s)
// links strictly on user click in a new tab.
export default function SafeMarkdown({ content }) {
  const blocks = parseBlocks(content)

  return (
    <div className="space-y-2.5 text-[13px] leading-relaxed text-ink">
      {blocks.map((block, index) => {
        const key = `b-${index}`
        if (block.type === 'code') {
          return (
            <pre
              key={key}
              className="overflow-x-auto rounded-lg border border-line bg-chrome p-2.5 font-mono text-[12px] text-ink"
            >
              <code>{block.content}</code>
            </pre>
          )
        }
        if (block.type === 'heading') {
          const sizeClass =
            block.level === 1
              ? 'text-base font-semibold'
              : block.level === 2
                ? 'text-sm font-semibold'
                : 'text-[13px] font-semibold'
          return (
            <p key={key} className={`${sizeClass} text-ink`}>
              {renderInline(block.content, key)}
            </p>
          )
        }
        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={key}
              className="border-l-2 border-accent pl-3 text-ink-secondary"
            >
              {renderInline(block.content, key)}
            </blockquote>
          )
        }
        if (block.type === 'ul') {
          return (
            <ul key={key} className="list-disc space-y-1 pl-5">
              {block.items.map((item, itemIdx) => (
                <li key={`${key}-${itemIdx}`}>{renderInline(item, `${key}-${itemIdx}`)}</li>
              ))}
            </ul>
          )
        }
        if (block.type === 'ol') {
          return (
            <ol key={key} className="list-decimal space-y-1 pl-5">
              {block.items.map((item, itemIdx) => (
                <li key={`${key}-${itemIdx}`}>{renderInline(item, `${key}-${itemIdx}`)}</li>
              ))}
            </ol>
          )
        }
        return (
          <p key={key} className="whitespace-pre-wrap">
            {renderInline(block.content, key)}
          </p>
        )
      })}
    </div>
  )
}
