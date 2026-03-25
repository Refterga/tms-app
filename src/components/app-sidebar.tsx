"use client"

import { Home, Settings, Truck, Users, Briefcase, FileText } from "lucide-react"
import Link from "next/link"
import { useSession } from "next-auth/react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

type NavItem = {
  title: string
  url: string
  icon: typeof Home
  /** Пусто — доступно всем авторизованным ролям */
  roles?: string[]
}

const items: NavItem[] = [
  { title: "Дашборд", url: "/", icon: Home },
  { title: "Рейсы (Заявки)", url: "/orders", icon: FileText },
  { title: "Автопарк", url: "/trucks", icon: Truck, roles: ["ADMIN", "LOGISTICIAN"] },
  { title: "Водители", url: "/drivers", icon: Users, roles: ["ADMIN", "LOGISTICIAN"] },
  { title: "Клиенты", url: "/clients", icon: Briefcase, roles: ["ADMIN", "OPERATOR", "ACCOUNTANT"] },
  { title: "Настройки", url: "/settings", icon: Settings, roles: ["ADMIN"] },
]

function isVisible(role: string | undefined, entry: NavItem) {
  if (!entry.roles?.length) return true
  return role ? entry.roles.includes(role) : false
}

export function AppSidebar() {
  const { data: session } = useSession()
  const role = (session?.user as { role?: string })?.role

  const visible = items.filter((item) => isVisible(role, item))

  return (
    <Sidebar className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            TMS Логистика
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visible.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton render={<Link href={item.url} />}>
                    <item.icon className="text-indigo-600" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
