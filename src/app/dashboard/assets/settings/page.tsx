import { redirect } from "next/navigation";

/** Asset approvals are a tab of People settings; old links and bookmarks still land there. */
export default function Page() {
  redirect("/dashboard/org/settings/asset-approvals");
}
