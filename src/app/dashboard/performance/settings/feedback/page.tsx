"use client";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/ui/tabs";
import FeedbackSettings from "./_components/FeedbackSettings";
import FeedbackQuestionPanel from "./_components/FeedbackQuestionPanel";

export default function PerformanceSettingsPage() {
  return (
    <div>
      <h1 className="mb-6 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[30px]">Performance Settings</h1>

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
