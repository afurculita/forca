// The one browser page: the owner approves the Mac's sign-in. No scripts, no outside assets.

export const AUTHORIZE_PATH = '/v1/desktop/auth/authorize'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const STYLE = `
  :root { color-scheme: light dark; font-family: -apple-system, system-ui, sans-serif; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: Canvas; }
  main { width: min(92vw, 24rem); padding: 2rem; border: 1px solid #8884; border-radius: 12px; }
  h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
  p { margin: 0 0 1rem; line-height: 1.4; }
  label { display: block; margin-bottom: 0.25rem; font-weight: 600; }
  input[type=password] { width: 100%; box-sizing: border-box; padding: 0.5rem; margin-bottom: 1rem; font: inherit; }
  .actions { display: flex; gap: 0.5rem; }
  button { flex: 1; padding: 0.6rem; font: inherit; border-radius: 8px; border: 1px solid #8886; cursor: pointer; }
  button[value=approve] { background: #2563eb; color: white; border-color: #2563eb; }
  .error { color: #dc2626; }
`

function layout(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${STYLE}</style>
</head>
<body><main>${body}</main></body>
</html>`
}

export function renderAuthorizePage(input: {
  requestId: string
  ownerName: string
  asksPassword: boolean
  error?: string
}): string {
  const password = input.asksPassword
    ? `<label for="password">Owner password</label>
<input id="password" name="password" type="password" autocomplete="current-password" required autofocus>`
    : ''
  const error = input.error ? `<p class="error" role="alert">${escapeHtml(input.error)}</p>` : ''
  return layout(
    'Sign in to Forca Relay',
    `<h1>Sign in to Forca Relay</h1>
<p>Forca on this Mac wants to sign in as ${escapeHtml(input.ownerName)}. It will be able to use your mobile relay.</p>
${error}
<form method="post" action="${AUTHORIZE_PATH}">
<input type="hidden" name="request" value="${escapeHtml(input.requestId)}">
${password}
<div class="actions">
<button type="submit" name="decision" value="deny" formnovalidate>Cancel</button>
<button type="submit" name="decision" value="approve">Approve</button>
</div>
</form>`
  )
}

export function renderMessagePage(title: string, message: string): string {
  return layout(title, `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>`)
}
