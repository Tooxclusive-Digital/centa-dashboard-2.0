import React from "react";
import { performanceReportData } from "@/features/reports/config/report.data"; // Import report data
import { FaChevronRight } from "react-icons/fa"; // Import Chevron Down icon
import Link from "next/link";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";

const ReportsPage = () => {
  return (
    <div>
      <PageHeader
        title="Reports"
        description="View and manage various performance reports."
      />
      {/* Categories Grid (3 Columns) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mt-10">
        {performanceReportData.map((category) => (
          <section key={category.category}>
            <h2 className="mb-4 font-display text-lg font-semibold tracking-[-0.01em] text-ink">{category.category}</h2>
            <ul className="">
              {category.reports.map((report) => (
                <li
                  key={report.title}
                  className="flex justify-between items-center rounded-lg"
                >
                  <Link
                    href={report.link}
                    className="flex items-center text-ink"
                  >
                    <Button variant={"link"} className="p-0 text-md">
                      <FaChevronRight className="text-ink-2" size={20} />
                      {report.title}
                    </Button>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
};

export default ReportsPage;
