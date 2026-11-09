import { redirect } from "next/navigation";

// Old duplicate of /dashboard/employees/onboarding-templates/create.
// Kept only so existing links and bookmarks still land on the right page.
export default function Page() {
  redirect("/dashboard/employees/onboarding-templates/create");
}
