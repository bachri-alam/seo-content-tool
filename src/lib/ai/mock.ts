/**
 * Deterministic fake AI responses, used only when MOCK_AI=1 is set in the
 * environment. It exercises every generation step end to end without spending
 * tokens, useful for UI work and for verifying the pipeline offline.
 */

function pick(prompt: string, marker: string, fallback: string): string {
  const line = prompt.split("\n").find((l) => l.startsWith(marker));
  return line ? line.slice(marker.length).trim() : fallback;
}

export function mockResponse(system: string, prompt: string): string {
  const keyword = pick(prompt, "Keyword:", pick(prompt, "Target keyword:", "target keyword"));

  if (/SERP classification specialist/i.test(system)) {
    // Only look at the URL line, the prompt body lists every taxonomy value.
    const url = pick(prompt, "URL:", "");
    return JSON.stringify({
      contentType: /youtube\.com|\/watch/i.test(url)
        ? "video"
        : /reddit\.com|kaskus|forum\./i.test(url)
          ? "forum"
          : /tripadvisor|traveloka|tiket\.com|booking\.com|agoda/i.test(url)
            ? "directory"
            : "article",
      confidence: 0.88,
      reason: "Mocked classification based on URL and title signals.",
    });
  }

  if (/content intelligence analyst/i.test(system)) {
    return JSON.stringify({
      searchIntent: "Informational, destination discovery",
      userIntent: "Plan a short trip and shortlist places worth visiting",
      contentType: "article",
      contentAngle: "Curated list with practical logistics per destination",
      mainTopic: keyword,
      h1: `Mock H1 for ${keyword}`,
      headingStructure: ["H2: Overview", "H2: The list", "H3: Entry 1", "H2: FAQ"],
      entities: ["Pantai Carita", "Pandeglang", "Banten", "Anyer", "Tanjung Lesung"],
      semanticConcepts: ["family travel", "beach access", "ticket price", "route from Jakarta"],
      relatedQueries: ["how far is carita from jakarta", "carita beach entrance fee"],
      painPoints: ["Unclear ticket prices", "No route guidance", "Outdated information"],
      solutions: ["Price table", "Route breakdown", "Recently verified details"],
      contentFormat: "Numbered list with photo, price and directions per entry",
      faq: ["Berapa harga tiket masuk?", "Berapa jarak dari Jakarta?"],
      contentDepth: "Moderate, around 1,500 words",
      uniqueValue: "Per-destination logistics",
      weaknesses: ["No map", "No comparison table"],
      contentGaps: ["Best time to visit", "Accessibility information"],
      geoCharacteristics: ["Clear definitions", "Structured lists", "Quotable facts"],
    });
  }

  if (/determining the dominant intent/i.test(system) || /dominant intent behind/i.test(prompt)) {
    return JSON.stringify({
      searchIntent: {
        primary: "Informational, destination discovery",
        confidence: 88,
        explanation: "Mocked: the ranking pages all describe and compare places rather than sell.",
      },
      userIntent: {
        primary: "Shortlist places to visit near the beach and plan the trip",
        confidence: 82,
        explanation: "Mocked: readers want options plus practical logistics.",
      },
      dominantContentType: "article",
    });
  }

  if (/God-level SEO researcher and content strategist/i.test(system)) {
    return JSON.stringify({
      dominantSearchIntent: "Informational, destination discovery",
      dominantUserIntent: "Plan a day trip and pick destinations worth the drive",
      dominantContentType: "article",
      dominantContentAngle: "Curated listicle with logistics per entry",
      commonTopics: ["Beach destinations", "Ticket prices", "Routes from Jakarta"],
      commonEntities: ["Pantai Carita", "Pandeglang", "Banten", "Anyer", "Tanjung Lesung"],
      commonSemanticConcepts: ["family trip", "weekend getaway", "entrance fee"],
      commonQueries: ["berapa tiket masuk", "rute dari jakarta", "penginapan dekat carita"],
      commonPainPoints: ["Outdated prices", "No clear directions"],
      commonSolutions: ["Price tables", "Step-by-step routes"],
      headingPatterns: ["H1 with the number", "H2 per destination", "H2 FAQ"],
      contentFormats: ["Numbered listicle", "Photo per entry"],
      faqTopics: ["Ticket price", "Distance", "Best time to visit"],
      typicalContentDepth: "1,200-2,000 words",
      titlePatterns: ["Number + destinations + location"],
      metaTitlePatterns: ["Number + keyword + year"],
      metaDescriptionPatterns: ["Promise of a list + practical benefit"],
      slugPatterns: ["/destinasi-wisata-dekat-pantai-carita"],
      keywordAndEntityOverlap: ["Pantai Carita, 10/10 pages", "Pandeglang, 7/10 pages"],
      contentGaps: ["No accessibility info", "No comparison table", "No best-time-to-visit"],
      competitorGaps: ["Rank 2 has no prices", "Rank 5 is a homepage, not a real answer"],
      opportunities: ["Add a comparison table", "Add verified 2026 prices"],
      geoOpportunities: ["Answer each FAQ directly under its heading"],
      differentiationStrategy: "Win on logistics precision and freshness.",
    });
  }

  if (/production-ready content brief/i.test(system)) {
    return JSON.stringify({
      topic: `Mock brief: ${keyword}`,
      introSuggestion: "Buka dengan janji ringkas: tujuh destinasi, plus jarak dan tiketnya.",
      mainKeyword: keyword,
      relatedKeywords: ["wisata pandeglang", "pantai anyer", "tanjung lesung"],
      metaTitleSuggestions: [`7 Destinasi Wisata Dekat Pantai Carita (2026)`],
      metaDescriptionSuggestions: [
        "Daftar tujuh destinasi dekat Pantai Carita lengkap dengan jarak, tiket dan rute.",
      ],
      h1Suggestions: ["7 Destinasi Wisata Dekat Pantai Carita yang Wajib Dikunjungi"],
      slugSuggestion: "destinasi-wisata-dekat-pantai-carita",
      painPoints: ["Harga tiket tidak jelas", "Rute membingungkan"],
      solutions: ["Tabel harga", "Rute langkah demi langkah"],
      searchIntent: "Informational",
      userIntent: "Menyusun rencana perjalanan singkat",
      contentAngle: "Listicle dengan logistik lengkap",
      semanticQueries: ["berapa jarak carita dari jakarta"],
      entityQueries: ["Tanjung Lesung", "Pandeglang"],
      contentGap: ["Tidak ada tabel perbandingan"],
      competitorGap: ["Rank 5 bukan artikel"],
      keywordCoverage: [{ term: keyword, note: "H1, paragraf pertama, satu H2" }],
      contentFormat: "Listicle bernomor + FAQ",
      headingFormat: ["H2 per destinasi", "H2 FAQ"],
      faq: [{ question: "Berapa harga tiket masuk?", answerDirection: "Sebutkan rentang harga." }],
    });
  }

  if (/consultant-level SEO content strategist/i.test(system)) {
    return JSON.stringify({
      title: "7 Destinasi Wisata Dekat Pantai Carita",
      h1: "7 Destinasi Wisata Dekat Pantai Carita yang Wajib Dikunjungi",
      metaTitle: "7 Destinasi Wisata Dekat Pantai Carita (2026)",
      metaDescription:
        "Daftar tujuh destinasi dekat Pantai Carita lengkap dengan jarak, tiket dan rute.",
      slug: "destinasi-wisata-dekat-pantai-carita",
      estimatedWordCount: 1500,
      sections: [
        {
          heading: "Sekilas Pantai Carita",
          level: 2,
          purpose: "Menjawab intent utama sejak awal",
          keyPoints: ["Lokasi", "Akses"],
          entities: ["Pantai Carita"],
          queries: ["di mana pantai carita"],
          recommendedWords: 200,
        },
        {
          heading: "Tujuh Destinasi Terdekat",
          level: 2,
          purpose: "Inti listicle",
          keyPoints: ["Jarak", "Tiket"],
          entities: ["Tanjung Lesung"],
          queries: ["apa saja wisata dekat carita"],
          recommendedWords: 900,
        },
      ],
      faq: [{ question: "Berapa harga tiket masuk?", answerDirection: "Sebutkan rentang harga." }],
      closingNote: "Tutup dengan ringkasan tabel.",
    });
  }

  if (/quality assurance auditor/i.test(system)) {
    return JSON.stringify({
      score: 88,
      issues: ["Placeholder [verify: harga tiket] masih tertinggal di draft."],
      recommendations: ["Tambahkan tabel perbandingan.", "Ganti placeholder dengan rentang harga."],
      checks: [
        { name: "Search intent match", passed: true, note: "Listicle informasional." },
        { name: "Keyword coverage", passed: true, note: "Natural, tanpa stuffing." },
        { name: "FAQ coverage", passed: true, note: "Tersedia." },
      ],
    });
  }

  // Refiner, return the draft with a marker so the polish pass is observable.
  if (/senior SEO editor/i.test(system)) {
    const draft = prompt.slice(prompt.indexOf("CURRENT DRAFT") + "CURRENT DRAFT".length).trim();
    return `${draft}\n\n<!-- mock polish pass applied -->`;
  }

  // Writer, Markdown output.
  return `---
title: 7 Destinasi Wisata Dekat Pantai Carita
meta_title: 7 Destinasi Wisata Dekat Pantai Carita (2026)
meta_description: Daftar tujuh destinasi dekat Pantai Carita lengkap dengan jarak, tiket dan rute.
slug: destinasi-wisata-dekat-pantai-carita
---

# 7 Destinasi Wisata Dekat Pantai Carita yang Wajib Dikunjungi

*(Mock output, set a real Anthropic API key in Settings to generate genuine content.)*

## Sekilas Pantai Carita

Pantai Carita berada di Kabupaten Pandeglang, Banten, sekitar [verify: jarak] dari Jakarta.

## Tujuh Destinasi Terdekat

1. **Tanjung Lesung**, pantai tenang dengan pasir putih.
2. **Pantai Anyer**, deretan resor dan kuliner laut.

| Destinasi | Jarak | Tiket |
| --- | --- | --- |
| Tanjung Lesung | [verify] | [verify] |

## FAQ

**Berapa harga tiket masuk?**
Rentang harga tiket berada di [verify: harga tiket].
`;
}
