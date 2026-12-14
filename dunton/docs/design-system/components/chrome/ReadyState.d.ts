export interface ReadyStateProps {
  /** C5 grammar: 'dotline' (A, one-line mono), 'chips' (B, segmented capsules), 'block' (C, two-row context block — the lead). */
  variant?: 'dotline' | 'chips' | 'block';
  sources: number;
  project: string;
  /** Long names ellipsize, e.g. "Acme interview prep — infra questions round 2". */
  brief: string;
  engine: string;
  /** Present = segments become click targets for deviation pickers (P3: pickers only on deviation). */
  onPick?: (part: 'project' | 'brief' | 'engine') => void;
}
export declare function ReadyState(props: ReadyStateProps): JSX.Element;
