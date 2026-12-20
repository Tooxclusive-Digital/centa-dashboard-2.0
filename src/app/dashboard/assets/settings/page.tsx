import { redirect } from "next/navigation";

/** Asset approvals moved to Settings; old links and bookmarks still land there. */
export default function Page() {
  redirect("/dashboard/settings/asset-approvals");
}
