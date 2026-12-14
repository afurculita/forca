export declare const ILLUSTRATION_NAMES: string[];
export interface IllustrationProps {
  /** 'theodolite' | 'benchmark-stone' | 'contour-station' | 'card-catalog' | 'signal-meter' | 'compass-rose' | 'patch-cable' | 'meter-pegged' | 'key-tag' | 'catalog-gap' | 'hourglass' | 'semaphore' */
  name: string;
  /** Rendered width; 160 survives the 360px sidebar. Height is width×0.75. */
  width?: number;
  label?: string;
  style?: any;
  className?: string;
}
export declare function Illustration(props: IllustrationProps): JSX.Element;
