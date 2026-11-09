"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";

import { DetailRow } from "@/app/dashboard/performance/_components/detail-row";
import { Skeleton } from "@/shared/ui/dashboard-card";
import FormError from "@/shared/ui/form-error";
import { CalendarIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { SectionCard } from "@/shared/ui/page-container";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import PageHeader from "@/shared/ui/page-header";
import NavBackButton from "@/features/ess-layout/ui/NavBackButton";
import EmptyState from "@/shared/ui/empty-state";
import { useLeaveBalance } from "../hooks/use-leave-balance";
import { useCreateLeaveRequest } from "../hooks/use-create-leave-request";
import { useSession } from "next-auth/react";

const LABEL = "mb-1.5 block text-sm font-semibold text-ink";

export default function LeaveRequestPage() {
  const { data: session } = useSession();
  const [leaveTypeId, setLeaveTypeId] = useState<string | undefined>();
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [note, setNote] = useState("");
  const [openStart, setOpenStart] = useState(false);
  const [openEnd, setOpenEnd] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    data: leaveBalance = [],
    isLoading,
    isError,
    refetch,
  } = useLeaveBalance();

  const selectedLeave = useMemo(
    () => leaveBalance.find((l) => l.leaveTypeId === leaveTypeId),
    [leaveTypeId, leaveBalance],
  );

  const createRequest = useCreateLeaveRequest(() => {
    setNote("");
    setStartDate(undefined);
    setEndDate(undefined);
    setLeaveTypeId(undefined);
  });

  const workingDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    let count = 0;
    const cur = new Date(startDate);
    while (cur <= endDate) {
      const d = cur.getDay();
      if (d !== 0 && d !== 6) count++;
      cur.setDate(cur.getDate() + 1);
    }
    return count;
  }, [startDate, endDate]);

  const handleSubmit = async () => {
    if (!selectedLeave || !startDate || !endDate || !session?.user?.id) return;

    const payload = {
      leaveTypeId: selectedLeave.leaveTypeId,
      startDate,
      endDate,
      reason: note,
      partialDay: "AM" as const,
      employeeId: session.employeeId ?? session.user.id,
    };

    setIsSubmitting(true);
    await createRequest(payload, setError);
    setIsSubmitting(false);
  };

  const back = <NavBackButton href="/ess/leave">Back to leave</NavBackButton>;

  if (isLoading) {
    return (
      <>
        {back}
        <Skeleton className="h-[420px] max-w-[640px] rounded-[20px]" />
      </>
    );
  }

  if (isError) {
    return (
      <>
        {back}
        <LoadError message="Your leave balances didn’t load." onRetry={() => refetch()} />
      </>
    );
  }

  if (!leaveBalance.length) {
    return (
      <>
        {back}
        <SectionCard>
          <EmptyState
            title="No leave balance yet"
            description="You can request leave once your balances have been set up."
            icon={<CalendarIcon className="size-14" />}
          />
        </SectionCard>
      </>
    );
  }

  return (
    <>
      {back}

      <PageHeader
        title="Request leave"
        description="Submit a new leave request for approval."
      />

      <SectionCard className="flex max-w-[640px] flex-col gap-5">
      <div>
        <label className={LABEL}>Leave type</label>
        <Select value={leaveTypeId} onValueChange={setLeaveTypeId}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select leave type" />
          </SelectTrigger>
          <SelectContent>
            {leaveBalance.map((lb) => (
              <SelectItem key={lb.leaveTypeId} value={lb.leaveTypeId}>
                {lb.leaveTypeName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DatePickerInput
          label="Start date"
          date={startDate}
          setDate={setStartDate}
          open={openStart}
          setOpen={setOpenStart}
        />
        <DatePickerInput
          label="End date"
          date={endDate}
          setDate={setEndDate}
          open={openEnd}
          setOpen={setOpenEnd}
        />
      </div>

      <div>
        <label className={LABEL}>Reason or notes</label>
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Enter reason here"
        />
      </div>

      {selectedLeave && (
        <dl className="flex flex-col rounded-xl bg-surface px-4 py-3">
          <DetailRow label="Working days requested">{workingDays}</DetailRow>
          <DetailRow label="Balance left">
            {selectedLeave.balance} of {selectedLeave.entitlement}
          </DetailRow>
        </dl>
      )}

      {error ? <FormError message={error} /> : null}

      <Button
        onClick={handleSubmit}
        disabled={!leaveTypeId || !startDate || !endDate}
        isLoading={isSubmitting}
        className="w-full"
      >
        Submit request
      </Button>
      </SectionCard>
    </>
  );
}

function DatePickerInput({
  label,
  date,
  setDate,
  open,
  setOpen,
}: {
  label: string;
  date: Date | undefined;
  setDate: (d?: Date) => void;
  open: boolean;
  setOpen: (o: boolean) => void;
}) {
  return (
    <div>
      <label className={LABEL}>{label}</label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-start text-left">
            <CalendarIcon className="size-4" />
            {date ? format(date, "PPP") : "Pick a date"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar
            mode="single"
            selected={date}
            onSelect={(d) => {
              setDate(d);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
