import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-sm border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider transition-colors focus:outline-none focus:ring-1 focus:ring-ring",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground hover:bg-primary/90",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "text-foreground border-border bg-background",
        success:
          "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        warning:
          "border-[#FDE68A] bg-[#FEF3C7] text-[#92400E] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
        purple:
          "border-[#E9D5FF] bg-[#FAF5FF] text-[#6B21A8] dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
        blue:
          "border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF] dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
        rose:
          "border-[#FECACA] bg-[#FDF2F2] text-[#8B0000] dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
