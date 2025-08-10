export type LyricLine = {
  timeMs: number
  text: string
}

export function parseLrc(lrcText: string): LyricLine[] {
  const lines = lrcText.replace(/\r/g, '').split('\n')
  let offsetMs = 0

  const offsetMatch = lrcText.match(/\[offset:([+-]?\d+)\]/i)
  if (offsetMatch) {
    const parsed = parseInt(offsetMatch[1], 10)
    if (!Number.isNaN(parsed)) {
      offsetMs = parsed
    }
  }

  const timeTagRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g

  const result: LyricLine[] = []

  for (const rawLine of lines) {
    if (!rawLine.trim()) continue
    // Skip metadata like [ti:], [ar:], [al:], [by:]
    if (/^\[(ti|ar|al|by):/i.test(rawLine)) continue

    let match: RegExpExecArray | null
    const timestamps: number[] = []

    while ((match = timeTagRegex.exec(rawLine)) !== null) {
      const minutes = parseInt(match[1], 10)
      const seconds = parseInt(match[2], 10)
      const fraction = match[3] ? match[3].padEnd(3, '0') : '000' // to ms
      const millis = parseInt(fraction, 10)
      const timeMs = minutes * 60_000 + seconds * 1_000 + millis
      timestamps.push(timeMs)
    }

    if (timestamps.length === 0) continue

    const text = rawLine.replace(timeTagRegex, '').trim()

    for (const t of timestamps) {
      const adjusted = t + offsetMs
      result.push({ timeMs: Math.max(0, adjusted), text })
    }
  }

  result.sort((a, b) => a.timeMs - b.timeMs)
  return result
}
