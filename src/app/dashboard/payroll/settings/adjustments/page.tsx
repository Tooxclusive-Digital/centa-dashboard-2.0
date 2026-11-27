"use client";

import { useState } from "react";

import { Button } from "@/shared/ui/button";
import { PlusIcon } from "@/shared/ui/icons";
import PageHeader from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import BonusModal from "./payroll-bonuses/_components/BonusModal";
import PayrollBonuses from "./payroll-bonuses/PayrollBonuses";
import DeductionModal from "./payroll-deductions/_components/DeductionModal";
import PayrollDeductions from "./payroll-deductions/PayrollDeductions";

type Tab = "deductions" | "bonuses";

export default function PayrollSettingsPage() {
  const [tab, setTab] = useState<Tab>("deductions");
  const [adding, setAdding] = useState<Tab | null>(null);

  return (
    <>
      {/* The page's action follows the tab: add a deduction, or a bonus. */}
      <PageHeader title="Pay adjustments">
        <Button onClick={() => setAdding(tab)}>
          <PlusIcon />
          {tab === "deductions" ? "Add deduction" : "Add bonus"}
        </Button>
      </PageHeader>

      <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} className="w-full">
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

      <DeductionModal isOpen={adding === "deductions"} onClose={() => setAdding(null)} />
      {adding === "bonuses" ? <BonusModal isOpen onClose={() => setAdding(null)} /> : null}
    </>
  );
}
