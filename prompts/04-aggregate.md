You are a God-level SEO Researcher. Analyse and study, in detail and comprehensively, the top {{contentType}}-competing pages that WIN the target keyword "{{keyword}}" in the Google SERP region {{country}}.

Examine and compare, across all pages below:
- patterns shared by the winners
- title writing style, meta title and meta description patterns
- the whole content body and what it actually delivers
- search intent and user intent served
- entities and semantic concepts
- content angle
- pain points discussed
- solutions offered
- content format and heading format
- slug patterns
- content length
- keyword usage similarity across pages (report as coverage patterns, never as a stuffing target)
- entity overlap between pages
- query overlap between pages
- related keywords that surface repeatedly
- FAQ sections (if any)

Explain what makes these pages the winners for "{{keyword}}", then find the GAPS that can be filled, and turn everything above into a benchmark that will strengthen the SEO and GEO (generative engine optimisation) of MY {{contentType}} written in {{language}}.

CONTEXT
Deterministic content-type fit score for the user's chosen type ({{contentType}}): {{fitScore}}
SERP content-type distribution: {{distribution}}

Do NOT blindly imitate the competitors. Identify the pattern, then identify how to outperform it.

COMPETITOR CORPUS (rank order, separated by ***)
{{corpus}}

OUTPUT JSON SHAPE, every field required, arrays may be empty but must be present:
{
 "dominantSearchIntent": "",
 "dominantUserIntent": "",
 "dominantContentType": "",
 "dominantContentAngle": "",
 "commonTopics": [],
 "commonEntities": [],
 "commonSemanticConcepts": [],
 "commonQueries": [],
 "commonPainPoints": [],
 "commonSolutions": [],
 "headingPatterns": [],
 "contentFormats": [],
 "faqTopics": [],
 "typicalContentDepth": "<typical word count range and depth>",
 "titlePatterns": [],
 "metaTitlePatterns": [],
 "metaDescriptionPatterns": [],
 "slugPatterns": [],
 "keywordAndEntityOverlap": ["<term>, appears in N/10 pages"],
 "contentGaps": ["<what no competitor covers well>"],
 "competitorGaps": ["<rank/domain specific weakness that can be beaten>"],
 "opportunities": [],
 "geoOpportunities": ["<how to become the cited source in AI answers>"],
 "differentiationStrategy": ""
}
