export interface TraySource {
  id: string;
  title: string;
  /** Domain, e.g. "flooringsupply.com". */
  origin: string;
  /** Favicon URL; falls back to the globe icon (or `icon`). */
  favicon?: string;
  icon?: string;
  /** Payload size, e.g. "48 KB". */
  size?: string;
  state?: 'included' | 'excluded';
  /** Exclusion reason shown in the meta line, e.g. "login page". */
  reason?: string;
  /** Sensitivity label — rendered as icon + text, never color-only. */
  sensitivity?: string;
  redacted?: boolean;
  duplicate?: boolean;
}
export interface SourceRowProps {
  source: TraySource;
  /** Include/exclude from the sweep. */
  onToggle?: (s: TraySource) => void;
  /** Remove from the tray (local only — Dunton never deletes remote data). */
  onRemove?: (s: TraySource) => void;
  onRedact?: (s: TraySource) => void;
}
export declare function SourceRow(props: SourceRowProps): JSX.Element;
