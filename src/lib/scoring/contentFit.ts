import { CONTENT_TYPES, getContentType, INTERNAL_TYPE_LABELS } from "../catalog";
import type {
  Classification,
  ContentFitScore,
  InternalContentType,
  RankScoreLine,
  SerpResult,
  UserContentType,
} from "../types";

/**
 * Rank weights, exactly as specified by the product owner.
 * A ranking page whose content type MATCHES the user's selected content type
 * ADDS its weight to the score. A page that does NOT match SUBTRACTS its weight.
 * Range of the resulting score: -100 .. +100.
 *
 * Do not "normalise" or otherwise alter this formula.
 */
export const RANK_WEIGHTS: Record<number, number> = {
  1: 20,
  2: 17.5,
  3: 15,
  4: 12.5,
  5: 10,
  6: 7.5,
  7: 6.25,
  8: 5,
  9: 3.75,
  10: 2.5,
};

export function weightForRank(rank: number): number {
  return RANK_WEIGHTS[rank] ?? 0;
}

export function isMatch(userType: UserContentType, detected: InternalContentType): boolean {
  return getContentType(userType).matches.includes(detected);
}

function verdictFor(score: number): ContentFitScore["verdict"] {
  if (score >= 75) return "excellent";
  if (score >= 50) return "strong";
  if (score >= 25) return "moderate";
  if (score >= 0) return "weak";
  return "poor";
}

function rawScoreFor(userType: UserContentType, classifications: Classification[]): number {
  let score = 0;
  for (const c of classifications) {
    const w = weightForRank(c.rank);
    if (w === 0) continue;
    score += isMatch(userType, c.contentType) ? w : -w;
  }
  return score;
}

export function computeContentFit(
  userType: UserContentType,
  classifications: Classification[],
  serp: SerpResult[],
): ContentFitScore {
  const byRank = new Map(classifications.map((c) => [c.rank, c]));
  const lines: RankScoreLine[] = [];

  let matchedWeight = 0;
  let mismatchedWeight = 0;
  let totalWeightAvailable = 0;
  let matchedCount = 0;

  for (const result of serp) {
    const weight = weightForRank(result.rank);
    if (weight === 0) continue; // only ranks 1-10 participate
    const c = byRank.get(result.rank);
    const detected: InternalContentType = c?.contentType ?? "other";
    const match = isMatch(userType, detected);

    totalWeightAvailable += weight;
    if (match) {
      matchedWeight += weight;
      matchedCount += 1;
    } else {
      mismatchedWeight += weight;
    }

    lines.push({
      rank: result.rank,
      url: result.url,
      domain: result.domain,
      detectedType: detected,
      confidence: c?.confidence ?? 0,
      weight,
      match,
      delta: match ? weight : -weight,
      reason: c?.reason ?? "Not classified",
    });
  }

  lines.sort((a, b) => a.rank - b.rank);
  const score = round2(matchedWeight - mismatchedWeight);

  // SERP content-type distribution (supporting metric, does not affect the score).
  const counts = new Map<InternalContentType, number>();
  for (const line of lines) counts.set(line.detectedType, (counts.get(line.detectedType) ?? 0) + 1);
  const distribution = [...counts.entries()]
    .map(([type, count]) => ({
      type,
      count,
      percentage: lines.length ? round2((count / lines.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // Which of the selectable content types would score highest on this SERP?
  let best: { type: UserContentType; score: number } | null = null;
  for (const option of CONTENT_TYPES) {
    const s = rawScoreFor(option.value, classifications);
    if (!best || s > best.score) best = { type: option.value, score: s };
  }

  return {
    score,
    matchedWeight: round2(matchedWeight),
    mismatchedWeight: round2(mismatchedWeight),
    totalWeightAvailable: round2(totalWeightAvailable),
    matchedCount,
    evaluatedCount: lines.length,
    verdict: verdictFor(score),
    distribution,
    lines,
    recommendedUserType: best?.type,
    recommendedUserTypeLabel: best ? getContentType(best.type).label : undefined,
  };
}

export function typeLabel(t: InternalContentType): string {
  return INTERNAL_TYPE_LABELS[t] ?? t;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
