export interface BadgeProps {
  /** Signal tones always pair with an icon or explicit text — never color-only (a11y floor). */
  tone?: 'neutral' | 'accent' | 'ok' | 'warn' | 'error' | 'delta';
  icon?: string;
  children?: any;
}
export declare function Badge(props: BadgeProps): JSX.Element;
