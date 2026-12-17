import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { create } from 'zustand'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { useTranslate } from '@/i18n/use-translate'
import { fakeLabel, type FakeResponse } from '../../../../../shared/fleet/tab-fakes'
import { EMPTY_DRAFT, draftOf, newFakeId, type FakeDraft } from './fake-draft'
import {
  pageProjectId,
  removeProjectFake,
  saveProjectFake,
  setFakeOn,
  useProjectFakes
} from './fake-responses-store'
import { FakeResponseEditor } from './FakeResponseEditor'
import { useTabNetwork } from './tab-network-store'

// Forca fork (LOCAL-274): the project's saved fake answers, each turned on or off for this tab,
// and the editor for one. Requests a turned-on fake matches get its answer, not the server's.

type Prompt = { browserPageId: string; projectId: string | null; draft: FakeDraft | null }

const useFakesPrompt = create<{ prompt: Prompt | null }>(() => ({ prompt: null }))

/** Opens the list, or the editor straight away with `draft`. */
export function openTabFakes(browserPageId: string, draft: FakeDraft | null = null): void {
  useFakesPrompt.setState({
    prompt: { browserPageId, projectId: pageProjectId(browserPageId), draft }
  })
}

function closeTabFakes(): void {
  useFakesPrompt.setState({ prompt: null })
}

function edit(prompt: Prompt, draft: FakeDraft | null): void {
  useFakesPrompt.setState({ prompt: { ...prompt, draft } })
}

function FakeList({ prompt }: { prompt: Prompt }): React.JSX.Element {
  const t = useTranslate()
  const settings = useTabNetwork(prompt.browserPageId)
  const saved = useProjectFakes(prompt.projectId)
  // Fakes on in this tab that this project does not list (another project's page) still show.
  const extra = settings.fakes.filter((fake) => !saved.some((other) => other.id === fake.id))
  const fakes = [...saved, ...extra]
  const onIds = new Set(settings.fakes.map((fake) => fake.id))
  return (
    <div className="flex flex-col gap-3">
      {fakes.length === 0 ? (
        <p className="text-[12px] text-muted-foreground">
          {t(
            'fleet.tabFakes.empty',
            'No fakes yet. Add one here, or pick a request in Network › Requests and choose Fake response.'
          )}
        </p>
      ) : (
        <ul className="flex max-h-72 flex-col gap-0.5 overflow-y-auto scrollbar-sleek">
          {fakes.map((fake) => (
            <li
              key={fake.id}
              className="flex items-center gap-2 rounded-md px-1 py-0.5 hover:bg-accent/50"
              data-forca-fake-row=""
            >
              <Checkbox
                checked={onIds.has(fake.id)}
                aria-label={t('fleet.tabFakes.onHere', 'On in this tab')}
                onCheckedChange={(checked) =>
                  void setFakeOn(prompt.browserPageId, settings, fake, checked === true)
                }
              />
              <span className="min-w-0 flex-1 truncate font-mono text-xs" title={fake.pattern}>
                {fakeLabel(fake)}
              </span>
              <Button
                type="button"
                variant="ghost-muted"
                size="icon-xs"
                aria-label={t('fleet.tabFakes.edit', 'Edit fake')}
                onClick={() => edit(prompt, draftOf(fake))}
              >
                <Pencil />
              </Button>
              <Button
                type="button"
                variant="ghost-muted"
                size="icon-xs"
                aria-label={t('fleet.tabFakes.remove', 'Delete fake')}
                onClick={() => {
                  if (prompt.projectId) {
                    removeProjectFake(prompt.projectId, fake.id)
                  }
                  void setFakeOn(prompt.browserPageId, settings, fake, false)
                }}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <DialogFooter className="sm:justify-between">
        <Button
          type="button"
          variant="ghost-muted"
          size="sm"
          onClick={() => edit(prompt, { ...EMPTY_DRAFT, id: newFakeId() })}
        >
          <Plus />
          {t('fleet.tabFakes.add', 'New fake')}
        </Button>
        <Button type="button" onClick={closeTabFakes}>
          {t('fleet.tabFakes.done', 'Done')}
        </Button>
      </DialogFooter>
    </div>
  )
}

function FakeEditorView({
  prompt,
  draft
}: {
  prompt: Prompt
  draft: FakeDraft
}): React.JSX.Element {
  const t = useTranslate()
  const settings = useTabNetwork(prompt.browserPageId)
  const [saving, setSaving] = useState(false)
  const save = (fake: FakeResponse): void => {
    if (saving) {
      return
    }
    if (prompt.projectId && !saveProjectFake(prompt.projectId, fake)) {
      toast.error(t('fleet.tabFakes.full', 'This project has too many fakes. Delete one first.'))
      return
    }
    setSaving(true)
    void setFakeOn(prompt.browserPageId, settings, fake, true).then((on) => {
      setSaving(false)
      if (on) {
        edit(prompt, null)
      }
    })
  }
  return <FakeResponseEditor initial={draft} onSave={save} onCancel={() => edit(prompt, null)} />
}

/** Mounted with the tab's address-bar chips, as the page menu closes when its item is picked. */
export function TabFakesDialog({ browserPageId }: { browserPageId: string }): React.JSX.Element {
  const t = useTranslate()
  const prompt = useFakesPrompt((state) =>
    state.prompt?.browserPageId === browserPageId ? state.prompt : null
  )
  return (
    <Dialog open={prompt !== null} onOpenChange={(next) => !next && closeTabFakes()}>
      <DialogContent className="sm:max-w-xl" data-forca-tab-fakes-dialog="">
        <DialogHeader>
          <DialogTitle>
            {prompt?.draft
              ? t('fleet.tabFakes.editTitle', 'Fake response')
              : t('fleet.tabFakes.title', 'Fake responses')}
          </DialogTitle>
          <DialogDescription>
            {t(
              'fleet.tabFakes.description',
              'Saved for this project. A fake that is on in this tab answers the tab’s matching requests itself; the server never sees them.'
            )}
          </DialogDescription>
        </DialogHeader>
        {prompt?.draft ? (
          <FakeEditorView key={prompt.draft.id} prompt={prompt} draft={prompt.draft} />
        ) : prompt ? (
          <FakeList prompt={prompt} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
