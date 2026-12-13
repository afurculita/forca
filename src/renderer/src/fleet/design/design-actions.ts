import { useAppStore } from '@/store'
import {
  DESIGN_SYSTEM_FILE,
  DESIGN_WORK_DIR,
  designEntryRelativePath,
  designManifestRelativePath,
  designStarterHtml,
  isDesignStarterHtml,
  newDesignManifest,
  parseDesignManifest,
  serializeDesignManifest,
  slugifyDesignTitle,
  uniqueDesignSlug,
  type DesignKind,
  type DesignManifest
} from '../../../../shared/fleet/design/design-artifact'
import { composeDesignRun, type DesignRunMode } from './prompt/compose-design-prompt'
import { DESIGN_CRAFT_FILES, DESIGN_CRAFT_NOTICE } from './craft/design-craft-files'
import { deliverDesignMessage, type DesignDeliveryOutcome } from './design-agent-delivery'
import {
  designWorkspacePath,
  readDesignFile,
  resolveDesignWorkspace,
  writeDesignFile,
  type DesignWorkspace
} from './design-workspace-files'

function requireWorkspace(
  worktreeId: string,
  runtimeEnvironmentId?: string | null
): DesignWorkspace {
  const workspace = resolveDesignWorkspace(worktreeId, runtimeEnvironmentId)
  if (!workspace) {
    throw new Error('This window does not list that workspace.')
  }
  return workspace
}

/** Opens a design's entry file; it renders as the Design view. */
export function openDesignTab(workspace: DesignWorkspace, slug: string): void {
  const relativePath = designEntryRelativePath(slug)
  useAppStore.getState().openFile(
    {
      filePath: designWorkspacePath(workspace, relativePath),
      relativePath,
      worktreeId: workspace.worktreeId,
      language: 'html',
      mode: 'edit'
    },
    { preview: false, focusEditor: true }
  )
}

async function takenSlugs(workspace: DesignWorkspace, base: string): Promise<Set<string>> {
  const taken = new Set<string>()
  for (let n = 1; n <= 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`
    const existing = await readDesignFile(workspace, designManifestRelativePath(slug))
    const entry = existing ?? (await readDesignFile(workspace, designEntryRelativePath(slug)))
    if (entry === null) {
      return taken
    }
    taken.add(slug)
  }
  return taken
}

export async function createDesign(args: {
  worktreeId: string
  runtimeEnvironmentId?: string | null
  title: string
  kind: DesignKind
  source: DesignManifest['source']
  /** Starting page; a placeholder when absent. */
  html?: string
}): Promise<{ workspace: DesignWorkspace; slug: string }> {
  const workspace = requireWorkspace(args.worktreeId, args.runtimeEnvironmentId)
  const title = args.title.trim() || 'Untitled design'
  const base = slugifyDesignTitle(title)
  const slug = uniqueDesignSlug(base, await takenSlugs(workspace, base))
  const manifest = newDesignManifest({ title, kind: args.kind, source: args.source })
  await writeDesignFile(
    workspace,
    designManifestRelativePath(slug),
    serializeDesignManifest(manifest)
  )
  await writeDesignFile(
    workspace,
    designEntryRelativePath(slug),
    args.html ?? designStarterHtml(title)
  )
  return { workspace, slug }
}

export async function readDesignManifest(
  workspace: DesignWorkspace,
  slug: string
): Promise<DesignManifest> {
  const text = await readDesignFile(workspace, designManifestRelativePath(slug))
  return parseDesignManifest(text ?? '', slug)
}

export async function saveDesignManifest(
  workspace: DesignWorkspace,
  slug: string,
  manifest: DesignManifest
): Promise<void> {
  await writeDesignFile(
    workspace,
    designManifestRelativePath(slug),
    serializeDesignManifest(manifest)
  )
}

export async function hasDesignSystem(workspace: DesignWorkspace): Promise<boolean> {
  return (await readDesignFile(workspace, DESIGN_SYSTEM_FILE)) !== null
}

/** Writes the craft rules every run points at. Cheap enough to refresh each run, so updates reach old workspaces. */
async function writeCraftFiles(workspace: DesignWorkspace): Promise<void> {
  await writeDesignFile(workspace, `${DESIGN_WORK_DIR}/.gitignore`, '*\n')
  await Promise.all([
    writeDesignFile(workspace, `${DESIGN_WORK_DIR}/craft/NOTICE.md`, DESIGN_CRAFT_NOTICE),
    ...DESIGN_CRAFT_FILES.map((file) =>
      writeDesignFile(workspace, `${DESIGN_WORK_DIR}/craft/${file.name}`, file.content)
    )
  ])
}

export async function startDesignRound(args: {
  worktreeId: string
  runtimeEnvironmentId?: string | null
  slug: string
  mode: DesignRunMode
  request: string
  /** The page as shown now, to tell a placeholder from a real design. */
  currentHtml: string
}): Promise<DesignDeliveryOutcome> {
  const workspace = requireWorkspace(args.worktreeId, args.runtimeEnvironmentId)
  const [manifest, designSystem] = await Promise.all([
    readDesignManifest(workspace, args.slug),
    hasDesignSystem(workspace),
    writeCraftFiles(workspace)
  ])
  const run = composeDesignRun({
    slug: args.slug,
    manifest,
    mode: args.mode,
    request: args.request,
    hasDesignSystem: designSystem,
    startsFromExistingPage: !isDesignStarterHtml(args.currentHtml)
  })
  await writeDesignFile(workspace, run.briefPath, run.brief)
  return deliverDesignMessage(args.worktreeId, run.message)
}
