import { codeToHtml } from 'shiki'

export async function highlightCode(code: string, lang: string = 'typescript'): Promise<string> {
  try {
    const html = await codeToHtml(code, {
      lang,
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
    })
    return html
  } catch {
    // Fallback to plain code block if language not supported
    return `<pre class="shiki"><code>${escapeHtml(code)}</code></pre>`
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// Parse markdown-style code blocks and highlight them
export async function parseAndHighlightContent(content: string): Promise<string> {
  const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g
  const matches: { fullMatch: string; lang: string; code: string }[] = []
  
  let match
  while ((match = codeBlockRegex.exec(content)) !== null) {
    matches.push({
      fullMatch: match[0],
      lang: match[1] || 'text',
      code: match[2].trim(),
    })
  }

  let result = content

  for (const { fullMatch, lang, code } of matches) {
    const highlighted = await highlightCode(code, lang)
    const wrapper = `<div class="my-6 rounded-lg overflow-hidden border">${highlighted}</div>`
    result = result.replace(fullMatch, wrapper)
  }

  // Convert other markdown elements
  result = result
    // Headers
    .replace(/^### (.+)$/gm, '<h3 class="text-xl font-semibold mt-8 mb-4">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-2xl font-bold mt-10 mb-4">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-3xl font-bold mt-12 mb-6">$1</h1>')
    // Bold and italic
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-secondary text-sm font-mono">$1</code>')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-primary hover:underline" target="_blank" rel="noopener noreferrer">$1</a>')
    // Line breaks
    .replace(/\n\n/g, '</p><p class="mb-4 leading-relaxed">')
    .replace(/\n/g, '<br />')

  // Wrap in paragraph if not already wrapped
  if (!result.startsWith('<')) {
    result = `<p class="mb-4 leading-relaxed">${result}</p>`
  }

  return result
}
