import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  glass?: boolean;
}

export default function Card({ children, className, glass = true }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border transition-all duration-200",
        glass
          ? "bg-white/8 backdrop-blur-sm border-white/15 hover:bg-white/10"
          : "bg-[#1a1a2e] border-white/10",
        className
      )}
    >
      {children}
    </div>
  );
}
