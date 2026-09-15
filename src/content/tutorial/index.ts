import type { Locale } from "@/i18n/config";
import { tutorialEn } from "./en";
import { tutorialId } from "./id";
import type { TutorialContent } from "./types";

export const TUTORIALS: Record<Locale, TutorialContent> = {
  en: tutorialEn,
  id: tutorialId,
};

export function tutorialFor(locale: Locale): TutorialContent {
  return TUTORIALS[locale] ?? tutorialEn;
}
