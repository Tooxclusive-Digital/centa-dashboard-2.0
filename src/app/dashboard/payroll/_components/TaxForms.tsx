"use client";

import { DownloadIcon, FileSpreadsheet } from "lucide-react";
import { taxFilingTemplateUrl } from "@/shared/config/templates";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { Button } from "@/shared/ui/button";
import { useState } from "react";

const templates = [
  {
    name: "PAYE",
    description: "Pay As You Earn tax deduction for employees",
    downloadLink: taxFilingTemplateUrl("paye"),
  },
  {
    name: "NHF",
    description: "National Housing Fund contribution deduction",
    downloadLink: taxFilingTemplateUrl("nhf"),
  },
  {
    name: "Pension",
    description: "Pension contribution deduction for employees",
    downloadLink: taxFilingTemplateUrl("pension"),
  },
];

const TaxForms = () => {
  const [loading, setLoading] = useState(false);

  const handleDownload = (link: string) => {
    setLoading(true);
    // Simulate a download action
    setTimeout(() => {
      window.location.href = link; // This will trigger the download
      setLoading(false);
    }, 500);
  };

  return (
    <div>
      <Table className="mt-10">
        <TableHeader className="text-md">
          <TableRow className="bg-surface">
            <TableHead className="font-semibold"></TableHead>
            <TableHead className="font-semibold">Template name</TableHead>
            <TableHead className="font-semibold">Description</TableHead>
            <TableHead className="font-semibold">Download</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {templates.map((template, index) => (
            <TableRow key={index}>
              <TableCell className="text-md font-semibold">
                <FileSpreadsheet aria-hidden className="size-10 text-primary" strokeWidth={1.5} />
              </TableCell>
              <TableCell className="text-md font-semibold">
                {template.name}
              </TableCell>
              <TableCell className="text-md">{template.description}</TableCell>
              <TableCell>
                <Button
                  data-row-primary
                  onClick={() => handleDownload(template.downloadLink)}
                  className="flex items-center space-x-2 "
                  variant="outline"
                  size="icon"
                  disabled={loading}
                >
                  <DownloadIcon className="w-5 h-5" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default TaxForms;
