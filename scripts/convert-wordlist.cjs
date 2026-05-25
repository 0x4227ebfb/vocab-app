const fs = require('fs')
const path = require('path')

// Map of existing words from current data files (to preserve IPA, roots, mnemonics)
function loadExistingWords(dataDir) {
  const map = new Map()
  const files = ['cet4.ts', 'cet6.ts', 'ielts.ts']
  for (const file of files) {
    const filePath = path.resolve(dataDir, file)
    if (!fs.existsSync(filePath)) continue
    const content = fs.readFileSync(filePath, 'utf8')
    // Parse existing entries
    const entryRegex = /\{\s*english:\s*'([^']+)'\s*,\s*chinese:\s*'([^']*)'\s*,\s*pronunciation:\s*'([^']*)'(.*?)\s*\}/gs
    let match
    while ((match = entryRegex.exec(content)) !== null) {
      const english = match[1]
      const chinese = match[2]
      const pronunciation = match[3]
      const rest = match[4] || ''
      // Extract roots if present
      const rootsMatch = rest.match(/roots:\s*(\[[\s\S]*?\])/)
      const mnemonicMatch = rest.match(/mnemonic:\s*'([^']*)'/)
      map.set(english.toLowerCase(), {
        chinese,
        pronunciation,
        roots: rootsMatch ? rootsMatch[1] : null,
        mnemonic: mnemonicMatch ? mnemonicMatch[1] : null,
      })
    }
  }
  return map
}

function extractPartOfSpeech(translations) {
  if (!translations || translations.length === 0) return undefined
  const types = [...new Set(translations.map(t => t.type).filter(Boolean))]
  if (types.length === 0) return undefined
  return types.join(', ')
}

function extractChinese(translations) {
  if (!translations || translations.length === 0) return ''
  return translations.map(t => t.translation).join('；')
}

function processWordList(config) {
  const { input, output, bankId, bankName, bankDesc, existingMap } = config
  const inputPath = path.resolve(__dirname, input)
  const outputPath = path.resolve(__dirname, '..', 'src', 'data', output)

  console.log(`\nProcessing ${input}...`)
  const raw = JSON.parse(fs.readFileSync(inputPath, 'utf8'))
  console.log(`  Source words: ${raw.length}`)

  const seen = new Set()
  const words = []

  for (const entry of raw) {
    const english = entry.word.trim()
    if (!english || english.length < 2 || seen.has(english.toLowerCase())) continue
    seen.add(english.toLowerCase())

    const chinese = extractChinese(entry.translations)
    if (!chinese) continue

    const pos = extractPartOfSpeech(entry.translations)
    const existing = existingMap.get(english.toLowerCase())

    const word = {
      english,
      chinese,
      // Use existing IPA if available, otherwise fallback
      pronunciation: existing?.pronunciation || `/${english}/`,
    }
    if (existing?.roots) word._roots = existing.roots
    if (existing?.mnemonic) word._mnemonic = existing.mnemonic
    if (pos) word.partOfSpeech = pos

    words.push(word)
  }

  console.log(`  Unique words: ${words.length}`)

  // Generate TypeScript
  const lines = []
  lines.push(`import type { Word, WordBank } from '../types'`)
  lines.push('')
  lines.push(`const rawWords: Omit<Word, 'id'>[] = [`)

  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    const comma = i < words.length - 1 ? ',' : ''
    const eng = w.english.replace(/'/g, "\\'").replace(/\\/g, '\\\\')
    const chn = w.chinese.replace(/'/g, "\\'")
    const pron = w.pronunciation.replace(/'/g, "\\'")
    const pos = w.partOfSpeech ? `, partOfSpeech: '${w.partOfSpeech.replace(/'/g, "\\'")}'` : ''
    const roots = w._roots ? `, roots: ${w._roots}` : ''
    const mn = w._mnemonic ? `, mnemonic: '${w._mnemonic.replace(/'/g, "\\'")}'` : ''
    lines.push(`  { english: '${eng}', chinese: '${chn}', pronunciation: '${pron}'${pos}${roots}${mn} }${comma}`)
  }

  lines.push(']')
  lines.push('')
  lines.push(`export const ${bankId}Bank: WordBank = {`)
  lines.push(`  id: '${bankId}',`)
  lines.push(`  name: '${bankName}',`)
  lines.push(`  description: '${bankDesc}',`)
  lines.push(`  isBuiltin: true,`)
  lines.push(`  createdAt: Date.now(),`)
  lines.push(`  updatedAt: Date.now(),`)
  lines.push(`  words: rawWords.map((w, i) => ({ ...w, id: \`${bankId}-\${i}\` })),`)
  lines.push(`}`)
  lines.push('')

  fs.writeFileSync(outputPath, lines.join('\n'), 'utf8')
  const sizeKb = (fs.statSync(outputPath).size / 1024).toFixed(1)
  console.log(`  Written ${words.length} words (${sizeKb} KB) → ${output}`)

  return words.length
}

// --- Main ---
const dataDir = path.resolve(__dirname, '..', 'src', 'data')
const existingMap = loadExistingWords(dataDir)
console.log(`Loaded ${existingMap.size} existing words with metadata`)

const configs = []

// Check what input files exist
if (fs.existsSync(path.resolve(__dirname, 'cet4_full_raw.json'))) {
  configs.push({
    input: 'cet4_full_raw.json', output: 'cet4.ts', bankId: 'cet4',
    bankName: 'CET-4 四级词汇', bankDesc: '大学英语四级词汇（完整版）', existingMap,
  })
}

let total = 0
for (const cfg of configs) {
  total += processWordList(cfg)
}

console.log(`\nDone! Total words processed: ${total}`)
