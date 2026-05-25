import type { Word } from '../types'
import { cet4Bank } from '../data/cet4'
import { cet6Bank } from '../data/cet6'
import { ieltsBank } from '../data/ielts'

interface LookupEntry {
  chinese: string
  pronunciation: string
}

let dictionary: Map<string, LookupEntry> | null = null

function buildDictionary(): Map<string, LookupEntry> {
  const dict = new Map<string, LookupEntry>()

  for (const w of cet4Bank.words) {
    dict.set(w.english.toLowerCase(), { chinese: w.chinese, pronunciation: w.pronunciation })
  }
  for (const w of cet6Bank.words) {
    dict.set(w.english.toLowerCase(), { chinese: w.chinese, pronunciation: w.pronunciation })
  }
  for (const w of ieltsBank.words) {
    dict.set(w.english.toLowerCase(), { chinese: w.chinese, pronunciation: w.pronunciation })
  }

  return dict
}

export function getDictionary(): Map<string, LookupEntry> {
  if (!dictionary) {
    dictionary = buildDictionary()
  }
  return dictionary
}

export function lookupWord(word: string): LookupEntry | null {
  return getDictionary().get(word.toLowerCase().trim()) ?? null
}

export function parseWordList(raw: string): string[] {
  return raw
    .split(/[,，\s\n\r]+/)
    .map(w => w.trim().replace(/[^a-zA-Z\-']/g, ''))
    .filter(w => w.length > 0)
}

export function importWords(raw: string): Omit<Word, 'id'>[] {
  const words = parseWordList(raw)
  const seen = new Set<string>()
  const result: Omit<Word, 'id'>[] = []

  for (const word of words) {
    const lower = word.toLowerCase()
    if (seen.has(lower)) continue
    seen.add(lower)

    const entry = lookupWord(word)
    if (entry) {
      result.push({
        english: word,
        chinese: entry.chinese,
        pronunciation: entry.pronunciation,
      })
    } else {
      result.push({
        english: word,
        chinese: '',
        pronunciation: `/${word}/`,
      })
    }
  }

  return result
}
