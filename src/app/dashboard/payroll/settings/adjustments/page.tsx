"use client";

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/ui/tabs";
import PageHeader from "@/shared/ui/page-header";
import PayrollBonuses from "./payroll-bonuses/PayrollBonuses";
import PayrollDeductions from "./payroll-deductions/PayrollDeductions";

export default function PayrollSettingsPage() {
  return (
    <>
      <PageHeader
        title="Pay adjustments"
        description="Deductions and bonuses applied to employee pay."
      />

      <Tabs defaultValue="deductions" className="w-full">
        <TabsList>
          <TabsTrigger value="deductions">Deductions</TabsTrigger>
          <TabsTrigger value="bonuses">Bonuses</TabsTrigger>
        </TabsList>

        <TabsContent value="deductions">
          <PayrollDeductions />
        </TabsContent>
        <TabsContent value="bonuses">
          <PayrollBonuses />
        </TabsContent>
      </Tabs>
    </>
  );
}
