// The Design view joins the editor's custom-editor toggle as a built-in entry, so a design's
// index.html opens as the design with Source one click away, and the pick is remembered per file.
import type { ActivePluginCustomEditor } from '@/store/plugins/file-editors/plugin-custom-editors'
import { isDesignEntryPath } from '../../../../shared/fleet/design/design-artifact'

export const FLEET_DESIGN_EDITOR_KEY = 'forca:design'

const FLEET_DESIGN_EDITOR: ActivePluginCustomEditor = {
  id: 'design',
  title: 'Design',
  extensions: ['.html'],
  filenames: ['index.html'],
  priority: 'default',
  contentKind: 'text',
  frame: 'any',
  key: FLEET_DESIGN_EDITOR_KEY,
  pluginKey: FLEET_DESIGN_EDITOR_KEY,
  pluginName: 'Forca'
}

export function isFleetDesignEditor(editor: Pick<ActivePluginCustomEditor, 'key'>): boolean {
  return editor.key === FLEET_DESIGN_EDITOR_KEY
}

/** Puts the Design view first for design entry files; leaves every other file untouched. */
export function withFleetDesignEditor<T extends { customEditors: ActivePluginCustomEditor[] }>(
  result: T,
  filePath: string | undefined
): T {
  if (!filePath || !isDesignEntryPath(filePath)) {
    return result
  }
  return { ...result, customEditors: [FLEET_DESIGN_EDITOR, ...result.customEditors] }
}
