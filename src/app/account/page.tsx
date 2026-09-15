import Link from "next/link";
import { AccountPanel } from "@/components/auth/AccountPanel";
import { Trans } from "@/i18n/Trans";
import { getDictionary, readLocale } from "@/i18n/server";
import { requireUser } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const t = getDictionary(await readLocale());
  const user = await requireUser("/account");

  return (
    <div className="mx-auto w-full max-w-[840px] px-6 py-10">
      <h1 className="text-[26px]">{t.auth.accountTitle}</h1>
      <p className="hint mt-2 max-w-[620px]">
        <Trans
          text={t.auth.accountIntro}
          slots={{
            settings: (
              <Link href="/settings" className="link">
                {t.nav.settings}
              </Link>
            ),
          }}
        />
      </p>
      <div className="mt-7">
        <AccountPanel name={user.name} email={user.email} phone={user.phone} />
      </div>
    </div>
  );
}
