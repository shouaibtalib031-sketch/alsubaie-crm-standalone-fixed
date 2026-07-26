import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Arabic labels
export const STATUS_LABELS: Record<string, string> = {
  new: "جديدة",
  open: "مفتوحة",
  in_progress: "قيد المعالجة",
  resolved: "محلولة",
  closed: "مغلقة",
};

export const PRIORITY_LABELS: Record<string, string> = {
  urgent: "عاجل",
  high: "عالي",
  medium: "متوسط",
  low: "منخفض",
};

export const CATEGORY_LABELS: Record<string, string> = {
  complaint: "شكوى",
  request: "طلب",
  inquiry: "استفسار",
  suggestion: "اقتراح",
  other: "أخرى",
};

export const CHANNEL_LABELS: Record<string, string> = {
  whatsapp: "واتساب",
  email: "بريد إلكتروني",
  web_form: "نموذج ويب",
  phone: "هاتف",
  other: "أخرى",
};

export const CHANNEL_ICONS: Record<string, string> = {
  whatsapp: "💬",
  email: "📧",
  web_form: "🌐",
  phone: "📞",
  other: "📋",
};

export const STATUS_COLORS: Record<string, string> = {
  new: "bg-blue-100 text-blue-700 border-blue-200",
  open: "bg-cyan-100 text-cyan-700 border-cyan-200",
  in_progress: "bg-amber-100 text-amber-700 border-amber-200",
  resolved: "bg-green-100 text-green-700 border-green-200",
  closed: "bg-gray-100 text-gray-600 border-gray-200",
};

export const PRIORITY_COLORS: Record<string, string> = {
  urgent: "bg-red-100 text-red-700 border-red-200",
  high: "bg-orange-100 text-orange-700 border-orange-200",
  medium: "bg-yellow-100 text-yellow-700 border-yellow-200",
  low: "bg-green-100 text-green-700 border-green-200",
};

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateShort(date: Date | string | null | undefined): string {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function timeAgo(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const now = Date.now();
  const d = new Date(date).getTime();
  const diff = now - d;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return "الآن";
  if (minutes < 60) return `منذ ${minutes} دقيقة`;
  if (hours < 24) return `منذ ${hours} ساعة`;
  if (days < 7) return `منذ ${days} يوم`;
  return formatDateShort(date);
}

export function getSlaStatus(slaDeadline: Date | string | null | undefined, slaBreached: boolean | null): {
  label: string; color: string; percentage: number;
} {
  if (slaBreached) return { label: "تجاوز SLA", color: "text-red-600", percentage: 100 };
  if (!slaDeadline) return { label: "لا يوجد SLA", color: "text-gray-400", percentage: 0 };
  const now = Date.now();
  const deadline = new Date(slaDeadline).getTime();
  const remaining = deadline - now;
  if (remaining <= 0) return { label: "تجاوز SLA", color: "text-red-600", percentage: 100 };
  const hours = remaining / 3600000;
  if (hours <= 1) return { label: `${Math.round(hours * 60)} دقيقة متبقية`, color: "text-red-500", percentage: 90 };
  if (hours <= 4) return { label: `${Math.round(hours)} ساعة متبقية`, color: "text-orange-500", percentage: 70 };
  if (hours <= 24) return { label: `${Math.round(hours)} ساعة متبقية`, color: "text-yellow-600", percentage: 40 };
  return { label: `${Math.floor(hours / 24)} يوم متبقي`, color: "text-green-600", percentage: 15 };
}
