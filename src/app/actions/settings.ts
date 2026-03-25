"use server"

import prisma from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { requireAuth } from "@/lib/auth"
import { canManageSettings } from "@/lib/permissions"

export async function getCompanySettings() {
  const a = await requireAuth()
  if (!a.ok) return null
  return prisma.companySettings.findUnique({ where: { id: "default" } })
}

export async function updateCompanySettings(formData: FormData) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canManageSettings(a.role)) return { error: "Недостаточно прав" }

  const companyName = (formData.get("companyName") as string)?.trim()
  if (!companyName) return { error: "Укажите название компании" }

  await prisma.companySettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      companyName,
      legalAddress: strOrNull(formData, "legalAddress"),
      inn: strOrNull(formData, "inn"),
      kpp: strOrNull(formData, "kpp"),
      companyEmail: strOrNull(formData, "companyEmail"),
      phone: strOrNull(formData, "phone"),
      directorTitle: strOrNull(formData, "directorTitle"),
      directorName: strOrNull(formData, "directorName"),
      bankName: strOrNull(formData, "bankName"),
      bankAccount: strOrNull(formData, "bankAccount"),
      corrAccount: strOrNull(formData, "corrAccount"),
      bik: strOrNull(formData, "bik"),
    },
    update: {
      companyName,
      legalAddress: strOrNull(formData, "legalAddress"),
      inn: strOrNull(formData, "inn"),
      kpp: strOrNull(formData, "kpp"),
      companyEmail: strOrNull(formData, "companyEmail"),
      phone: strOrNull(formData, "phone"),
      directorTitle: strOrNull(formData, "directorTitle"),
      directorName: strOrNull(formData, "directorName"),
      bankName: strOrNull(formData, "bankName"),
      bankAccount: strOrNull(formData, "bankAccount"),
      corrAccount: strOrNull(formData, "corrAccount"),
      bik: strOrNull(formData, "bik"),
    },
  })

  revalidatePath("/settings")
  revalidatePath("/orders")
  return { success: true }
}

function strOrNull(formData: FormData, key: string): string | null {
  const v = formData.get(key)
  if (v == null || String(v).trim() === "") return null
  return String(v).trim()
}
