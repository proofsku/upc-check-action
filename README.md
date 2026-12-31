# UPC check for CSV files

[![Test](https://github.com/proofsku/upc-check-action/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/proofsku/upc-check-action/actions/workflows/test.yml)
[![Release](https://img.shields.io/github/v/release/proofsku/upc-check-action)](https://github.com/proofsku/upc-check-action/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-12203f)](https://github.com/proofsku/upc-check-action/blob/main/LICENSE)

A GitHub Action that finds broken UPC, EAN and GTIN codes in CSV and TSV files before they reach a marketplace, a feed or a database.

It marks each bad code on its line in the pull request and lists them in the job summary:

- wrong check digit (it does not suggest a corrected code: the mistake can be in any digit)
- leading zeros lost in Excel (`36000291452` instead of `036000291452`), only when the check digit then fits
- scientific notation (`3.60003E+10`): the digits are already gone (a value that still shows every digit, like `3.6000291452E+10`, is read as the full code)
- wrong length, letters in the code, codes made of one repeated digit, placeholders like `000000000017`
- valid codes in a restricted range (prefix 02, 04 or 2) or a coupon range (prefix 05, 98 or 99), which Google Merchant Center does not accept, as warnings

## Usage

```yaml
name: Product files

on:
  pull_request:
  push:

jobs:
  upc:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: proofsku/upc-check-action@v1
```

By default it checks every `*.csv` and `*.tsv` file and every column whose header mentions UPC, EAN, GTIN or barcode. Comma, semicolon, tab and pipe separated files are read; quoted cells may hold commas and line breaks.

```yaml
      - uses: proofsku/upc-check-action@v1
        with:
          files: |
            data/products/*.csv
          columns: Item UPC, Case GTIN
          fail-on-warnings: true
```

## Inputs

| Input | Default | What it does |
| --- | --- | --- |
| `files` | `**/*.csv` and `**/*.tsv` | Glob patterns, one per line or comma separated |
| `columns` | empty | Header names of the code columns. Empty means headers that mention UPC, EAN, GTIN or barcode |
| `fail-on-warnings` | `false` | Also fail on warnings: a UPC that only lost its leading zeros, or a valid code in a range Google Merchant Center does not accept |

## Outputs

| Output | What it holds |
| --- | --- |
| `checked` | Codes checked |
| `errors` | Codes with errors |
| `warnings` | Codes that lost leading zeros or are in a restricted or coupon range |

The step fails when there is at least one error. Empty cells are skipped.

## Example

```
products.csv:3  UPC Code  036000291453  error    Wrong check digit for a UPC-A. The mistake can be in any digit, so take the code from the original source instead of changing the last digit
products.csv:4  UPC Code  36000291452   warning  Leading zeros were lost. The full UPC is 036000291452
products.csv:5  UPC Code  3.60003E+10   error    Scientific notation: Excel has already lost digits, take the code from the original source
```

## Related

- The same checks as a library for JavaScript and Python: [upc-tools](https://github.com/proofsku/upc-tools) (`npm i @proofsku/upc-tools`, `pip install proofsku-upc-tools`)
- Single codes and pasted columns in the browser: [proofsku.com/tools](https://proofsku.com/tools)

Published by [ProofSKU](https://proofsku.com). MIT license.
