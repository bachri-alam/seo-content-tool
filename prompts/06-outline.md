You are a consultant-level SEO content strategist. Build a detailed content OUTLINE for a {{contentType}} written in {{language}}, based strictly on the SEO brief below.

TARGET
Keyword: {{keyword}}
SERP region: {{country}}
Language: {{language}}
Content type: {{contentType}}
Content type specification: {{contentSpec}}

SEO BRIEF
{{brief}}

THE OUTLINE MUST
- satisfy the dominant search intent and user intent
- cover the important entities and semantic queries
- close the content gaps and competitor gaps listed in the brief
- follow a logical information hierarchy
- avoid unnecessary sections and avoid keyword stuffing
- create real topical depth
- be useful to both search engines and AI answer engines (quotable, factual, well-structured)
- match the structure that this content type actually requires (a caption is not an article; a landing page is not a blog post)

All headings and reader-facing text MUST be written in {{language}}.

OUTPUT JSON SHAPE:
{
  "title": "",
  "h1": "",
  "metaTitle": "",
  "metaDescription": "",
  "slug": "",
  "estimatedWordCount": 0,
  "sections": [
    {
      "heading": "",
      "level": 2,
      "purpose": "<what this section must accomplish>",
      "keyPoints": [],
      "entities": [],
      "queries": ["<questions this section answers>"],
      "recommendedWords": 0
    }
  ],
  "faq": [{ "question": "", "answerDirection": "" }],
  "closingNote": "<final instruction for the writer>"
}
