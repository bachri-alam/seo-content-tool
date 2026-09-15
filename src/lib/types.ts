// Core domain types for the SEO Content Intelligence pipeline.

export type InternalContentType =
  | "article"
  | "guide"
  | "listicle"
  | "how_to"
  | "news"
  | "review"
  | "comparison"
  | "landing_page"
  | "product_page"
  | "category_page"
  | "homepage"
  | "tool_page"
  | "directory"
  | "forum"
  | "qa_community"
  | "video"
  | "social_post"
  | "other";

/** How far down the generation chain a job should run. */
export type GenerationDepth = "brief" | "outline" | "draft" | "full";

export type UserContentType =
  "article" | "landing_page" | "youtube" | "forum_post" | "instagram_caption" | "tiktok_caption";

export interface SerpResult {
  rank: number;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  isOrganic: true;
}

export interface Classification {
  rank: number;
  url: string;
  contentType: InternalContentType;
  confidence: number;
  reason: string;
  source: "ai" | "heuristic";
}

export interface ScrapedPage {
  rank: number;
  url: string;
  finalUrl?: string;
  domain: string;
  ok: boolean;
  error?: string;
  status?: number;
  metaTitle?: string;
  metaDescription?: string;
  canonical?: string;
  h1?: string;
  lang?: string;
  headings?: { level: number; text: string }[];
  schemaTypes?: string[];
  wordCount?: number;
  content?: string;
  publishedTime?: string;
  scrapedAt: string;
}

export interface PageAnalysis {
  rank: number;
  url: string;
  ok: boolean;
  error?: string;
  searchIntent?: string;
  userIntent?: string;
  contentType?: InternalContentType;
  contentAngle?: string;
  mainTopic?: string;
  h1?: string;
  headingStructure?: string[];
  entities?: string[];
  semanticConcepts?: string[];
  relatedQueries?: string[];
  painPoints?: string[];
  solutions?: string[];
  contentFormat?: string;
  faq?: string[];
  wordCount?: number;
  contentDepth?: string;
  uniqueValue?: string;
  weaknesses?: string[];
  contentGaps?: string[];
  geoCharacteristics?: string[];
}

export interface RankScoreLine {
  rank: number;
  url: string;
  domain: string;
  detectedType: InternalContentType;
  confidence: number;
  weight: number;
  match: boolean;
  delta: number;
  reason: string;
}

export interface ContentFitScore {
  // The user-defined score: +weight when the ranking page matches the chosen
  // content type, -weight when it does not. Range: -100 .. +100.
  score: number;
  matchedWeight: number;
  mismatchedWeight: number;
  totalWeightAvailable: number;
  matchedCount: number;
  evaluatedCount: number;
  verdict: "excellent" | "strong" | "moderate" | "weak" | "poor";
  distribution: { type: InternalContentType; count: number; percentage: number }[];
  lines: RankScoreLine[];
  recommendedUserType?: UserContentType;
  recommendedUserTypeLabel?: string;
}

export interface IntentSummary {
  searchIntent: { primary: string; confidence: number; explanation: string };
  userIntent: { primary: string; confidence: number; explanation: string };
  dominantContentType?: string;
}

export interface SeoBrief {
  topic: string;
  introSuggestion: string;
  mainKeyword: string;
  relatedKeywords: string[];
  metaTitleSuggestions: string[];
  metaDescriptionSuggestions: string[];
  h1Suggestions: string[];
  slugSuggestion: string;
  painPoints: string[];
  solutions: string[];
  searchIntent: string;
  userIntent: string;
  contentAngle: string;
  semanticQueries: string[];
  entityQueries: string[];
  contentGap: string[];
  competitorGap: string[];
  keywordCoverage: { term: string; note: string }[];
  contentFormat: string;
  headingFormat: string[];
  faq: { question: string; answerDirection: string }[];
}

export interface OutlineSection {
  heading: string;
  level: number;
  purpose: string;
  keyPoints: string[];
  entities: string[];
  queries: string[];
  recommendedWords: number;
}

export interface ContentOutline {
  title: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  slug: string;
  estimatedWordCount: number;
  sections: OutlineSection[];
  faq: { question: string; answerDirection: string }[];
  closingNote: string;
}

export interface QaReport {
  score: number;
  issues: string[];
  recommendations: string[];
  checks: { name: string; passed: boolean; note: string }[];
}

export type JobStatus =
  | "pending"
  | "searching"
  | "classifying"
  | "scraping"
  | "analyzing"
  | "scoring"
  | "awaiting_decision"
  | "aggregating"
  | "briefing"
  | "outlining"
  | "writing"
  | "optimizing"
  | "completed"
  | "failed";

export type StepStatus = "pending" | "running" | "done" | "failed" | "skipped";

export interface JobStep {
  key: string;
  label: string;
  status: StepStatus;
  detail?: string;
  startedAt?: string;
  finishedAt?: string;
}

export interface JobInput {
  keyword: string;
  country: string;
  countryLabel: string;
  contentType: UserContentType;
  contentTypeLabel: string;
  language: string;
  languageLabel: string;
  depth: GenerationDepth;
  depthLabel: string;
  deepMode: boolean;
  manualUrls?: string[];
}

export interface Job {
  id: string;
  /** The account this job belongs to. Every read and write is filtered by it. */
  userId: string;
  createdAt: string;
  updatedAt: string;
  input: JobInput;
  status: JobStatus;
  steps: JobStep[];
  serpProvider?: string;
  aiEnabled: boolean;
  serp?: SerpResult[];
  classifications?: Classification[];
  pages?: ScrapedPage[];
  analyses?: PageAnalysis[];
  score?: ContentFitScore;
  intent?: IntentSummary;
  aggregate?: Record<string, unknown>;
  brief?: SeoBrief;
  outline?: ContentOutline;
  draft?: string;
  finalContent?: string;
  qa?: QaReport;
  decision?: "continue" | "reset";
  /** Set when a person edited a generated artifact by hand. */
  editedAt?: string;
  error?: string;
  warnings: string[];
  costEstimate?: { inputTokens: number; outputTokens: number; calls: number };
}

export interface JobSummary {
  id: string;
  createdAt: string;
  status: JobStatus;
  keyword: string;
  /** Codes are carried alongside the labels so the list can be shown in either language. */
  country: string;
  contentType: string;
  language: string;
  depth?: string;
  countryLabel: string;
  contentTypeLabel: string;
  languageLabel: string;
  score?: number;
}
