"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format, isToday, isWeekend } from "date-fns";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";

import { cn } from "@/lib/utils";
import { Avatars } from "@/shared/ui/avatars";
import { Button } from "@/shared/ui/button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import EmptyState from "@/shared/ui/empty-state";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  SettingsIcon,
  UsersIcon,
} from "@/shared/ui/icons";
import { FilterPills } from "@/shared/ui/filter-pills";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { formatPeriod } from "@/shared/ui/panel-meter";
import { SectionCard } from "@/shared/ui/page-container";

import { useShiftCalendarWeek } from "../hooks/use-shift-calendar-week";
import { useShiftDrop } from "../hooks/use-shift-drop";
import { useShiftEventsQuery } from "../hooks/use-shift-events-query";
import { useShiftLocations } from "../hooks/use-shift-locations";
import type { CreateShiftEventPrefill, ShiftEvent } from "../types/shift-event.type";
import { DayCell } from "./day-cell";
import { ShiftModal } from "./shift-modal";
import { WorkingDaysDialog } from "./working-days-dialog";

/** The API sends location names camel-cased. */
const locationLabel = (key: string) =>
  key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

const dayKey = (day: Date) => format(day, "yyyy-MM-dd");
const cellKey = (employeeId: string, day: string) => `${employeeId}|${day}`;

