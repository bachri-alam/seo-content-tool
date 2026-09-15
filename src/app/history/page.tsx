import { HistoryList } from "@/components/HistoryList";
import { getDictionary, readLocale } from "@/i18n/server";
import { requireUser } from "@/lib/auth/guard";
import { listJobs } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const t = getDictionary(await readLocale());
  const user = await requireUser("/history");
  const jobs = await listJobs(user.id);

  return (
    <div className="mx-auto w-full max-w-[1160px] px-6 py-10">
      <h1 className="text-[26px]">{t.history.title}</h1>
      <p className="hint mt-2 max-w-[620px]">{t.history.intro}</p>
      <div className="mt-7">
        <HistoryList jobs={jobs} />
      </div>
    </div>
  );
}
