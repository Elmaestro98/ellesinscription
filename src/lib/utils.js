// Petit utilitaire de shadcn/ui : assemble des classes Tailwind sans conflit.
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
