import Link from "next/link";
import { SettingsForm } from "@/components/SettingsForm";
import { Trans } from "@/i18n/Trans";
import { getDictionary, readLocale } from "@/i18n/server";
import { requireUser } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const t = getDictionary(await readLocale());
  await requireUser("/settings");

  return (
    <div className="mx-auto w-full max-w-[840px] px-6 py-10">
      <h1 className="text-[26px]">{t.settingsPage.title}</h1>
      <p className="hint mt-2 max-w-[620px]">{t.settingsPage.intro}</p>
      <p className="hint mt-2 max-w-[620px]">
        <Trans
          text={t.settingsPage.needHelp}
          slots={{
            tutorial: (
              <Link href="/tutorial#paste-keys" className="link">
                {t.settingsPage.tutorialLink}
              </Link>
            ),
          }}
        />
      </p>
      <div className="mt-7">
        <SettingsForm />
      </div>
    </div>
  );
}
