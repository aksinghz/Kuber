import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: string = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateString: string | undefined | null) {
  if (!dateString) return "-";
  try {
    return format(new Date(dateString), 'dd MMM yyyy');
  } catch (e) {
    return dateString;
  }
}

export function formatNumber(num: number) {
  return new Intl.NumberFormat('en-IN').format(num);
}
