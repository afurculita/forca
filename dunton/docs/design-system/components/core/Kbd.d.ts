export interface KbdProps {
  /** e.g. ['⌘','⇧','S'] — joined with thin spaces. */
  keys?: string[];
  children?: any;
}
export declare function Kbd(props: KbdProps): JSX.Element;
