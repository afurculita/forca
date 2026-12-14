export interface HUDShellProps {
  /** The three architecture-bound layouts: docked sidebar 360px · floating 380×480 · bottom drawer 40vh. Morphs animate with the needle ease. */
  layout?: 'sidebar' | 'floating' | 'drawer';
  /** Hybrid vibrancy: translucent chrome (default). Reading surfaces inside stay opaque. false = fully opaque fallback. */
  glass?: boolean;
  /** Subtle paper-grain material overlay. */
  grain?: boolean;
  /** Persistent chrome zone (ReadyState / JobProgress live here). */
  header?: any;
  footer?: any;
  children?: any;
  style?: any;
  className?: string;
}
export declare function HUDShell(props: HUDShellProps): JSX.Element;
