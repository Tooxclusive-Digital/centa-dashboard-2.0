import { redirect } from "next/navigation";

/** Appraisal settings now live on the performance General settings page. */
export default function AppraisalSettingsPage() {
  redirect("/dashboard/performance/settings");
}
