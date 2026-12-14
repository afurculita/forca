export interface IconButtonProps {
  /** Icon name from the Dunton icon set. */
  name: string;
  /** Required — VoiceOver label and tooltip. */
  label: string;
  /** sm = 28px (a11y floor), md = 32px. */
  size?: 'sm' | 'md';
  variant?: 'ghost' | 'neutral';
  /** Toggle state; renders aria-pressed + accent-dim active treatment. */
  active?: boolean;
  iconSize?: number;
  disabled?: boolean;
  onClick?: (e: any) => void;
}
export declare function IconButton(props: IconButtonProps): JSX.Element;
