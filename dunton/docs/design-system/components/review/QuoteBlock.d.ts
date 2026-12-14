export interface QuoteCite {
  /** Source index in the tray, e.g. 4 → [S4]. */
  index: number;
  title: string;
  origin: string;
  url?: string;
}
export interface QuoteBlockProps {
  /** Verbatim source material — the only text ever set in italic on the source ground (P2). */
  quote: string;
  cite?: QuoteCite;
  /** Makes the [S#] index a jump target to the tray row. */
  onOpen?: (cite: QuoteCite) => void;
}
export declare function QuoteBlock(props: QuoteBlockProps): JSX.Element;
