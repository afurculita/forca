export interface SegmentedOption {
  value: string;
  label?: string;
  /** Icon name; icon-only options must set title. */
  icon?: string;
  title?: string;
}
export interface SegmentedProps {
  options: SegmentedOption[];
  value: string;
  onChange?: (value: string) => void;
  /** Required for VoiceOver — names the group. */
  ariaLabel: string;
  full?: boolean;
}
export declare function Segmented(props: SegmentedProps): JSX.Element;
