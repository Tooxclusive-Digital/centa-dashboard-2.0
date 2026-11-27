import { useState } from "react";
import { format, isValid, parse } from "date-fns";
import { CalendarIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

import { Input } from "./input";

const DEFAULT_TIME = "09:00";

/**
 * A date and a time, as one local value: "yyyy-MM-dd'T'HH:mm", ready for
 * `new Date(value)`. An empty or unreadable value shows "Pick a date"
 * rather than failing.
 */
export function DateTimeInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);

  const [datePart = "", timePart = ""] = (typeof value === "string" ? value : "").split("T");
  const parsed = datePart ? parse(datePart, "yyyy-MM-dd", new Date()) : null;
  const selectedDate = parsed && isValid(parsed) ? parsed : null;
  const time = /^\d{2}:\d{2}/.test(timePart) ? timePart.slice(0, 5) : DEFAULT_TIME;

  const emit = (date: string, at: string) => onChange(date ? `${date}T${at}` : "");

  return (
    <div className="flex items-center gap-2">
      <Popover open={open} onOpenChange={setOpen} modal={true}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !selectedDate && "text-muted-foreground",
            )}
          >
            {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="z-99999 w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selectedDate ?? undefined}
            captionLayout="dropdown"
            onSelect={(date) => {
              if (date) {
                emit(format(date, "yyyy-MM-dd"), time);
                setOpen(false);
              }
            }}
            disabled={(date) => date > new Date("2100-01-01") || date < new Date("1900-01-01")}
          />
        </PopoverContent>
      </Popover>
      <Input
        type="time"
        aria-label="Time"
        value={time}
        onChange={(event) =>
          emit(selectedDate ? datePart : format(new Date(), "yyyy-MM-dd"), event.target.value || DEFAULT_TIME)
        }
        className="w-32 shrink-0 bg-background"
      />
    </div>
  );
}
