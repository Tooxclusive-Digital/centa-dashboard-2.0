import { redirect } from "next/navigation";

/** Integrations moved into Settings. */
export default function Page() {
  redirect("/dashboard/settings/integrations");
}
