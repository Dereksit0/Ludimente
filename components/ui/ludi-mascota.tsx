import { cn } from "@/lib/utils";

/** Estrella decorativa con animación de parpadeo suave. */
export function Estrella({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("animate-estrella-twinkle", className)}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2l2.4 6.5L21 9.3l-5 4.6L17.5 21 12 17.3 6.5 21 8 13.9l-5-4.6 6.6-.8z" />
    </svg>
  );
}
