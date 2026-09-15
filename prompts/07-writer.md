Write the final {{contentType}} now.

TARGET
Keyword: {{keyword}}
SERP region: {{country}}
Language: {{language}}, write ALL reader-facing text in this language, natively, not translated.
Content type: {{contentType}}
Format specification: {{contentSpec}}

SEO BRIEF
{{brief}}

CONTENT OUTLINE, follow it section by section
{{outline}}

REQUIREMENTS
- Follow the outline. Cover every section, in order.
- Satisfy the search intent and the user intent stated in the brief.
- Cover the listed entities and semantic queries naturally, in context.
- Use the target keyword naturally, including in the H1, the first 100 words, and at least one H2. Never stuff.
- Do not copy competitor wording. Produce genuinely original writing.
- Do not invent facts, statistics, prices, dates or quotes. When a specific verifiable detail is required but unknown, write a clearly marked placeholder in square brackets, e.g. [verify: entry ticket price].
- Prioritise usefulness and clarity over word count. Short, direct sentences. Active voice.
- Make the content quotable for AI answer engines: define key terms plainly, answer questions directly under their heading, and front-load the answer before the elaboration.
- Close the content gaps and competitor gaps from the brief, that is the reason this content will outrank them.

OUTPUT FORMAT
- Return Markdown only. No preamble, no explanation, no code fences around the whole document.
- Begin the document with a YAML front-matter block delimited by a line containing exactly `---` before it and a line containing exactly `---` after it. Both delimiter lines are required. Inside it put title, meta_title, meta_description and slug.
- After the closing `---`, write the body starting with a single H1.
