export type Ui5ImportDelimiter = ',' | ';' | '\t'
export type Ui5ImportValue = string | number | boolean | null
export type Ui5ImportValues = Readonly<Record<string, Ui5ImportValue>>
export type Ui5ImportMapping = Readonly<Record<string, number | undefined>>

export interface Ui5ImportField {
  key: string
  label: string
  type?: 'text' | 'number' | 'boolean' | 'date'
  required?: boolean
  validate?: (value: Ui5ImportValue, row: Ui5ImportValues) => string | undefined
}

export interface Ui5ImportRow {
  line: number
  values: Ui5ImportValues
  errors: readonly string[]
  operation: 'create' | 'update'
  previous?: Ui5ImportValues
}

export interface Ui5ImportMapperProps {
  fields: readonly Ui5ImportField[]
  title?: string
  delimiter?: Ui5ImportDelimiter
  maxBytes?: number
  maxRows?: number
  matchField?: string
  existingRows?: readonly Ui5ImportValues[]
}

export interface Ui5ImportResult {
  fileName: string
  mapping: Ui5ImportMapping
  rows: readonly Ui5ImportRow[]
}

export interface Ui5ImportTable {
  headers: string[]
  records: { line: number, cells: string[] }[]
}

function detectDelimiter(text: string): Ui5ImportDelimiter {
  const counts: Record<Ui5ImportDelimiter, number> = { ',': 0, ';': 0, '\t': 0 }
  let quoted = false
  for (const character of text.replace(/^(?:[\t ]*(?:\r\n|\r|\n))+/, '')) {
    if (character === '"')
      quoted = !quoted
    else if (!quoted && (character === '\r' || character === '\n'))
      break
    else if (!quoted && (character === ',' || character === ';' || character === '\t'))
      counts[character]++
  }
  return ([',', ';', '\t'] as const).reduce((first, next) => counts[next] > counts[first] ? next : first)
}

export function parseUi5ImportTable(text: string, delimiter?: Ui5ImportDelimiter, maxRows = 10_000): Ui5ImportTable {
  const source = text.replace(/^\uFEFF/, '')
  const separator = delimiter ?? detectDelimiter(source)
  const records: Ui5ImportTable['records'] = []
  let headers: string[] | undefined
  let cells: string[] = []
  let cell = ''
  let state: 'plain' | 'quoted' | 'closed' = 'plain'
  let line = 1
  let rowStart = 1

  function appendCell() {
    cells.push(cell)
    cell = ''
    state = 'plain'
  }

  function appendRow() {
    const empty = !cells.length && state === 'plain' && !cell.trim()
    if (!empty) {
      appendCell()
      if (!headers)
        headers = cells.map(value => value.trim())
      else if (records.length >= maxRows)
        throw new Error(`This file exceeds the ${maxRows} row limit.`)
      else
        records.push({ line: rowStart, cells })
    }
    cells = []
    cell = ''
    state = 'plain'
  }

  for (let index = 0; index < source.length; index++) {
    const character = source[index]!
    const newline = character === '\r' || character === '\n'
    if (state === 'quoted') {
      if (character === '"') {
        if (source[index + 1] === '"') {
          cell += '"'
          index++
        }
        else {
          state = 'closed'
        }
      }
      else if (newline) {
        if (character === '\r' && source[index + 1] === '\n')
          index++
        cell += '\n'
        line++
      }
      else {
        cell += character
      }
    }
    else if (character === separator) {
      appendCell()
    }
    else if (newline) {
      appendRow()
      if (character === '\r' && source[index + 1] === '\n')
        index++
      rowStart = ++line
    }
    else if (state === 'closed' || (character === '"' && cell)) {
      throw new Error(`Invalid CSV quoting on line ${line}.`)
    }
    else if (character === '"') {
      state = 'quoted'
    }
    else {
      cell += character
    }
  }
  if (state === 'quoted')
    throw new Error(`An opening quote on line ${rowStart} was not closed.`)
  appendRow()
  if (!headers || !headers.some(Boolean))
    throw new Error('Add a header row with column names.')
  if (!records.length)
    throw new Error('The file contains a header but no data rows.')
  return { headers, records }
}

