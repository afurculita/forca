// Forca fork: the runtime's project list, kept from the first chat task read, for reads that run
// outside a runtime call (a chat's agent start, chat-task-env.ts).
import type { Repo } from '../../../shared/repository/repo-types'

let listRepos: (() => Repo[]) | null = null

export function rememberChatTaskRepos(list: () => Repo[]): void {
  listRepos ??= list
}

export function chatTaskRepos(): (() => Repo[]) | null {
  return listRepos
}
