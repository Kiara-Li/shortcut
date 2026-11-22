import type { Card } from './deck'

const BRIEF: Record<string, string> = {
  scale: 'Strokes scale only with “Scale Strokes & Effects” on. Figma scales them automatically.',
  frame: 'Artboards define an area, not a container. No auto layout or nested layers.',
  duplicate: 'Copy, then Paste in Front. Illustrator’s ⌘D repeats the last transformation.',
  outlines: 'This previews paths. It doesn’t convert text to outlines.',
  'text-align-left': 'Alignment uses the selected text. Text entry keeps its native shortcuts.',
  'text-align-center': 'Alignment uses the selected text. Text entry keeps its native shortcuts.',
  'text-align-right': 'Alignment uses the selected text. Text entry keeps its native shortcuts.',
  'text-align-justify': 'Illustrator justifies with the last line aligned left.',
}

/** Existing catalog content, shortened to one or two complete sentences. */
export function learningMessage(card: Card): string {
  if (BRIEF[card.id]) return BRIEF[card.id]
  const sentences = (card.but || card.summary).split(/(?<=[.!?])\s+/)
  let message = sentences[0]
  if (sentences[1] && `${message} ${sentences[1]}`.split(/\s+/).length <= 28) message += ` ${sentences[1]}`
  return message
}

export function readingTime(message: string): number {
  return Math.min(10000, Math.max(4500, message.split(/\s+/).length * 230 + 1200))
}