export function ShiftCalendar() {
  const {
    weekStart,
    weekEnd,
    days,
    startStr,
    endStr,
    isThisWeek,
    handlePrevWeek,
    handleNextWeek,
    handleThisWeek,
  } = useShiftCalendarWeek();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalPrefill, setModalPrefill] = useState<CreateShiftEventPrefill>();
  const [editingId, setEditingId] = useState<string>();
  const [settingDaysFor, setSettingDaysFor] = useState<ShiftEvent | null>(null);

  const { data, isPending, isPlaceholderData, refetch } = useShiftEventsQuery({
    startStr,
    endStr,
  });
  const { selectedLocation, setSelectedLocation, locationOptions, shifts, employees } =
    useShiftLocations(data);
  const { handleDrop } = useShiftDrop();

  const { byCell, perDay } = useMemo(() => {
    const byCell = new Map<string, ShiftEvent[]>();
    const perDay = new Map<string, number>();
    for (const shift of shifts) {
      const day = shift.date.slice(0, 10);
      const key = cellKey(shift.employeeId, day);
      byCell.set(key, [...(byCell.get(key) ?? []), shift]);
      perDay.set(day, (perDay.get(day) ?? 0) + 1);
    }
    return { byCell, perDay };
  }, [shifts]);

  const scheduled = new Set(shifts.map((shift) => shift.employeeId)).size;

  const openShiftModal = (prefill: CreateShiftEventPrefill, assignmentId?: string) => {
    setModalPrefill(prefill);
    setEditingId(assignmentId);
    setIsModalOpen(true);
  };

  const changeShift = (shift: ShiftEvent) =>
    openShiftModal(
      {
        employeeId: shift.employeeId,
        date: shift.date.slice(0, 10),
        shiftId: shift.shiftId,
        employeeName: shift.employeeName,
        locationId: shift.locationId,
      },
      shift.id,
    );

  // The week sits with the rota it changes, not in the page header.
  const weekNav = (
    <div className="flex items-center gap-1.5">
      {isThisWeek ? null : (
        <Button variant="ghost" size="sm" onClick={handleThisWeek}>
          This week
        </Button>
      )}
      <Button variant="outline" size="icon" aria-label="Previous week" onClick={handlePrevWeek}>
        <ChevronLeftIcon />
      </Button>
      <span className="min-w-[148px] text-center text-sm font-semibold tabular-nums text-ink">
        {formatPeriod(weekStart, weekEnd)}
      </span>
      <Button variant="outline" size="icon" aria-label="Next week" onClick={handleNextWeek}>
        <ChevronRightIcon />
      </Button>
    </div>
  );

  return (
    <DndProvider backend={HTML5Backend}>
      <PageHeader title="Rota">
        <Button variant="outline" asChild>
          <Link href="/dashboard/attendance/settings/shift-management">
            <SettingsIcon />
            Manage shifts
          </Link>
        </Button>
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[480px] rounded-[20px]" />
      ) : !data ? (
        <LoadError message="The rota didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="flex flex-col gap-3">
          {locationOptions.length > 1 ? (
            <FilterPills
              value={selectedLocation}
              onChange={setSelectedLocation}
              label="Location"
              options={locationOptions.map((location) => ({
                value: location,
                label: locationLabel(location),
              }))}
            />
          ) : null}

          {employees.length === 0 ? (
            <SectionCard>
              <EmptyState
                icon={<UsersIcon className="size-14" />}
                title="Nobody to schedule yet"
                description="Invite your employees to start planning shifts."
                actionLabel="Invite employees"
                actionHref="/dashboard/employees/invite"
              />
            </SectionCard>
          ) : (
            <DashboardCard
              title={locationLabel(selectedLocation)}
              description={`${shifts.length} ${shifts.length === 1 ? "shift" : "shifts"} · ${scheduled} of ${employees.length} ${employees.length === 1 ? "person" : "people"} scheduled`}
              action={weekNav}
            >
              <div className={cn("overflow-x-auto transition-opacity", isPlaceholderData && "opacity-60")}>
                <table className="w-full min-w-[1020px] table-fixed border-separate border-spacing-0 text-sm">
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className="sticky left-0 z-10 w-[210px] bg-white pb-3 pr-3 text-left align-bottom text-[13px] font-medium text-ink-3"
                      >
                        Employee
                      </th>
                      {days.map((day) => {
                        const today = isToday(day);
                        const onShift = perDay.get(dayKey(day)) ?? 0;
                        return (
                          <th
                            key={day.toISOString()}
                            scope="col"
                            className={cn(
                              "rounded-t-lg border-l border-transparent px-2 pb-3 text-left align-bottom font-normal",
                              isWeekend(day) && "bg-surface/60",
                            )}
                          >
                            <span className="flex items-center gap-1.5 pt-1.5">
                              <span className="text-[13px] font-medium text-ink-3">
                                {format(day, "EEE")}
                              </span>
                              <span
                                className={cn(
                                  "flex size-7 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
                                  today ? "bg-primary text-white" : "text-ink",
                                )}
                              >
                                {format(day, "d")}
                              </span>
                            </span>
                            <span className="block text-xs text-ink-3">
                              {onShift ? `${onShift} on shift` : "None yet"}
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {employees.map((employee) => (
                      <tr key={employee.employeeId}>
                        <th
                          scope="row"
                          className="sticky left-0 z-10 border-t border-line-faint bg-white py-2 pr-3 text-left font-normal"
                        >
                          <button
                            type="button"
                            onClick={() => setSettingDaysFor(employee)}
                            title="Set the days they work"
                            className="-mx-1.5 flex w-[calc(100%+12px)] cursor-pointer items-center gap-2.5 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary/40"
                          >
                            <Avatars name={employee.employeeName} size="sm" />
                            <span className="min-w-0">
                              <span className="block truncate font-semibold capitalize text-ink">
                                {employee.employeeName}
                              </span>
                              <span className="block truncate text-xs capitalize text-ink-3">
                                {employee.jobTitle || "Set working days"}
                              </span>
                            </span>
                          </button>
                        </th>

                        {days.map((day) => (
                          <DayCell
                            key={day.toISOString()}
                            date={day}
                            employee={employee}
                            shifts={byCell.get(cellKey(employee.employeeId, dayKey(day))) ?? []}
                            onDropShift={handleDrop}
                            onOpenShiftModal={openShiftModal}
                            onChangeShift={changeShift}
                          />
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </DashboardCard>
          )}
        </div>
      )}

      <WorkingDaysDialog
        open={Boolean(settingDaysFor)}
        onClose={() => setSettingDaysFor(null)}
        employee={settingDaysFor}
        weekStart={weekStart}
        thisWeek={
          settingDaysFor ? shifts.filter((shift) => shift.employeeId === settingDaysFor.employeeId) : []
        }
      />

      <ShiftModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={modalPrefill}
        isEditing={Boolean(editingId)}
        id={editingId}
      />
    </DndProvider>
  );
}
