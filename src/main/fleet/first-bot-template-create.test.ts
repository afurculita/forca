// Forca fork: the seam in bot-template-create.ts keeps the first-bot screen's id on the bot.
import { describe, expect, it } from 'vitest'
import { botTemplateCreation } from '../bots/create/bot-template-create'

const deps = {} as Parameters<typeof botTemplateCreation>[0]

describe('botTemplateCreation for the first-bot screen', () => {
  it('keeps the first-bot id as the bot’s template id', () => {
    const made = botTemplateCreation(deps, {
      name: 'Sidekick',
      agent: 'opencode',
      fromTemplate: { id: 'forca-first-bot@de', skills: [] }
    })
    expect(made.origin).toEqual({ templateId: 'forca-first-bot@de' })
    expect(made.params).toEqual({ name: 'Sidekick', agent: 'opencode' })
  })

  it('still makes an unknown template’s bot from its seed alone', () => {
    const made = botTemplateCreation(deps, {
      name: 'Other',
      fromTemplate: { id: 'from-a-newer-client', skills: [] }
    })
    expect(made.origin).toBeUndefined()
  })
})
