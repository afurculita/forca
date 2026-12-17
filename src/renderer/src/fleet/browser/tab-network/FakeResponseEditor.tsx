import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import {
  FAKE_METHODS,
  MAX_FAKE_BODY_CHARS,
  fakeProblem,
  type FakeResponse
} from '../../../../../shared/fleet/tab-fakes'
import { fakeOfDraft, type FakeDraft } from './fake-draft'

// Forca fork (LOCAL-274): the fields of one fake answer: which requests, and what they get.

function problemText(t: Translate, draft: FakeDraft): string | null {
  const fake = fakeOfDraft(draft)
  const problem = fake ? fakeProblem(fake) : 'header'
  switch (problem) {
    case null:
      return null
    case 'pattern':
      return t(
        'fleet.tabFakes.problem.pattern',
        'The address is a path such as /api/cart, or a full http(s) address. * stands for any text.'
      )
    case 'status':
    case 'method':
      return t('fleet.tabFakes.problem.status', 'The status is a number from 100 to 599.')
    case 'header':
      return t(
        'fleet.tabFakes.problem.header',
        'Write one header per line as Name: value. Host and Content-Length are set for you.'
      )
    case 'body':
      return t(
        'fleet.tabFakes.problem.body',
        'The body is too long (at most {{count}} characters).',
        {
          count: MAX_FAKE_BODY_CHARS
        }
      )
  }
}

function formatJson(body: string): string | null {
  try {
    return JSON.stringify(JSON.parse(body), null, 2)
  } catch {
    return null
  }
}

export function FakeResponseEditor({
  initial,
  onSave,
  onCancel
}: {
  initial: FakeDraft
  onSave: (fake: FakeResponse) => void
  onCancel: () => void
}): React.JSX.Element {
  const t = useTranslate()
  const [draft, setDraft] = useState(initial)
  const update = (change: Partial<FakeDraft>): void => setDraft((old) => ({ ...old, ...change }))
  const filled = draft.pattern.trim() !== ''
  const problem = filled ? problemText(t, draft) : null
  const formatted = formatJson(draft.body)
  const methods = FAKE_METHODS.some((method) => method === draft.method)
    ? FAKE_METHODS
    : [...FAKE_METHODS, draft.method]

  return (
    <form
      className="flex flex-col gap-3"
      data-forca-fake-editor=""
      onSubmit={(event) => {
        event.preventDefault()
        // Inside the address bar's form in React's tree: its submit must not reach that form.
        event.stopPropagation()
        const fake = fakeOfDraft(draft)
        if (fake && filled && !problem) {
          onSave(fake)
        }
      }}
    >
      <div className="flex items-center gap-1.5">
        <Select value={draft.method} onValueChange={(method) => update({ method })}>
          <SelectTrigger
            size="xs"
            className="w-24 shrink-0"
            aria-label={t('fleet.tabFakes.method', 'Method')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {methods.map((method) => (
              <SelectItem key={method} value={method}>
                {method === 'ANY' ? t('fleet.tabFakes.anyMethod', 'Any') : method}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          variant="code"
          className="h-7 min-w-0 flex-1"
          value={draft.pattern}
          autoFocus
          spellCheck={false}
          autoComplete="off"
          placeholder={t('fleet.tabFakes.patternPlaceholder', '/api/cart')}
          aria-label={t('fleet.tabFakes.pattern', 'Address')}
          onChange={(event) => update({ pattern: event.target.value })}
        />
        <Input
          variant="code"
          className="h-7 w-16 shrink-0"
          value={draft.status}
          inputMode="numeric"
          autoComplete="off"
          aria-label={t('fleet.tabFakes.status', 'Status')}
          onChange={(event) => update({ status: event.target.value })}
        />
      </div>
      <Textarea
        variant="code"
        className="min-h-12"
        rows={2}
        value={draft.headers}
        spellCheck={false}
        placeholder={t('fleet.tabFakes.headersPlaceholder', 'Content-Type: application/json')}
        aria-label={t('fleet.tabFakes.headers', 'Headers')}
        onChange={(event) => update({ headers: event.target.value })}
      />
      <div className="flex flex-col gap-1">
        <Textarea
          variant="code"
          className="max-h-72 min-h-32"
          rows={8}
          value={draft.body}
          spellCheck={false}
          placeholder={t('fleet.tabFakes.bodyPlaceholder', '{ "items": [] }')}
          aria-label={t('fleet.tabFakes.body', 'Body')}
          onChange={(event) => update({ body: event.target.value })}
        />
        {formatted !== null && formatted !== draft.body ? (
          <Button
            type="button"
            variant="ghost-muted"
            size="xs"
            className="self-start"
            onClick={() => update({ body: formatted })}
          >
            {t('fleet.tabFakes.formatJson', 'Format JSON')}
          </Button>
        ) : null}
      </div>
      {problem ? <p className="text-[12px] text-status-warning-text">{problem}</p> : null}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t('fleet.tabFakes.back', 'Back')}
        </Button>
        <Button type="submit" disabled={!filled || problem !== null}>
          {t('fleet.tabFakes.saveOn', 'Save and turn on')}
        </Button>
      </DialogFooter>
    </form>
  )
}
