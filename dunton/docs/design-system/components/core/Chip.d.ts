export interface ChipProps {
  /** 'suggest' — an AI suggestion with explicit accept/dismiss (never auto-applied, P3). 'context' — a static neutral capsule. */
  tone?: 'suggest' | 'context';
  icon?: string;
  /** Accept handler; renders the check action. */
  onAccept?: () => void;
  /** Dismiss handler; renders the x action. */
  onDismiss?: () => void;
  children?: any;
}
export declare function Chip(props: ChipProps): JSX.Element;
