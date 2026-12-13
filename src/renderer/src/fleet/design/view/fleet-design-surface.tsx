import type { ActivePluginCustomEditor } from '@/store/plugins/file-editors/plugin-custom-editors'
import { isFleetDesignEditor } from '../design-custom-editor'
import { DesignView, type DesignViewFile } from './DesignView'

/** The Design view when the toggle picked it for a loaded edit tab; null hands the file on. */
export function fleetDesignSurface(
  customEditor: ActivePluginCustomEditor | null | undefined,
  file: DesignViewFile & { id: string; mode: string },
  content: string | undefined
): React.JSX.Element | null {
  if (file.mode !== 'edit' || content === undefined || !customEditor) {
    return null
  }
  return isFleetDesignEditor(customEditor) ? (
    <DesignView key={file.id} file={file} content={content} />
  ) : null
}
