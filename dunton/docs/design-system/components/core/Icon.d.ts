export declare const ICON_NAMES: string[];
export interface IconProps {
  /** Kebab-case name from assets/icons (Lucide subset), e.g. "radar", "shield-alert". */
  name: string;
  size?: number;
  /** Dunton default 1.75 — matches the monoline illustration weight. */
  strokeWidth?: number;
  /** Accessible label; omitted = decorative (aria-hidden). */
  label?: string;
  style?: any;
  className?: string;
}
export declare function Icon(props: IconProps): JSX.Element;
