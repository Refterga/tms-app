"use client"

import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { useSession, signOut } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { LogOut } from "lucide-react"
import { roleLabelRu } from "@/lib/permissions"
import { ThemeToggle } from "@/components/theme-toggle"

export function MainLayout({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession()
  const role = (session?.user as { role?: string })?.role ?? "OPERATOR"

  return (
    <SidebarProvider>
      <AppSidebar />
      <main className="flex-1 w-full overflow-hidden flex flex-col min-h-screen bg-muted/30">
        <div className="flex h-16 items-center gap-4 border-b border-border bg-card/90 backdrop-blur-sm px-6 shadow-sm z-10">
          <SidebarTrigger className="text-muted-foreground" />
          <h1 className="font-semibold text-lg bg-gradient-to-r from-foreground to-muted-foreground bg-clip-text text-transparent">
            TMS Логистика
          </h1>
          <div className="ml-auto flex items-center gap-3 sm:gap-5">
            <ThemeToggle />
            <div className="flex flex-col items-end">
              <span className="text-sm font-semibold text-foreground">{session?.user?.name || "Пользователь"}</span>
              <span className="text-xs text-muted-foreground">{roleLabelRu(role)}</span>
            </div>
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center font-bold text-sm shadow-md shadow-indigo-500/25">
              {session?.user?.name?.charAt(0) || "U"}
            </div>
            <div className="h-6 w-px bg-border hidden sm:block" />
            <Button variant="ghost" size="sm" onClick={() => signOut()} className="text-muted-foreground hover:text-destructive">
              <LogOut className="h-4 w-4 mr-2" /> Выйти
            </Button>
          </div>
        </div>
        <div className="p-8 flex-1 overflow-auto">{children}</div>
      </main>
    </SidebarProvider>
  )
}
