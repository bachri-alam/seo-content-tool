import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { getDictionary, readLocale } from "@/i18n/server";
import { safeNext } from "@/lib/auth/next";
import { getSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const t = getDictionary(await readLocale());
  const { next } = await searchParams;
  const target = safeNext(next);
  if (await getSessionUser()) redirect(target ?? "/");

  return (
    <AuthForm
      mode="signin"
      next={target}
      title={t.auth.signInTitle}
      intro={t.auth.signInIntro}
      fields={[
        { name: "email", label: t.auth.email, type: "email", autoComplete: "email" },
        {
          name: "password",
          label: t.auth.password,
          type: "password",
          autoComplete: "current-password",
        },
      ]}
      submitLabel={t.auth.signIn}
      submittingLabel={t.auth.signingIn}
      altPrompt={t.auth.noAccount}
      altLabel={t.auth.createOne}
      altHref="/signup"
    />
  );
}
