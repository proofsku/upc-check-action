# UPC check for CSV files

A GitHub Action that finds broken UPC, EAN and GTIN codes in CSV and TSV files before they reach a marketplace, a feed or a database.

It marks each bad code on its line in the pull request and lists them in the job summary:

- wrong check digit, with the code it should be
- leading zeros lost in Excel (`36000291452` instead of `036000291452`), only when the check digit then fits
- scientific notation (`3.60003E+10`): the digits are already gone
- wrong length, letters in the code, codes made of one repeated digit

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
| `fail-on-warnings` | `false` | Also fail when a UPC only lost its leading zeros |

## Outputs

| Output | What it holds |
| --- | --- |
| `checked` | Codes checked |
| `errors` | Codes with errors |
| `warnings` | Codes that lost leading zeros |

The step fails when there is at least one error. Empty cells are skipped.

## Example

```
products.csv:3  UPC Code  036000291453  error    Wrong check digit for a UPC-A. With the right check digit it would be 036000291452
products.csv:4  UPC Code  36000291452   warning  Leading zeros were lost. The full UPC is 036000291452
products.csv:5  UPC Code  3.60003E+10   error    Scientific notation: Excel has already lost digits, take the code from the original source
```

## Related

- The same checks as a library for JavaScript and Python: [upc-tools](https://github.com/proofsku/upc-tools) (`npm i @proofsku/upc-tools`, `pip install proofsku-upc-tools`)
- Single codes and pasted columns in the browser: [proofsku.com/tools](https://proofsku.com/tools)

Published by [ProofSKU](https://proofsku.com). MIT license.
