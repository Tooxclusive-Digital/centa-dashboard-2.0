"use client";

import PageHeader from "@/shared/ui/page-header";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/ui/tabs";
import FeedbackSettings from "./_components/FeedbackSettings";
import FeedbackQuestionPanel from "./_components/FeedbackQuestionPanel";

export default function PerformanceSettingsPage() {
  return (
    <div>
      <PageHeader title="Feedback" />

      <Tabs defaultValue="feedback" className="w-full">
        <TabsList className="mb-8">
          <TabsTrigger value="feedback">Feedback Settings</TabsTrigger>
          <TabsTrigger value="questions">Feedback Questions</TabsTrigger>
        </TabsList>

        <TabsContent value="feedback">
          <FeedbackSettings />
        </TabsContent>

        <TabsContent value="questions">
          <FeedbackQuestionPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
