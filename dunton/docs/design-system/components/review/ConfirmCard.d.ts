export interface ConfirmWrite {
  /** Icon name; defaults to "plus". */
  icon?: string;
  text: string;
}
export interface ConfirmCardProps {
  /** Names the destination, e.g. "Save to Kitchen Flooring". */
  title: string;
  /** The specific writes being confirmed — each one listed, nothing silent. */
  writes?: (ConfirmWrite | string)[];
  note?: string;
  confirmLabel?: string;
  kbd?: string;
  busy?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
}
export declare function ConfirmCard(props: ConfirmCardProps): JSX.Element;
