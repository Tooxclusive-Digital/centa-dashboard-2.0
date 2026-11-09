"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";

import { useReport } from "@/features/reports/hooks/use-report";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { CalendarIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SavedNumberInput, SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

import { useSavePayrollSetting } from "../use-payroll-settings";

type PaymentType = "fixed" | "percentage";
type ThirteenthMonth = {
  enable13thMonth: boolean;
  paymentDate?: string;
  paymentAmount?: number;
  paymentPercentage?: number;
  paymentType?: PaymentType;
};

export default function ThirteenthMonthSettings() {
  const { data, isPending, refetch } = useReport<ThirteenthMonth>(
    ["thirteenth-month-settings"],
    "/api/payroll-settings/13th-month",
  );
  const save = useSavePayrollSetting();

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [paymentDate, setPaymentDate] = useState("");
  const [amount, setAmount] = useState(0);
  const [percentage, setPercentage] = useState(0);
  const [type, setType] = useState<PaymentType>("fixed");

  useEffect(() => {
    if (!data) return;
    setEnabled(Boolean(data.enable13thMonth));
    setPaymentDate(data.paymentDate ?? "");
    setAmount(Number(data.paymentAmount ?? 0));
    setPercentage(Number(data.paymentPercentage ?? 0));
    setType(data.paymentType ?? "fixed");
  }, [data]);

  if (isPending) return <Skeleton className="h-[120px] max-w-[840px] rounded-2xl" />;
  if (!data) return <LoadError message="13th month settings didn’t load." onRetry={() => refetch()} />;

  return (
    <DashboardCard
      title="13th month salary"
      description="Pay an extra month’s salary once a year."
      className="max-w-[840px]"
      action={
        <Switch
          aria-label="Enable 13th month salary"
          checked={enabled}
          onCheckedChange={(next) => {
            setEnabled(next);
            save("enable_13th_month", next, () => setEnabled(!next));
          }}
        />
      }
    >
      {enabled ? (
        <div>
          <SettingRow label="Payment date">
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[180px] shrink-0 justify-start font-normal">
                  <CalendarIcon />
                  {paymentDate ? format(parseISO(paymentDate), "d MMM yyyy") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={paymentDate ? parseISO(paymentDate) : undefined}
                  onSelect={(date) => {
                    if (!(date instanceof Date)) return;
                    const previous = paymentDate;
                    const value = format(date, "yyyy-MM-dd");
                    setPaymentDate(value);
                    setCalendarOpen(false);
                    save("13th_month_payment_date", value, () => setPaymentDate(previous));
                  }}
                />
              </PopoverContent>
            </Popover>
          </SettingRow>

          <SettingRow label="Payment type">
            <Select
              value={type}
              onValueChange={(value: PaymentType) => {
                const previous = type;
                setType(value);
                save("13th_month_payment_type", value, () => setType(previous));
              }}
            >
              <SelectTrigger className="w-[180px] shrink-0" aria-label="Payment type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fixed">Fixed amount</SelectItem>
                <SelectItem value="percentage">% of gross salary</SelectItem>
              </SelectContent>
            </Select>
          </SettingRow>

          {type === "fixed" ? (
            <SettingRow label="Amount" hint="In naira" htmlFor="thirteenth-amount">
              <SavedNumberInput
                id="thirteenth-amount"
                value={amount}
                className="w-[180px]"
                onSave={(value) => {
                  const previous = amount;
                  setAmount(value);
                  save("13th_month_payment_amount", value, () => setAmount(previous));
                }}
              />
            </SettingRow>
          ) : (
            <SettingRow label="Percentage of salary" htmlFor="thirteenth-percentage">
              <SavedNumberInput
                id="thirteenth-percentage"
                value={percentage}
                step="0.1"
                onSave={(value) => {
                  const previous = percentage;
                  setPercentage(value);
                  save("13th_month_payment_percentage", value, () => setPercentage(previous));
                }}
              />
            </SettingRow>
          )}
        </div>
      ) : null}
    </DashboardCard>
  );
}
