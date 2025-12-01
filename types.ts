export interface RelatedPossibility {
  name: string;
  hsn: string;
  rate: string;
  certaintyScore: number;
}

export interface GSTRecord {
  id: string;
  term: string; // The search term used
  hsn: string;
  rate: string; // e.g., "18%"
  description: string;
  reasoning: string;
  source: 'DATABASE' | 'AI_GENERATED';
  timestamp: number;
  
  // Confidence & Metadata
  certaintyScore?: number; // 0-100
  sourceCitation?: string;
  sourceUrl?: string;
  effectiveDate?: string;

  // Ambiguity Logic
  isAmbiguous: boolean;
  clarifyingQuestion?: string;
  options?: string[]; // Options for refinement bubbles

  // Alternative matches (if result is not ambiguous but has variants)
  relatedPossibilities?: RelatedPossibility[];
}

export interface GeminiResponse {
  hsn: string;
  rate: string;
  description: string;
  reasoning: string;
  
  certaintyScore: number;
  sourceCitation: string;
  sourceUrl?: string;
  effectiveDate: string;

  isAmbiguous: boolean;
  clarifyingQuestion?: string;
  options?: string[];
  
  relatedPossibilities?: RelatedPossibility[];
}

export interface DBConfig {
  host: string;
  port: string;
  database: string;
  user: string;
  password: string;
}

export type FetchStatus = 'IDLE' | 'LOADING' | 'SUCCESS' | 'ERROR';
