export interface DiffLine {
  kind: 'add' | 'del' | 'ctx';
  text: string;
}
export interface DiffBlockProps {
  /** Where the write lands, e.g. "Brief · Kitchen Flooring — Summary". */
  target: string;
  /** Mono receipt line, e.g. "+12 sources · summary updated". */
  summary?: string;
  lines: DiffLine[];
}
export declare function DiffBlock(props: DiffBlockProps): JSX.Element;
