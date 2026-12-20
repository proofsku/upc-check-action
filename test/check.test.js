import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkText, codeColumns } from '../dist/check.js'
import { parse } from '../dist/csv.js'

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')

test('finds every kind of broken code with its line', () => {
  const result = checkText(fixture('products.csv'), 'products.csv')

  assert.deepEqual(result.columns, ['UPC Code'])
  assert.equal(result.checked, 5)
  assert.deepEqual(
    result.findings.map((finding) => [finding.line, finding.level, finding.value]),
    [
      [3, 'error', '036000291453'],
      [4, 'warning', '36000291452'],
      [5, 'error', '3.60003E+10'],
      [7, 'error', '1111111111111'],
    ],
  )
  assert.doesNotMatch(result.findings[0].message, /036000291452/)
})

test('placeholders are errors and restricted or coupon ranges are warnings', () => {
  const result = checkText('UPC\n000000000017\n212345678909\n512345678900\n036000291452\n', 'codes.csv')

  assert.deepEqual(
    result.findings.map((finding) => [finding.line, finding.level]),
    [
      [2, 'error'],
      [3, 'warning'],
      [4, 'warning'],
    ],
  )
  assert.match(result.findings[1].message, /restricted range/)
})

test('clean tab separated file has no findings', () => {
  const result = checkText(fixture('clean.tsv'), 'clean.tsv')

  assert.deepEqual(result.columns, ['gtin'])
  assert.equal(result.checked, 2)
  assert.deepEqual(result.findings, [])
})

test('named columns override header detection', () => {
  assert.deepEqual(codeColumns(['Item', 'Code', 'UPC'], ['code']), [1])
  assert.deepEqual(codeColumns(['Item', 'Code', 'UPC'], []), [2])
  assert.deepEqual(codeColumns(['Supplier', 'Description'], []), [])
})

test('quoted cells keep delimiters and line breaks and lines stay right', () => {
  const rows = parse('a,b\n"x, y","line\nbreak"\nz,1\n', ',')

  assert.deepEqual(rows.map((row) => [row.line, row.cells]), [
    [1, ['a', 'b']],
    [2, ['x, y', 'line\nbreak']],
    [4, ['z', '1']],
  ])
})

test('semicolon files and byte order mark are read', () => {
  const result = checkText('﻿Name;EAN\nA;4006381333931\nB;4006381333932\n', 'eu.csv')

  assert.equal(result.checked, 2)
  assert.equal(result.findings.length, 1)
  assert.equal(result.findings[0].line, 3)
})
