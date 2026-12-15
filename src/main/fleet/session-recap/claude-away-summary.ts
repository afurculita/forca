// Forca fork: Claude Code's automatic recap ("※ recap" in the terminal) in a chat's history.
// The terminal saves it as a `system` row with subtype `away_summary`. A chat that started in the
// terminal and opens in Forca shows it like a /recap reply. Forca chats never get one by
// themselves, so the away card asks Claude with /recap (use-claude-away-recap.ts).

const CONFIG_HINT = /\s*\(turn off recaps in \/config\)\s*$/i

/** The recap text of a saved `away_summary` row, or null for any other row. */
export function forcaClaudeAwaySummaryText(row: Record<string, unknown>): string | null {
  if (
    row.type !== 'system' ||
    row.subtype !== 'away_summary' ||
    row.isSidechain === true ||
    typeof row.content !== 'string'
  ) {
    return null
  }
  // The hint points at the terminal's /config, which a Forca chat does not have.
  const text = row.content.replace(CONFIG_HINT, '').trim()
  return text ? `Recap: ${text}` : null
}
