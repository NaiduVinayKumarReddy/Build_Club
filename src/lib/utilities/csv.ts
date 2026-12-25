const CSV_FORMULA_PREFIX = /^(?:[\t\r\n]|\s*[=+\-@])/;

export function sanitizeCsvValue(value: string | null | undefined): string {
  const raw = value ?? "";
  return CSV_FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
}

export function formatCsvCell(value: string | null | undefined): string {
  const neutralized = sanitizeCsvValue(value);
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}
