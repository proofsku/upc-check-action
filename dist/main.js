import { appendFileSync, globSync, readFileSync } from 'node:fs'
import { checkText } from './check.js'

const SUMMARY_ROWS = 100

const input = (name, fallback = '') => {
  const value = process.env[`INPUT_${name.toUpperCase()}`]
  return value === undefined || value.trim() === '' ? fallback : value.trim()
}

const list = (value) =>
  value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter((item) => item !== '')

const escapeData = (text) => text.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')

const escapeProperty = (text) => escapeData(text).replace(/:/g, '%3A').replace(/,/g, '%2C')

const cellText = (text) => text.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')

function append(variable, text) {
  const target = process.env[variable]
  if (target) {
    appendFileSync(target, text)
  }
}

function run() {
  const patterns = list(input('files', '**/*.csv\n**/*.tsv'))
  const names = list(input('columns'))
  const failOnWarnings = input('fail-on-warnings', 'false').toLowerCase() === 'true'
  const files = [...new Set(globSync(patterns))]
    .filter((file) => !/(^|\/)(node_modules|\.git)\//.test(file))
    .sort()

  let checked = 0
  let errors = 0
  let warnings = 0
  const rows = []
  for (const file of files) {
    const result = checkText(readFileSync(file, 'utf8'), file, names)
    if (result.columns.length === 0) {
      console.log(`${file}: no UPC, EAN, GTIN or barcode column, skipped`)
      continue
    }
    console.log(`${file}: ${result.checked} codes in ${result.columns.join(', ')}`)
    checked += result.checked
    for (const finding of result.findings) {
      if (finding.level === 'error') {
        errors++
      } else {
        warnings++
      }
      const title = `${finding.column} ${finding.value}`
      console.log(
        `::${finding.level} file=${escapeProperty(file)},line=${finding.line},title=${escapeProperty(title)}::${escapeData(finding.message)}`,
      )
      rows.push(`| ${cellText(file)}:${finding.line} | ${cellText(finding.column)} | \`${cellText(finding.value)}\` | ${finding.level} | ${cellText(finding.message)} |`)
    }
  }

  const lines = [
    '## UPC check',
    '',
    `${files.length} file(s), ${checked} code(s) checked: ${errors} error(s), ${warnings} warning(s).`,
    '',
  ]
  if (rows.length > 0) {
    lines.push('| Where | Column | Value | Level | What is wrong |', '| --- | --- | --- | --- | --- |', ...rows.slice(0, SUMMARY_ROWS))
    if (rows.length > SUMMARY_ROWS) {
      lines.push('', `${rows.length - SUMMARY_ROWS} more in the log.`)
    }
    lines.push('', 'Fix single codes in the browser: https://proofsku.com/tools')
  }
  append('GITHUB_STEP_SUMMARY', `${lines.join('\n')}\n`)
  append('GITHUB_OUTPUT', `checked=${checked}\nerrors=${errors}\nwarnings=${warnings}\n`)
  console.log(`${checked} code(s) checked: ${errors} error(s), ${warnings} warning(s)`)
  if (errors > 0 || (failOnWarnings && warnings > 0)) {
    process.exitCode = 1
  }
}

run()
