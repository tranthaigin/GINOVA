"use client";

import React from "react";
import { motion } from "framer-motion";

export function AuroraBackground({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-zinc-950">
      <motion.div
        animate={{
          scale: [1, 1.12, 1],
          opacity: [0.35, 0.5, 0.35],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[780px] -translate-x-1/2 rounded-full bg-gradient-to-r from-sky-500/25 via-indigo-500/20 to-cyan-400/25 blur-3xl"
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function BlurText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <motion.h1
      initial={{ opacity: 0, filter: "blur(10px)", y: 12 }}
      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={className}
    >
      {text}
    </motion.h1>
  );
}
