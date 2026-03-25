import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type StatusType =
  | "PENDING"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "AVAILABLE"
  | "ON_TRIP"
  | "MAINTENANCE"
  | "SICK"
  | "FIRED"

interface StatusBadgeProps {
  status: StatusType | string
  className?: string
}

/** Пары фон/текст подобраны для контраста ≥ ~4.5:1 (светлая и тёмная тема) */
const orderStyles: Record<string, string> = {
  PENDING:
    "border border-amber-300/90 bg-amber-100 text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/50 dark:text-amber-50",
  IN_PROGRESS:
    "border border-blue-300/90 bg-blue-100 text-blue-950 dark:border-blue-700/80 dark:bg-blue-950/50 dark:text-blue-50",
  ON_TRIP:
    "border border-blue-300/90 bg-blue-100 text-blue-950 dark:border-blue-700/80 dark:bg-blue-950/50 dark:text-blue-50",
  COMPLETED:
    "border border-emerald-300/90 bg-emerald-100 text-emerald-950 dark:border-emerald-700/80 dark:bg-emerald-950/50 dark:text-emerald-50",
  CANCELLED:
    "border border-rose-300/90 bg-rose-100 text-rose-950 dark:border-rose-800/80 dark:bg-rose-950/55 dark:text-rose-50",
}

const fleetStyles: Record<string, string> = {
  AVAILABLE:
    "border border-emerald-300/90 bg-emerald-100 text-emerald-950 dark:border-emerald-700/80 dark:bg-emerald-950/50 dark:text-emerald-50",
  MAINTENANCE:
    "border border-orange-300/90 bg-orange-100 text-orange-950 dark:border-orange-800/70 dark:bg-orange-950/50 dark:text-orange-50",
  SICK:
    "border border-violet-300/90 bg-violet-100 text-violet-950 dark:border-violet-700/80 dark:bg-violet-950/50 dark:text-violet-50",
  FIRED:
    "border border-slate-300/90 bg-slate-200 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100",
}

export function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  const combined = cn(
    "font-medium shadow-none hover:opacity-95",
    orderStyles[status] ?? fleetStyles[status],
    className
  )

  switch (status) {
    case "PENDING":
      return <Badge className={combined}>Ожидает машины</Badge>
    case "IN_PROGRESS":
    case "ON_TRIP":
      return <Badge className={combined}>В пути</Badge>
    case "COMPLETED":
      return <Badge className={combined}>Доставлен</Badge>
    case "CANCELLED":
      return <Badge className={combined}>Отменен</Badge>
    case "AVAILABLE":
      return <Badge className={combined}>Свободен</Badge>
    case "MAINTENANCE":
      return <Badge className={combined}>На ТО</Badge>
    case "SICK":
      return <Badge className={combined}>Больничный</Badge>
    case "FIRED":
      return <Badge className={combined}>Уволен</Badge>
    default:
      return (
        <Badge variant="outline" className={cn("border-border text-foreground", className)}>
          {status}
        </Badge>
      )
  }
}
