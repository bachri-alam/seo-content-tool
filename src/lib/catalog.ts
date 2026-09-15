import type { GenerationDepth, InternalContentType, UserContentType } from "./types";

export interface CountryOption {
  code: string; // ISO-2, used as `gl` for Google
  label: string;
  googleDomain: string;
  defaultHl: string; // default interface language
  ddgRegion: string; // DuckDuckGo `kl` region code (keyless fallback)
  location: string; // human location string for SerpApi / DataForSEO
}

export const COUNTRIES: CountryOption[] = [
  {
    code: "id",
    label: "Indonesia",
    googleDomain: "google.co.id",
    defaultHl: "id",
    ddgRegion: "id-id",
    location: "Indonesia",
  },
  {
    code: "us",
    label: "United States",
    googleDomain: "google.com",
    defaultHl: "en",
    ddgRegion: "us-en",
    location: "United States",
  },
  {
    code: "gb",
    label: "United Kingdom",
    googleDomain: "google.co.uk",
    defaultHl: "en",
    ddgRegion: "uk-en",
    location: "United Kingdom",
  },
  {
    code: "au",
    label: "Australia",
    googleDomain: "google.com.au",
    defaultHl: "en",
    ddgRegion: "au-en",
    location: "Australia",
  },
  {
    code: "ca",
    label: "Canada",
    googleDomain: "google.ca",
    defaultHl: "en",
    ddgRegion: "ca-en",
    location: "Canada",
  },
  {
    code: "sg",
    label: "Singapore",
    googleDomain: "google.com.sg",
    defaultHl: "en",
    ddgRegion: "sg-en",
    location: "Singapore",
  },
  {
    code: "my",
    label: "Malaysia",
    googleDomain: "google.com.my",
    defaultHl: "ms",
    ddgRegion: "my-en",
    location: "Malaysia",
  },
  {
    code: "ph",
    label: "Philippines",
    googleDomain: "google.com.ph",
    defaultHl: "en",
    ddgRegion: "ph-en",
    location: "Philippines",
  },
  {
    code: "th",
    label: "Thailand",
    googleDomain: "google.co.th",
    defaultHl: "th",
    ddgRegion: "th-en",
    location: "Thailand",
  },
  {
    code: "vn",
    label: "Vietnam",
    googleDomain: "google.com.vn",
    defaultHl: "vi",
    ddgRegion: "vn-en",
    location: "Vietnam",
  },
  {
    code: "in",
    label: "India",
    googleDomain: "google.co.in",
    defaultHl: "en",
    ddgRegion: "in-en",
    location: "India",
  },
  {
    code: "jp",
    label: "Japan",
    googleDomain: "google.co.jp",
    defaultHl: "ja",
    ddgRegion: "jp-jp",
    location: "Japan",
  },
  {
    code: "kr",
    label: "South Korea",
    googleDomain: "google.co.kr",
    defaultHl: "ko",
    ddgRegion: "kr-kr",
    location: "South Korea",
  },
  {
    code: "de",
    label: "Germany",
    googleDomain: "google.de",
    defaultHl: "de",
    ddgRegion: "de-de",
    location: "Germany",
  },
  {
    code: "fr",
    label: "France",
    googleDomain: "google.fr",
    defaultHl: "fr",
    ddgRegion: "fr-fr",
    location: "France",
  },
  {
    code: "es",
    label: "Spain",
    googleDomain: "google.es",
    defaultHl: "es",
    ddgRegion: "es-es",
    location: "Spain",
  },
  {
    code: "it",
    label: "Italy",
    googleDomain: "google.it",
    defaultHl: "it",
    ddgRegion: "it-it",
    location: "Italy",
  },
  {
    code: "nl",
    label: "Netherlands",
    googleDomain: "google.nl",
    defaultHl: "nl",
    ddgRegion: "nl-nl",
    location: "Netherlands",
  },
  {
    code: "br",
    label: "Brazil",
    googleDomain: "google.com.br",
    defaultHl: "pt",
    ddgRegion: "br-pt",
    location: "Brazil",
  },
  {
    code: "mx",
    label: "Mexico",
    googleDomain: "google.com.mx",
    defaultHl: "es",
    ddgRegion: "mx-es",
    location: "Mexico",
  },
  {
    code: "ae",
    label: "United Arab Emirates",
    googleDomain: "google.ae",
    defaultHl: "en",
    ddgRegion: "xa-en",
    location: "United Arab Emirates",
  },
  {
    code: "sa",
    label: "Saudi Arabia",
    googleDomain: "google.com.sa",
    defaultHl: "ar",
    ddgRegion: "xa-ar",
    location: "Saudi Arabia",
  },
  {
    code: "tr",
    label: "Turkey",
    googleDomain: "google.com.tr",
    defaultHl: "tr",
    ddgRegion: "tr-tr",
    location: "Turkey",
  },
  {
    code: "za",
    label: "South Africa",
    googleDomain: "google.co.za",
    defaultHl: "en",
    ddgRegion: "za-en",
    location: "South Africa",
  },
  {
    code: "ng",
    label: "Nigeria",
    googleDomain: "google.com.ng",
    defaultHl: "en",
    ddgRegion: "us-en",
    location: "Nigeria",
  },
  {
    code: "nz",
    label: "New Zealand",
    googleDomain: "google.co.nz",
    defaultHl: "en",
    ddgRegion: "nz-en",
    location: "New Zealand",
  },
  {
    code: "pl",
    label: "Poland",
    googleDomain: "google.pl",
    defaultHl: "pl",
    ddgRegion: "pl-pl",
    location: "Poland",
  },
  {
    code: "se",
    label: "Sweden",
    googleDomain: "google.se",
    defaultHl: "sv",
    ddgRegion: "se-sv",
    location: "Sweden",
  },
  {
    code: "ru",
    label: "Russia",
    googleDomain: "google.ru",
    defaultHl: "ru",
    ddgRegion: "ru-ru",
    location: "Russia",
  },
  {
    code: "hk",
    label: "Hong Kong",
    googleDomain: "google.com.hk",
    defaultHl: "zh-TW",
    ddgRegion: "hk-tzh",
    location: "Hong Kong",
  },
];

