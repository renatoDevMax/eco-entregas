"use client";

import { useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";

type IconButtonProps = {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  tone?: "default" | "lime" | "whatsapp" | "muted";
  children: ReactNode;
};

export default function IconButton({
  label,
  onClick,
  disabled,
  tone = "default",
  children,
}: IconButtonProps) {
  const [hovered, setHovered] = useState(false);

  const tones = {
    default:
      "border-eco-border bg-eco-glass text-eco-white hover:border-eco-lime/50 hover:text-eco-lime",
    lime: "border-eco-lime/40 bg-eco-lime/15 text-eco-lime hover:bg-eco-lime/25",
    whatsapp:
      "border-eco-border bg-eco-glass text-[#25D366] hover:border-[#25D366]/50 hover:bg-[#25D366]/10",
    muted:
      "border-eco-border/60 bg-eco-glass/50 text-eco-mist/50 cursor-default",
  };

  return (
    <motion.button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      whileHover={disabled ? undefined : { scale: 1.06 }}
      whileTap={disabled ? undefined : { scale: 0.94 }}
      className={`relative flex h-11 w-11 items-center justify-center rounded-xl border text-lg transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${tones[tone]}`}
    >
      {children}

      <AnimatePresence>
        {hovered && !disabled ? (
          <motion.span
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-none absolute top-[calc(100%+10px)] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-lg border border-eco-border bg-eco-navy-deep/95 px-2.5 py-1.5 text-[11px] font-medium tracking-wide text-eco-white shadow-[0_12px_30px_rgba(0,0,0,0.35)] backdrop-blur-md"
          >
            {label}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </motion.button>
  );
}