function normalizedHeading(text: string) {
  return text.normalize('NFD').toLocaleLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
}

export function suggestUi5ImportMapping(headers: readonly string[], fields: readonly Ui5ImportField[]): Ui5ImportMapping {
  const candidates = headers.map(normalizedHeading)
  const used = new Set<number>()
  return Object.fromEntries(fields.flatMap((field) => {
    const choices = [normalizedHeading(field.key), normalizedHeading(field.label)]
    const index = candidates.findIndex((header, index) => header && !used.has(index) && choices.includes(header))
    if (index < 0)
      return []
    used.add(index)
    return [[field.key, index]]
  }))
}

function parseValue(raw: string, field: Ui5ImportField): Ui5ImportValue {
  const value = raw.trim()
  if (!value) {
    if (field.required)
      throw new Error('A value is required.')
    return null
  }
  if (field.type === 'number') {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value) || !Number.isFinite(Number(value)))
      throw new Error('Enter a number.')
    return Number(value)
  }
  if (field.type === 'boolean') {
    if (/^(?:true|yes|1)$/i.test(value))
      return true
    if (/^(?:false|no|0)$/i.test(value))
      return false
    throw new Error('Enter true or false.')
  }
  if (field.type === 'date') {
    const date = new Date(`${value}T00:00:00Z`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.valueOf()) || !date.toISOString().startsWith(value))
      throw new Error('Enter a valid date in YYYY-MM-DD format.')
    return value
  }
  return raw
}

export function previewUi5Import(
  table: Ui5ImportTable,
  fields: readonly Ui5ImportField[],
  mapping: Ui5ImportMapping,
  matchField?: string,
  existingRows: readonly Ui5ImportValues[] = [],
): Ui5ImportRow[] {
  const existing = new Map<Ui5ImportValue, Ui5ImportValues[]>()
  if (matchField) {
    for (const row of existingRows) {
      if (!Object.hasOwn(row, matchField))
        continue
      const key = row[matchField]
      if (key === undefined || key === null)
        continue
      const matched = existing.get(key) ?? []
      matched.push(row)
      existing.set(key, matched)
    }
  }

  const keyCounts = new Map<Ui5ImportValue, number>()
  const preview = table.records.map(({ line, cells }) => {
    const errors: string[] = []
    if (cells.length !== table.headers.length)
      errors.push(`Expected ${table.headers.length} columns, found ${cells.length}.`)
    const entries: [string, Ui5ImportValue][] = []
    for (const field of fields) {
      const column = Object.hasOwn(mapping, field.key) ? mapping[field.key] : undefined
      if (column === undefined) {
        if (field.required)
          errors.push(`${field.label}: Map a source column.`)
        continue
      }
      try {
        entries.push([field.key, parseValue(cells[column] ?? '', field)])
      }
      catch (error) {
        errors.push(`${field.label}: ${error instanceof Error ? error.message : 'Invalid value.'}`)
      }
    }
    const values: Ui5ImportValues = Object.fromEntries(entries)
    for (const field of fields) {
      if (!Object.hasOwn(values, field.key) || !field.validate)
        continue
      try {
        const error = field.validate(values[field.key]!, values)
        if (error)
          errors.push(`${field.label}: ${error}`)
      }
      catch {
        errors.push(`${field.label}: Validation failed.`)
      }
    }
    const key = matchField && Object.hasOwn(values, matchField) ? values[matchField] : undefined
    let previous: Ui5ImportValues | undefined
    if (key !== undefined && key !== null) {
      keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1)
      const matches = existing.get(key) ?? []
      if (matches.length > 1)
        errors.push('The match key identifies more than one existing record.')
      else
        previous = matches[0]
    }
    return { line, values, errors, operation: previous ? 'update' as const : 'create' as const, previous, key }
  })
  return preview.map(({ key, ...record }) => {
    if (key !== undefined && key !== null && (keyCounts.get(key) ?? 0) > 1)
      record.errors.push('This match key appears more than once in the file.')
    return record
  })
}
