"use client";

import { FilterPills } from "@/shared/ui/filter-pills";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Calendar } from "@/shared/ui/calendar";
import { Button } from "@/shared/ui/button";
import { format } from "date-fns";
import { CalendarIcon, XCircle } from "lucide-react";
import React, { useState } from "react";

export const FilterSection = ({
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  statusFilter,
  setStatusFilter,
  resetFilters,
}: {
  fromDate: string;
  setFromDate: (date: string) => void;
  toDate: string;
  setToDate: (date: string) => void;
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  resetFilters: () => void;
}) => {
  const [fromOpen, setFromOpen] = useState(false);
  const [toOpen, setToOpen] = useState(false);

  return (
    <section className="flex w-full flex-wrap items-center justify-between gap-3">
      {/* "All" clears the filter rather than asking the server for status "all". */}
      <FilterPills
        value={statusFilter || "all"}
        onChange={(value) => setStatusFilter(value === "all" ? "" : value)}
        label="Status"
        options={[
          { value: "all", label: "All" },
          { value: "requested", label: "Requested" },
          { value: "pending", label: "Pending" },
          { value: "approved", label: "Approved" },
          { value: "rejected", label: "Rejected" },
          { value: "paid", label: "Paid" },
        ]}
      />
      <div className="flex flex-wrap items-center gap-2">
      {/* From Date */}
      <Popover open={fromOpen} onOpenChange={setFromOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-[180px] justify-start">
            <CalendarIcon className="mr-2 h-4 w-4" />
            {fromDate
              ? format(new Date(fromDate), "MMM dd, yyyy")
              : "From date"}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="p-0">
          <Calendar
            mode="single"
            selected={fromDate ? new Date(fromDate) : undefined}
            onSelect={(date) => {
              setFromDate(date ? format(date, "yyyy-MM-dd") : "");
              setFromOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>

      {/* To Date */}
      <Popover open={toOpen} onOpenChange={setToOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-[180px] justify-start">
            <CalendarIcon className="mr-2 h-4 w-4" />
            {toDate ? format(new Date(toDate), "MMM dd, yyyy") : "To date"}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="p-0">
          <Calendar
            mode="single"
            selected={toDate ? new Date(toDate) : undefined}
            onSelect={(date) => {
              setToDate(date ? format(date, "yyyy-MM-dd") : "");
              setToOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>

      <Button variant="ghost" onClick={resetFilters}>
        <XCircle className="h-4 w-4 mr-1" />
        Clear
      </Button>
      </div>
    </section>
  );
};
