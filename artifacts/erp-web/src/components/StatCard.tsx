import React from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: { value: number; label: string; isPositive: boolean };
  className?: string;
  delay?: number;
}

export function StatCard({ title, value, subtitle, icon, trend, className, delay = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      whileHover={{ y: -2, transition: { duration: 0.2 } }}
      className={cn(
        "bg-card p-6 rounded-2xl shadow-sm border border-border/50 hover:shadow-lg transition-shadow duration-300 relative overflow-hidden group cursor-default",
        className
      )}
    >
      <div className="absolute top-0 right-0 p-4 opacity-8 group-hover:opacity-15 transition-opacity transform group-hover:scale-110 group-hover:-translate-y-1 group-hover:translate-x-1 duration-500 pointer-events-none">
        {icon}
      </div>

      <div className="flex justify-between items-start mb-3">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">{title}</h3>
      </div>

      <div className="flex items-baseline gap-2">
        <div className="text-3xl font-display font-bold text-foreground tracking-tight">{value}</div>
      </div>

      {(subtitle || trend) && (
        <div className="mt-4 flex items-center gap-2 text-sm">
          {trend && (
            <span className={cn(
              "inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-md text-xs",
              trend.isPositive
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
                : "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400"
            )}>
              {trend.isPositive
                ? <TrendingUp className="w-3 h-3" />
                : <TrendingDown className="w-3 h-3" />
              }
              {trend.isPositive ? '+' : ''}{trend.value}%
            </span>
          )}
          {subtitle && <span className="text-muted-foreground text-xs">{subtitle}</span>}
        </div>
      )}
    </motion.div>
  );
}
