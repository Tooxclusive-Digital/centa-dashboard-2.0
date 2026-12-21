import { MY_COURSES, TRAINING_LOG } from "@/features/learning/routes";
import { TabbedPage } from "@/shared/ui/tabbed-page";

/** My learning as cards or as a list. A course and its lessons open without the tabs. */
export default function MyLearningLayout({ children }: { children: React.ReactNode }) {
  return (
    <TabbedPage
      title="My learning"
      tabsBesideTitle
      tabs={[
        { key: "courses", label: "Courses", href: MY_COURSES },
        { key: "log", label: "Training log", href: TRAINING_LOG },
      ]}
    >
      {children}
    </TabbedPage>
  );
}
