export interface ClaimCardProps {
  /** Generated text — roman, on the panel ground; the typographic opposite of QuoteBlock (P2). */
  claim: string;
  /** Tray indices, e.g. [1,4]. */
  citations?: number[];
  /** Contradicted claims are first-class — Hudson surfaces the countercase, never hides it. */
  status?: 'supported' | 'unverified' | 'contradicted';
  /** Countercase or caveat, e.g. "the benchmark favoring SDK A comes from SDK A's own blog." */
  detail?: string;
  onOpenCitation?: (index: number) => void;
}
export declare function ClaimCard(props: ClaimCardProps): JSX.Element;
