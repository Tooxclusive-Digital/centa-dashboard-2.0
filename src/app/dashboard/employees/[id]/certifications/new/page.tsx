"use client";

import { use } from "react";

import { EmployeeRecordPage } from "@/app/dashboard/employees/_components/records/employee-record-page";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <EmployeeRecordPage kind="certification" employeeId={id} />;
}
