"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { FiCalendar } from "react-icons/fi";
import { formatBrDate } from "@/lib/dates";

type DateRangePickerProps = {
  from: string;
  to: string;
  onChange: (next: { from: string; to: string }) => void;
};

function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <button
      type="button"
      onClick={() => {
        const input = inputRef.current;
        if (!input) return;
        if (typeof input.showPicker === "function") {
          input.showPicker();
        } else {
          input.focus();
          input.click();
        }
      }}
      className="group relative flex items-center gap-2.5 rounded-xl border border-eco-border bg-eco-glass px-3.5 py-2.5 text-left transition-all duration-300 hover:border-eco-lime/45 hover:bg-eco-navy-soft/30"
    >
      <FiCalendar className="text-eco-lime transition-transform duration-300 group-hover:scale-110" />
      <span className="flex flex-col">
        <span className="text-[10px] tracking-[0.18em] text-eco-mist uppercase">
          {label}
        </span>
        <span className="font-medium text-eco-white tabular-nums">
          {formatBrDate(value)}
        </span>
      </span>
      <input
        ref={inputRef}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pointer-events-none absolute inset-0 opacity-0"
        tabIndex={-1}
        aria-hidden
      />
    </button>
  );
}

export default function DateRangePicker({
  from,
  to,
  onChange,
}: DateRangePickerProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15, duration: 0.45 }}
      className="flex flex-wrap items-center gap-2 sm:gap-3"
    >
      <DateField
        label="De"
        value={from}
        onChange={(value) =>
          onChange({ from: value, to: value > to ? value : to })
        }
      />
      <span className="text-xs tracking-[0.2em] text-eco-mist uppercase">
        até
      </span>
      <DateField
        label="Até"
        value={to}
        onChange={(value) =>
          onChange({ from: value < from ? value : from, to: value })
        }
      />
    </motion.div>
  );
}
