/** A plain object's fields, or null. For JSON read from files and scripts Forca does not control. */
export function jsonRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }
  return Object.fromEntries(Object.entries(value))
}
