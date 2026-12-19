const DELIMITERS = [',', ';', '\t', '|']

export function detectDelimiter(text, fileName = '') {
  if (/\.tsv$/i.test(fileName)) {
    return '\t'
  }
  const firstLine = text.split(/\r?\n/, 1)[0]
  let best = ','
  let bestCount = 0
  for (const delimiter of DELIMITERS) {
    const count = firstLine.split(delimiter).length - 1
    if (count > bestCount) {
      best = delimiter
      bestCount = count
    }
  }
  return best
}

export function parse(text, delimiter) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  let line = 1
  let rowLine = 1
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (char === '"') {
        quoted = false
      } else {
        if (char === '\n') {
          line++
        }
        cell += char
      }
    } else if (char === '"' && cell === '') {
      quoted = true
    } else if (char === delimiter) {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') {
        i++
      }
      row.push(cell)
      rows.push({ line: rowLine, cells: row })
      row = []
      cell = ''
      line++
      rowLine = line
    } else {
      cell += char
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell)
    rows.push({ line: rowLine, cells: row })
  }
  return rows.filter((parsed) => parsed.cells.some((value) => value.trim() !== ''))
}
