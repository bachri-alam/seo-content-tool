Classify the following organic Google search result into exactly one content type.

Base the decision on ALL available signals: URL structure, title, meta description, snippet, H1, heading outline, schema.org markup, word count and the content excerpt.

Allowed content types (use the exact snake_case value):
article, guide, listicle, how_to, news, review, comparison, landing_page, product_page, category_page, homepage, tool_page, directory, forum, qa_community, video, social_post, other

Guidance:
- "article" = editorial/informational page written to inform (blog post, news feature, evergreen explainer).
- "listicle" = numbered or ranked list article ("7 best ...", "10 destinations ...").
- "how_to" = step-by-step instructions. "guide" = comprehensive topical guide.
- "landing_page" = commercial page selling a service/offer. "product_page" = single product/SKU.
- "category_page" = e-commerce or content category listing. "directory" = aggregated listing of many places/businesses/entries with filters (TripAdvisor, Yelp, booking aggregators).
- "forum" = threaded community discussion. "qa_community" = question-and-answer community page.
- "video" = video watch page. "social_post" = a post on a social network.
- "homepage" = the root page of a site. "tool_page" = an interactive calculator/tool/app page.

INPUT
URL: {{url}}
SERP title: {{title}}
SERP snippet: {{snippet}}
Meta title: {{metaTitle}}
Meta description: {{metaDescription}}
H1: {{h1}}
Schema.org types: {{schemaTypes}}
Word count: {{wordCount}}
Heading outline:
{{headings}}

Content excerpt:
{{excerpt}}

OUTPUT JSON SHAPE
{
  "contentType": "<one allowed value>",
  "confidence": <0..1>,
  "reason": "<max 2 sentences citing the decisive signals>"
}
