import { analyze, describe } from './upc.js'
import { detectDelimiter, parse } from './csv.js'

const CODE_HEADER = /\b(upc|ean|gtin|barcode|upca|upc a|gtin14|ean13)\b/

const ERRORS = new Set(['scientific', 'not-digits', 'bad-length', 'bad-check', 'repeated', 'placeholder'])

const normalize = (header) => header.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function codeColumns(header, names) {
  if (names.length > 0) {
    const wanted = new Set(names.map(normalize))
    return header.flatMap((name, index) => (wanted.has(normalize(name)) ? [index] : []))
  }
  return header.flatMap((name, index) => (CODE_HEADER.test(normalize(name)) ? [index] : []))
}

export function checkText(text, fileName, names = []) {
  const content = text.replace(/^﻿/, '')
  const rows = parse(content, detectDelimiter(content, fileName))
  if (rows.length === 0) {
    return { columns: [], checked: 0, findings: [] }
  }
  const header = rows[0].cells
  const columns = codeColumns(header, names)
  const findings = []
  let checked = 0
  for (const row of rows.slice(1)) {
    for (const index of columns) {
      const value = row.cells[index] ?? ''
      const verdict = analyze(value)
      if (verdict.kind === 'empty') {
        continue
      }
      checked++
      if (ERRORS.has(verdict.kind) || verdict.kind === 'restored' || verdict.range) {
        findings.push({
          line: row.line,
          column: header[index].trim(),
          value: value.trim(),
          level: ERRORS.has(verdict.kind) ? 'error' : 'warning',
          message: describe(verdict),
        })
      }
    }
  }
  return { columns: columns.map((index) => header[index].trim()), checked, findings }
}