export interface LanguageOption {
  code: string;
  label: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: "id", label: "Bahasa Indonesia" },
  { code: "en", label: "English" },
  { code: "ms", label: "Bahasa Melayu" },
  { code: "es", label: "Spanish" },
  { code: "pt", label: "Portuguese" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "nl", label: "Dutch" },
  { code: "ar", label: "Arabic" },
  { code: "hi", label: "Hindi" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "zh", label: "Chinese (Simplified)" },
  { code: "th", label: "Thai" },
  { code: "vi", label: "Vietnamese" },
  { code: "tr", label: "Turkish" },
  { code: "ru", label: "Russian" },
  { code: "pl", label: "Polish" },
  { code: "sv", label: "Swedish" },
  { code: "tl", label: "Filipino" },
];

export interface ContentTypeOption {
  value: UserContentType;
  label: string;
  description: string;
  /** Internal SERP taxonomy entries that count as a MATCH for this choice. */
  matches: InternalContentType[];
  /** Short instruction injected into the writer prompt. */
  writerSpec: string;
}

export const CONTENT_TYPES: ContentTypeOption[] = [
  {
    value: "article",
    label: "Article",
    description: "Blog post, guide, listicle, how-to, news or review article.",
    matches: ["article", "guide", "listicle", "how_to", "news", "review", "comparison"],
    writerSpec:
      "A complete, publish-ready long-form article in Markdown with a single H1, logical H2/H3 hierarchy, short scannable paragraphs, lists and tables where useful, and an FAQ section.",
  },
  {
    value: "landing_page",
    label: "Landing Page",
    description: "Commercial page: service, product, category or money page.",
    matches: ["landing_page", "product_page", "category_page", "homepage", "tool_page"],
    writerSpec:
      "A conversion-focused landing page in Markdown: hero headline + subheadline, value proposition, benefit blocks, social proof placeholders, objection handling, feature/spec sections, multiple CTA blocks, and an FAQ section. Mark CTA copy clearly.",
  },
  {
    value: "youtube",
    label: "YouTube Title & Description",
    description: "Video title options plus an optimized description and tags.",
    matches: ["video"],
    writerSpec:
      "A YouTube package: 5 title options (max 70 characters each), a full optimized description (first 150 characters as the hook, then a detailed body with timestamps placeholders, links section and hashtags), 15-25 tags, and 3 thumbnail text ideas.",
  },
  {
    value: "forum_post",
    label: "Forum Post",
    description: "Community answer or discussion thread post (Reddit, Kaskus, Quora).",
    matches: ["forum", "qa_community"],
    writerSpec:
      "A natural, human-sounding forum post: a title/thread line, a first-person opening that establishes credibility, a genuinely helpful body written conversationally (no marketing tone), and a closing question that invites replies. Avoid corporate phrasing and avoid obvious SEO stuffing.",
  },
  {
    value: "instagram_caption",
    label: "Instagram Caption",
    description: "Caption + hook + hashtag set for an Instagram post or carousel.",
    matches: ["social_post", "video"],
    writerSpec:
      "An Instagram package: 3 hook options (first line, max 125 characters), a full caption with line breaks and emojis used tastefully, a clear CTA, 20-30 hashtags grouped by reach (broad / mid / niche), and a 5-slide carousel outline.",
  },
  {
    value: "tiktok_caption",
    label: "TikTok Caption",
    description: "Caption, hook and hashtags for a TikTok video.",
    matches: ["social_post", "video"],
    writerSpec:
      "A TikTok package: 3 hook options (first 3 seconds, spoken), a caption under 150 characters, 8-12 hashtags, a 30-45 second video script with on-screen text cues, and a CTA.",
  },
];

