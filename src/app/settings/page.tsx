"use client"

import { useEffect, useState } from "react"
import { MainLayout } from "@/components/layout/main-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useSession } from "next-auth/react"
import { getCompanySettings, updateCompanySettings } from "@/app/actions/settings"
import { Building2, Landmark, Loader2, Save, ShieldAlert, Sparkles } from "lucide-react"
import { FieldError } from "@/components/ui/field-error"
import { errRequired, errEmail } from "@/lib/validation"

type Row = Awaited<ReturnType<typeof getCompanySettings>>

export default function SettingsPage() {
  const { data: session } = useSession()
  const userRole = (session?.user as { role?: string })?.role || "OPERATOR"
  const [row, setRow] = useState<Row>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      const data = await getCompanySettings()
      if (!cancelled) {
        setRow(data)
        setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage(null)
    const fd = new FormData(e.currentTarget)
    const next: Record<string, string> = {}
    const cn = errRequired(fd.get("companyName"), "Укажите название организации")
    if (cn) next.companyName = cn
    const mail = String(fd.get("companyEmail") ?? "").trim()
    if (mail) {
      const em = errEmail(mail)
      if (em) next.companyEmail = em
    }
    setFieldErrors(next)
    if (Object.keys(next).length > 0) return

    setSaving(true)
    const res = await updateCompanySettings(fd)
    setSaving(false)
    if ("error" in res && res.error) {
      setMessage({ type: "err", text: res.error })
      return
    }
    setMessage({ type: "ok", text: "Изменения сохранены" })
    setFieldErrors({})
    const data = await getCompanySettings()
    setRow(data)
  }

  if (userRole !== "ADMIN") {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center min-h-[55vh] space-y-4">
          <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-rose-100 to-amber-50 text-rose-600 flex items-center justify-center shadow-inner">
            <ShieldAlert className="h-10 w-10" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Доступ запрещён</h2>
          <p className="text-slate-500 text-center max-w-md leading-relaxed">
            Раздел настроек доступен только администратору. Обратитесь к владельцу системы, если нужны изменения реквизитов.
          </p>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="space-y-8 max-w-5xl mx-auto pb-12">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-8 text-white shadow-xl shadow-indigo-500/20">
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-black/10 blur-2xl" />
          <div className="relative flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-indigo-100 text-sm font-medium flex items-center gap-2">
                <Sparkles className="h-4 w-4" /> Параметры организации
              </p>
              <h2 className="text-3xl font-bold tracking-tight mt-1">Настройки компании</h2>
              <p className="text-indigo-100/90 mt-2 max-w-xl text-sm leading-relaxed">
                Данные используются в печатных формах накладных и в шапке документов. Хранятся в базе данных.
              </p>
            </div>
            <Building2 className="h-16 w-16 text-white/25 hidden md:block" />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24 text-slate-500 gap-3">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
            Загрузка…
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-8" noValidate>
            {message && (
              <div
                className={`rounded-xl px-4 py-3 text-sm font-medium ${
                  message.type === "ok" ? "bg-emerald-50 text-emerald-800 border border-emerald-200/80" : "bg-rose-50 text-rose-800 border border-rose-200/80"
                }`}
              >
                {message.text}
              </div>
            )}

            <Card className="border-slate-200/80 shadow-md shadow-slate-200/40 overflow-hidden">
              <CardHeader className="bg-slate-50/80 border-b border-slate-100">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Building2 className="h-5 w-5 text-indigo-600" />
                  Юридический адрес и контакты
                </CardTitle>
                <CardDescription>Как указано в учредительных документах</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 pt-6">
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="companyName">Название организации</Label>
                    <Input
                      id="companyName"
                      name="companyName"
                      defaultValue={row?.companyName ?? ""}
                      className="bg-background"
                      placeholder='ООО «…»'
                      aria-invalid={!!fieldErrors.companyName}
                      aria-describedby={fieldErrors.companyName ? "set-company" : undefined}
                    />
                    <FieldError id="set-company" message={fieldErrors.companyName} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="inn">ИНН</Label>
                    <Input id="inn" name="inn" defaultValue={row?.inn ?? ""} className="font-mono text-sm" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="kpp">КПП</Label>
                    <Input id="kpp" name="kpp" defaultValue={row?.kpp ?? ""} className="font-mono text-sm" />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="legalAddress">Юридический адрес</Label>
                    <Input id="legalAddress" name="legalAddress" defaultValue={row?.legalAddress ?? ""} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Телефон</Label>
                    <Input id="phone" name="phone" defaultValue={row?.phone ?? ""} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="companyEmail">Email</Label>
                    <Input
                      id="companyEmail"
                      name="companyEmail"
                      type="email"
                      defaultValue={row?.companyEmail ?? ""}
                      aria-invalid={!!fieldErrors.companyEmail}
                      aria-describedby={fieldErrors.companyEmail ? "set-email" : undefined}
                    />
                    <FieldError id="set-email" message={fieldErrors.companyEmail} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="directorTitle">Должность руководителя</Label>
                    <Input id="directorTitle" name="directorTitle" defaultValue={row?.directorTitle ?? ""} placeholder="Генеральный директор" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="directorName">ФИО руководителя</Label>
                    <Input id="directorName" name="directorName" defaultValue={row?.directorName ?? ""} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/80 shadow-md shadow-slate-200/40 overflow-hidden">
              <CardHeader className="bg-slate-50/80 border-b border-slate-100">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Landmark className="h-5 w-5 text-violet-600" />
                  Банковские реквизиты
                </CardTitle>
                <CardDescription>Для счетов и актов (при необходимости)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 pt-6">
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="bankName">Наименование банка</Label>
                    <Input id="bankName" name="bankName" defaultValue={row?.bankName ?? ""} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bik">БИК</Label>
                    <Input id="bik" name="bik" className="font-mono text-sm" defaultValue={row?.bik ?? ""} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="corrAccount">Корр. счёт</Label>
                    <Input id="corrAccount" name="corrAccount" className="font-mono text-sm" defaultValue={row?.corrAccount ?? ""} />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="bankAccount">Расчётный счёт</Label>
                    <Input id="bankAccount" name="bankAccount" className="font-mono text-sm" defaultValue={row?.bankAccount ?? ""} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end gap-3">
              <Button type="submit" disabled={saving} className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-lg shadow-indigo-500/25 min-w-[200px]">
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Сохранение…
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Сохранить изменения
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </MainLayout>
  )
}
