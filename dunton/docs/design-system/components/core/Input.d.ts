export interface InputProps {
  icon?: string;
  /** Required when no visible label. */
  ariaLabel?: string;
  placeholder?: string;
  value?: string;
  onChange?: (e: any) => void;
  onKeyDown?: (e: any) => void;
  autoFocus?: boolean;
  /** Trailing node, e.g. a Kbd hint. */
  trailing?: any;
  style?: any;
}
export declare function Input(props: InputProps): JSX.Element;
