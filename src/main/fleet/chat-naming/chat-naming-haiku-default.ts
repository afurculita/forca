// Forca fork: when the user picked no naming agent or model, Claude Haiku names chats.
// Upstream names a chat only after such a pick, so without one every chat kept its first message.
import type { GlobalSettings } from '../../../shared/settings/global-settings-types'

export const DEFAULT_NAMING_AGENT = 'claude'
// The alias is always in Orca's Claude list; the Claude CLI maps it to the newest Haiku.
export const DEFAULT_NAMING_MODEL = 'haiku'

type NamingSettings = Pick<GlobalSettings, 'sourceControlAi'>

/** True when the user chose who names chats: an agent, CLI arguments, or a model. */
function userChoseNamingAgent(settings: NamingSettings): boolean {
  const ai = settings.sourceControlAi
  const recipe = ai?.actions?.conversationName
  const choice = ai?.modelOverridesByOperation?.conversationName
  return (
    recipe?.agentId != null ||
    !!recipe?.agentArgs?.trim() ||
    Object.keys(choice?.selectedModelByAgent ?? {}).length > 0 ||
    Object.keys(choice?.selectedModelByAgentByHost ?? {}).length > 0 ||
    Object.keys(choice?.selectedThinkingByModel ?? {}).length > 0
  )
}

/** The settings with Claude Haiku as the naming agent, unless the user chose one. Nothing is saved. */
export function withHaikuNamingDefault<S extends NamingSettings>(settings: S): S {
  if (userChoseNamingAgent(settings)) {
    return settings
  }
  const ai = settings.sourceControlAi
  return {
    ...settings,
    sourceControlAi: {
      ...ai,
      actions: {
        ...ai?.actions,
        conversationName: { ...ai?.actions?.conversationName, agentId: DEFAULT_NAMING_AGENT }
      },
      modelOverridesByOperation: {
        ...ai?.modelOverridesByOperation,
        conversationName: {
          ...ai?.modelOverridesByOperation?.conversationName,
          selectedModelByAgent: { [DEFAULT_NAMING_AGENT]: DEFAULT_NAMING_MODEL }
        }
      }
    }
  }
}
