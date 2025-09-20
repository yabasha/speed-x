import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { SummaryResult } from './types'

const HOME = process.env.HOME || process.env.USERPROFILE || ''
const HISTORY_PATH = join(HOME, '.speed-x', 'history.json')

export async function writeHistoryRecord(data: SummaryResult) {
  const dir = dirname(HISTORY_PATH)
  await mkdir(dir, { recursive: true })
  let arr: SummaryResult[] = []
  try {
    const current = await readFile(HISTORY_PATH, 'utf8')
    arr = JSON.parse(current)
    if (!Array.isArray(arr)) arr = []
  } catch {
    // ignore
  }
  arr.push(data)
  // keep last 200 entries
  if (arr.length > 200) arr = arr.slice(arr.length - 200)
  await writeFile(HISTORY_PATH, JSON.stringify(arr, null, 2) + '\n', 'utf8')
}