import { JobView } from "@/components/JobView";
import { requireUser } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // The API that feeds this page is guarded on its own, but checking here too
  // means a signed out visitor gets the sign in page rather than an empty shell.
  await requireUser(`/jobs/${id}`);
  return <JobView id={id} />;
}
