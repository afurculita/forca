import { defineFixture } from '../../../component-fixtures/component-fixture'
import { ActiveSettingsSectionProvider } from '@/components/settings/section-layout/SettingsSection'
import { DEFAULT_WEB_SHORTCUTS } from '../web-shortcuts'
import { useWebShortcuts } from '../web-shortcuts-store'
import { CommandBoxSettingsSection } from './CommandBoxSettingsSection'
import { COMMAND_BOX_SETTINGS_SECTION_ID } from './command-box-settings-search'

/** The built-ins, one hidden, plus a shortcut of the user's own tied to a space. */
function sampleList(): void {
  useWebShortcuts.setState({
    shortcuts: [
      ...DEFAULT_WEB_SHORTCUTS.map((shortcut) =>
        shortcut.id === 'npm' ? { ...shortcut, hidden: true } : { ...shortcut }
      ),
      {
        id: 'custom-issues',
        keyword: 'fi',
        name: 'Forca issues',
        url: 'https://github.com/example/forca/issues?q=%s',
        opensIn: 'page',
        builtIn: false,
        hidden: false,
        spaceId: 'space-gone'
      }
    ]
  })
}

export const shortcuts = defineFixture({
  width: 720,
  setup: sampleList,
  render: () => (
    <ActiveSettingsSectionProvider value={COMMAND_BOX_SETTINGS_SECTION_ID}>
      <CommandBoxSettingsSection />
    </ActiveSettingsSectionProvider>
  )
})

/** The add form open, after Save with a keyword that starts with a sigil. */
export const addingWithProblem = defineFixture({
  width: 720,
  setup: sampleList,
  render: () => (
    <ActiveSettingsSectionProvider value={COMMAND_BOX_SETTINGS_SECTION_ID}>
      <CommandBoxSettingsSection />
    </ActiveSettingsSectionProvider>
  ),
  interact: async (frame) => {
    const add = [...frame.querySelectorAll('button')].find((b) => b.textContent === 'Add shortcut')
    add?.click()
    await new Promise((resolve) => setTimeout(resolve, 50))
    const form = frame.querySelector<HTMLFormElement>('[data-testid="web-shortcut-form"]')
    const keyword = form?.querySelector<HTMLInputElement>('input')
    if (keyword) {
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setValue?.call(keyword, '#iss')
      keyword.dispatchEvent(new Event('input', { bubbles: true }))
    }
    await new Promise((resolve) => setTimeout(resolve, 50))
    form?.requestSubmit()
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
})
