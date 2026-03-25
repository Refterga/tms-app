"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Truck, Lock, Mail, ArrowRight, Shield } from "lucide-react"
import { ThemeToggle } from "@/components/theme-toggle"
import { FieldError } from "@/components/ui/field-error"
import { errEmail, errRequired } from "@/lib/validation"

const demos = [
  { role: "Админ", email: "admin@tms.ru", pass: "admin", tint: "from-indigo-500/15 to-violet-500/10 border-indigo-200/60" },
  { role: "Оператор", email: "operator@tms.ru", pass: "operator123", tint: "from-emerald-500/15 to-teal-500/10 border-emerald-200/60" },
  { role: "Логист", email: "logist@tms.ru", pass: "logist123", tint: "from-amber-500/15 to-orange-500/10 border-amber-200/60" },
  { role: "Бухгалтер", email: "accountant@tms.ru", pass: "acc123", tint: "from-sky-500/15 to-blue-500/10 border-sky-200/60" },
]

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("admin@tms.ru")
  const [password, setPassword] = useState("admin")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    const next: Record<string, string> = {}
    const em = errEmail(email)
    if (em) next.email = em
    const pw = errRequired(password, "Введите пароль")
    if (pw) next.password = pw
    else if (password.length < 4) next.password = "Минимум 4 символа"
    setFieldErrors(next)
    if (Object.keys(next).length > 0) return

    setIsLoading(true)
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      })

      if (res?.error) {
        setError("Неверный email или пароль")
      } else {
        setFieldErrors({})
        router.push("/")
        router.refresh()
      }
    } catch {
      setError("Произошла ошибка при входе")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-100 via-background to-violet-100 dark:from-indigo-950/40 dark:via-background dark:to-violet-950/30">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22%236366f1%22 fill-opacity=%220.06%22%3E%3Cpath d=%22M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-70 pointer-events-none" />
      <div className="absolute right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-lg relative z-10">
        <div className="flex justify-center mb-8">
          <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 flex items-center justify-center shadow-xl shadow-indigo-500/30 ring-4 ring-white/50">
            <Truck className="h-10 w-10 text-white" />
          </div>
        </div>

        <Card className="border border-border shadow-2xl shadow-indigo-500/10 bg-card/95 backdrop-blur-md overflow-hidden">
          <CardHeader className="space-y-2 text-center pb-2">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300 mb-1">
              <Shield className="h-5 w-5" />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-foreground">Вход в TMS</CardTitle>
            <CardDescription className="text-muted-foreground text-base">
              Система учёта грузоперевозок — авторизация по базе пользователей
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@tms.ru"
                    className="pl-10 h-11 bg-background"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={!!fieldErrors.email}
                    aria-describedby={fieldErrors.email ? "login-email-err" : undefined}
                  />
                </div>
                <FieldError id="login-email-err" message={fieldErrors.email} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Пароль</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <Input
                    id="password"
                    type="password"
                    className="pl-10 h-11 bg-background"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={!!fieldErrors.password}
                    aria-describedby={fieldErrors.password ? "login-pass-err" : undefined}
                  />
                </div>
                <FieldError id="login-pass-err" message={fieldErrors.password} />
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-100 text-rose-700 text-sm font-medium">{error}</div>
              )}

              <Button
                type="submit"
                className="w-full h-11 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-lg shadow-indigo-500/25"
                disabled={isLoading}
              >
                {isLoading ? "Вход…" : "Войти"}
                {!isLoading && <ArrowRight className="ml-2 h-4 w-4" />}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex flex-col border-t border-border px-6 py-5 bg-muted/40 rounded-b-xl gap-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide text-center">Тестовые учётные записи</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {demos.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => {
                    setEmail(d.email)
                    setPassword(d.pass)
                  }}
                  className={`text-left rounded-xl border px-3 py-2.5 text-xs transition hover:ring-2 hover:ring-indigo-300/50 bg-gradient-to-br ${d.tint}`}
                >
                  <span className="font-semibold text-slate-800 block">{d.role}</span>
                  <span className="text-slate-600 font-mono">{d.email}</span>
                </button>
              ))}
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
