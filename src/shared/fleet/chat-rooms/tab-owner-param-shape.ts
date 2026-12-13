import { OptionalString } from '../../rpc-contract/rpc-param-primitives'

/** Forca fork: fields added to `browser.tabCreate`'s params. Older hosts drop them, which is safe. */
export function fleetTabOwnerParamShape() {
  return { ownerAgentSessionId: OptionalString, ownerTabId: OptionalString }
}
