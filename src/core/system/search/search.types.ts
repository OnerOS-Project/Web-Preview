export type SearchResultType = 'app' | 'setting';

export interface SearchResult {
  id: string;
  type: SearchResultType;
  title: string;
  subtitle?: string;
  icon?: string;
  /** Where the result lives, for the footer of the search panel. */
  path: string[];
  action: () => void;
}
