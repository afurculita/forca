import type { TraySource } from './SourceRow';
export interface SourceTrayProps {
  /** C4 representation: 'list' (A, fused rows — default), 'grid' (B, favicon chips), 'accordion' (C, grouped by origin). */
  variant?: 'list' | 'grid' | 'accordion';
  sources: TraySource[];
  /** Grid only: overlays the rotating radar sweep while a job reads the tray (reduced-motion: hidden). */
  sweeping?: boolean;
  onToggle?: (s: TraySource) => void;
  onRemove?: (s: TraySource) => void;
  onRedact?: (s: TraySource) => void;
}
export declare function SourceTray(props: SourceTrayProps): JSX.Element;
