import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { getDictionary, readLocale } from "@/i18n/server";
import { safeNext } from "@/lib/auth/next";
import { getSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function SignUpPage({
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
      mode="signup"
      next={target}
      title={t.auth.signUpTitle}
      intro={t.auth.signUpIntro}
      fields={[
        { name: "name", label: t.auth.name, type: "text", autoComplete: "name" },
        { name: "email", label: t.auth.email, type: "email", autoComplete: "email" },
        { name: "phone", label: t.auth.phone, type: "tel", autoComplete: "tel" },
        {
          name: "password",
          label: t.auth.password,
          type: "password",
          autoComplete: "new-password",
          hint: t.auth.passwordHint,
        },
      ]}
      submitLabel={t.auth.createAccount}
      submittingLabel={t.auth.creatingAccount}
      altPrompt={t.auth.haveAccount}
      altLabel={t.auth.signIn}
      altHref="/signin"
    />
  );
}