export const INTERNAL_TYPE_LABELS: Record<InternalContentType, string> = {
  article: "Article",
  guide: "Guide",
  listicle: "Listicle",
  how_to: "How-to",
  news: "News",
  review: "Review",
  comparison: "Comparison",
  landing_page: "Landing Page",
  product_page: "Product Page",
  category_page: "Category Page",
  homepage: "Homepage",
  tool_page: "Tool Page",
  directory: "Directory",
  forum: "Forum",
  qa_community: "Q&A Community",
  video: "Video",
  social_post: "Social Post",
  other: "Other",
};

export const INTERNAL_TYPES = Object.keys(INTERNAL_TYPE_LABELS) as InternalContentType[];

export function getCountry(code: string): CountryOption {
  return COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0];
}
export function getLanguage(code: string): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}
export function getContentType(value: string): ContentTypeOption {
  return CONTENT_TYPES.find((c) => c.value === value) ?? CONTENT_TYPES[0];
}

export interface DepthOption {
  value: GenerationDepth;
  label: string;
  description: string;
  /** Pipeline step keys this depth runs, in order. */
  steps: string[];
  estimate: string;
}

export const DEPTHS: DepthOption[] = [
  {
    value: "brief",
    label: "Brief only",
    description: "Competitor intelligence and the full SEO brief. Stops there.",
    steps: ["aggregate", "brief"],
    estimate: "fastest",
  },
  {
    value: "outline",
    label: "Brief and outline",
    description: "Adds the section by section content outline built from the brief.",
    steps: ["aggregate", "brief", "outline"],
    estimate: "short",
  },
  {
    value: "draft",
    label: "Brief, outline and draft",
    description: "Writes the first draft. Skips the quality audit and the polish pass.",
    steps: ["aggregate", "brief", "outline", "draft"],
    estimate: "longer",
  },
  {
    value: "full",
    label: "Full content with SEO QA and polish",
    description: "Everything, then audits the draft and rewrites what the audit flags.",
    steps: ["aggregate", "brief", "outline", "draft", "qa"],
    estimate: "longest",
  },
];

export function getDepth(value: string): DepthOption {
  return DEPTHS.find((d) => d.value === value) ?? DEPTHS[3];
}

export function depthRuns(depth: GenerationDepth, stepKey: string): boolean {
  return getDepth(depth).steps.includes(stepKey);
}
