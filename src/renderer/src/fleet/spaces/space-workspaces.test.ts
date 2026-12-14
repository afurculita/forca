import { describe, expect, it } from 'vitest'
import { buildSpaceCatalog } from './space-workspaces'

const worktree = (id: string, isArchived = false) => ({
  id,
  displayName: id,
  isArchived,
  isPinned: false,
  lastActivityAt: 1
})

const folder = (
  id: string,
  projectGroupId: string,
  extra: { repoIds?: string[]; isArchived?: boolean } = {}
) => ({
  id,
  name: id,
  projectGroupId,
  taskFolderMembers: (extra.repoIds ?? []).map((repoId, index) => ({
    memberId: `m${index}`,
    displayName: repoId,
    kind: 'git' as const,
    sourcePath: `/src/${repoId}`,
    checkoutPath: `/task/${repoId}`,
    relativePath: repoId,
    repoId
  })),
  isArchived: extra.isArchived ?? false,
  isPinned: false,
  lastActivityAt: 2
})

describe('space catalog', () => {
  it('puts folder and multi-repo workspaces in their project, or in their folder group', () => {
    const catalog = buildSpaceCatalog({
      repos: [
        { id: 'billing', projectGroupId: 'work' },
        { id: 'web', projectGroupId: 'work' },
        { id: 'blog', projectGroupId: null }
      ],
      projectGroups: [{ id: 'work' }, { id: 'notes' }],
      worktreesByRepo: { billing: [worktree('billing::/a'), worktree('billing::/old', true)] },
      folderWorkspaces: [
        folder('multi', 'work', { repoIds: ['web', 'billing'] }),
        folder('docs', 'work'),
        folder('journal', 'notes'),
        folder('gone', 'notes', { isArchived: true }),
        folder('lost', 'nowhere')
      ]
    })

    expect(catalog.bySpace.get('billing')?.map((entry) => entry.id)).toEqual([
      'billing::/a',
      'folder:docs'
    ])
    expect(catalog.bySpace.get('web')?.map((entry) => entry.id)).toEqual(['folder:multi'])
    expect(catalog.bySpace.get('notes')?.map((entry) => entry.id)).toEqual(['folder:journal'])
    expect(catalog.folderGroups).toEqual(['notes'])
    expect(catalog.spaceOf.get('folder:docs')).toBe('billing')
    expect(catalog.spaceOf.has('folder:gone')).toBe(false)
    expect(catalog.spaceOf.has('folder:lost')).toBe(false)
  })
})
