import { redirect } from "next/navigation";

// Old duplicate of /dashboard/org/settings/onboarding-templates/[id].
// Kept only so existing links and bookmarks still land on the right page.
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/dashboard/org/settings/onboarding-templates/${id}`);
}
