export interface ButtonProps {
  /** Visual weight. Dunton defaults to neutral; exactly one primary per zone. */
  variant?: 'primary' | 'neutral' | 'ghost' | 'danger';
  /** Zone-hued filled button (implies primary weight): teal tray, sunflower review, coral receipt, deep-violet status. Use inside that zone only. */
  tone?: 'tray' | 'review' | 'receipt' | 'status';
  size?: 'md' | 'sm';
  /** Icon name from the Dunton icon set (see Icon). */
  icon?: string;
  /** Shortcut hint rendered as a kbd chip, e.g. "⌘⇧S". */
  kbd?: string;
  /** Swaps the icon for a spinner; keep the label. */
  loading?: boolean;
  full?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
  onClick?: (e: any) => void;
  children?: any;
}
export declare function Button(props: ButtonProps): JSX.Element;
