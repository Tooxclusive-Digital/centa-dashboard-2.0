"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { useSession } from "next-auth/react";

import { useToast } from "@/shared/hooks/use-toast";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

const STORAGE_PREFIX = "clock-in-timer";
type StoredState = { clockIn?: number; clockOut?: number; running: boolean };

function loadState(userId: string): StoredState {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}:${userId}`);
    return raw ? (JSON.parse(raw) as StoredState) : { running: false };
  } catch {
    return { running: false };
  }
}

function saveState(userId: string, state: StoredState) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}:${userId}`, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
}

function getPosition() {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Geolocation is not supported by this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 8000,
    });
  });
}

/** Why clocking failed: geolocation errors, or the API's message. */
function failureMessage(error: unknown, action: string) {
  const err = error as {
    message?: string;
    code?: number;
    response?: { data?: { error?: { message?: string } } };
  } | null;
  if (err?.message === "Geolocation is not supported by this browser.") return err.message;
  if (err?.code === 1 || err?.message?.includes?.("denied")) {
    return `Location permission denied. Enable it to clock ${action}.`;
  }
  return err?.response?.data?.error?.message || "Try again later.";
}

export type ClockPhase = "idle" | "running" | "done";

/** Today's clock-in state, ticking once a second. */
export function useClock() {
  const { data: session, status } = useSession();
  const axios = useAxiosAuth();
  const { toast } = useToast();

  const userId = session?.user?.id;
  const employeeId = session?.employeeId ?? userId;

  const [ready, setReady] = useState(false);
  const [clockIn, setClockIn] = useState<Date | null>(null);
  const [clockOut, setClockOut] = useState<Date | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status !== "authenticated" || !employeeId || !userId) return;
    let cancelled = false;

    const restoreStored = () => {
      const stored = loadState(userId);
      setClockIn(stored.clockIn ? new Date(stored.clockIn) : null);
      setClockOut(stored.clockOut ? new Date(stored.clockOut) : null);
    };

    (async () => {
      try {
        const res = await axios.get(`/api/clock-in-out/status/${employeeId}`);
        if (cancelled) return;
        if (res.data?.status === "success") {
          const { checkInTime, checkOutTime } = res.data.data;
          setClockIn(checkInTime ? new Date(checkInTime) : null);
          setClockOut(checkOutTime ? new Date(checkOutTime) : null);
        } else {
          restoreStored();
        }
      } catch {
        if (!cancelled) restoreStored();
      } finally {
        if (!cancelled) setReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [status, employeeId, userId, axios]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!ready || !userId) return;
    saveState(userId, {
      clockIn: clockIn?.getTime(),
      clockOut: clockOut?.getTime(),
      running: Boolean(clockIn && !clockOut),
    });
  }, [ready, userId, clockIn, clockOut]);

  const send = async (action: "in" | "out") => {
    setBusy(true);
    try {
      const { coords } = await getPosition();
      const res = await axios.post(`/api/clock-in-out/clock-${action}`, {
        latitude: String(coords.latitude),
        longitude: String(coords.longitude),
      });
      if (res.data?.status === "success") {
        const at = new Date();
        if (action === "in") {
          setClockIn(at);
          setClockOut(null);
        } else {
          setClockOut(at);
        }
        toast({
          title: action === "in" ? "Clocked in" : "Clocked out",
          description: `at ${format(at, "h:mm a")}`,
          variant: "success",
        });
      }
    } catch (err) {
      toast({
        title: `Clock ${action} failed`,
        description: failureMessage(err, action),
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const phase: ClockPhase = !clockIn ? "idle" : clockOut ? "done" : "running";

  return {
    ready,
    phase,
    clockIn,
    clockOut,
    now,
    busy,
    startWork: () => send("in"),
    finishWork: () => send("out"),
  };
}
