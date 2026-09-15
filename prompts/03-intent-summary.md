Determine the dominant intent behind this SERP.

Target keyword: {{keyword}}
SERP region: {{country}}
Target language: {{language}}
Content type the user wants to create: {{contentType}}

TOP ORGANIC RESULTS
{{serpBlock}}

PER-PAGE INTENT SIGNALS
{{analysisBlock}}

Return the dominant SEARCH INTENT and USER INTENT of the SERP as a whole, with a confidence percentage (0-100) reflecting how consistently the top results express that intent, and a one-to-two sentence explanation grounded in what the ranking pages actually do.

OUTPUT JSON SHAPE
{
 "searchIntent": { "primary": "<e.g. Informational, destination discovery>", "confidence": <0-100>, "explanation": "<why>" },
 "userIntent": { "primary": "<what the user is trying to accomplish>", "confidence": <0-100>, "explanation": "<why>" },
 "dominantContentType": "<the content type that dominates this SERP>"
}
