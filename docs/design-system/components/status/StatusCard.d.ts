export interface StatusCardProps {
  /** offline (companion lost) · provider (engine 500) · revoked (Notion 403) · missing (404) · rate (429) · outage (503). Each ships default illustration + copy. */
  kind: 'offline' | 'provider' | 'revoked' | 'missing' | 'rate' | 'outage';
  /** Copy overrides — defaults follow the voice: fact + next action, never blame. */
  title?: string;
  body?: string;
  /** Mono line, e.g. "error 429 · retry in 42 s". */
  detail?: string;
  cta?: string;
  onAction?: () => void;
  /** Extra node beside the CTA, e.g. a ghost "View kept draft". */
  secondary?: any;
  compact?: boolean;
}
export declare function StatusCard(props: StatusCardProps): JSX.Element;
export declare const STATUS_KINDS: Record<string, {ill: string; title: string; body: string; cta: string; icon: string; detail: string}>;
