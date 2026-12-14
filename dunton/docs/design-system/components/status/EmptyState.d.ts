export interface EmptyStateProps {
  /** Monoline illustration name; card-catalog is the archival default. */
  illustration?: string;
  title: string;
  body?: string;
  /** Action node, e.g. a Button. */
  action?: any;
  width?: number;
}
export declare function EmptyState(props: EmptyStateProps): JSX.Element;
