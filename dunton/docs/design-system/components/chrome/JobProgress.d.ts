export interface JobStage {
  id: string;
  /** Lowercase mono, e.g. "read", "synthesize", "cite". */
  label: string;
  state: 'pending' | 'active' | 'done' | 'error';
}
export interface JobProgressProps {
  stages: JobStage[];
  /** Live status line, e.g. "reading 8 of 12 · forum thread". Announced politely to VoiceOver. */
  note?: string;
}
export declare function JobProgress(props: JobProgressProps): JSX.Element;
