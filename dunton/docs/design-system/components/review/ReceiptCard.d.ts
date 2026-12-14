export interface ReceiptCardProps {
  /** e.g. "12 sources · 1 summary · 2 open questions". */
  counts: string;
  brief: string;
  /** e.g. "21:42 · notion.so/kitchen-flooring". */
  time?: string;
  url?: string;
  onCopy?: () => void;
  /** Peak-end entrance (reduced-motion aware). */
  animate?: boolean;
}
export declare function ReceiptCard(props: ReceiptCardProps): JSX.Element;
