"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

export function LiveCountdown({ targetDate }: { targetDate: Date | string }) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  }>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isConcluded, setIsConcluded] = useState(false);

  useEffect(() => {
    const end = new Date(targetDate).getTime();

    const updateTimer = () => {
      const now = new Date().getTime();
      const diff = end - now;

      if (diff <= 0) {
        setIsConcluded(true);
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      setIsConcluded(false);
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  if (isConcluded) {
    return (
      <div className="flex items-center gap-2 px-4 py-2 rounded-lg badge-pastel-rose shadow-2xs">
        <CheckCircle2 className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
        <span className="text-xs font-bold uppercase tracking-wider">Sprint Concluded</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex flex-col items-center justify-center p-2 rounded-lg badge-pastel-blue min-w-[50px] shadow-2xs">
        <span className="text-lg font-black leading-none">{String(timeLeft.days).padStart(2, "0")}</span>
        <span className="text-[9px] uppercase font-bold tracking-wider opacity-80 mt-1">Days</span>
      </div>

      <span className="font-bold text-primary">:</span>

      <div className="flex flex-col items-center justify-center p-2 rounded-lg badge-pastel-blue min-w-[50px] shadow-2xs">
        <span className="text-lg font-black leading-none">{String(timeLeft.hours).padStart(2, "0")}</span>
        <span className="text-[9px] uppercase font-bold tracking-wider opacity-80 mt-1">Hours</span>
      </div>

      <span className="font-bold text-primary">:</span>

      <div className="flex flex-col items-center justify-center p-2 rounded-lg badge-pastel-blue min-w-[50px] shadow-2xs">
        <span className="text-lg font-black leading-none">{String(timeLeft.minutes).padStart(2, "0")}</span>
        <span className="text-[9px] uppercase font-bold tracking-wider opacity-80 mt-1">Mins</span>
      </div>

      <span className="font-bold text-primary">:</span>

      <div className="flex flex-col items-center justify-center p-2 rounded-lg badge-pastel-amber min-w-[50px] shadow-2xs">
        <span className="text-lg font-black text-amber-700 dark:text-amber-300 leading-none">
          {String(timeLeft.seconds).padStart(2, "0")}
        </span>
        <span className="text-[9px] uppercase font-bold tracking-wider opacity-80 mt-1">Secs</span>
      </div>
    </div>
  );
}
