"use server"

import prisma from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { requireAuth } from "@/lib/auth"
import { canDeleteClient, canManageClients, canReadAll } from "@/lib/permissions"

export async function getClients() {
  const a = await requireAuth()
  if (!a.ok || !canReadAll(a.role)) return []

  try {
    return await prisma.client.findMany({
      include: {
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
    })
  } catch (error) {
    console.error("Error fetching clients:", error)
    return []
  }
}

export async function createClient(formData: FormData) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canManageClients(a.role)) return { error: "Недостаточно прав" }

  const name = formData.get("name") as string
  const inn = formData.get("inn") as string
  const contactPerson = formData.get("contact") as string
  const phone = formData.get("phone") as string
  const email = formData.get("email") as string

  if (!name || !inn) {
    return { error: "Название и ИНН обязательны для заполнения" }
  }

  try {
    await prisma.client.create({
      data: { name, inn, contactPerson, phone, email },
    })
    revalidatePath("/clients")
    return { success: true }
  } catch (error) {
    console.error("Error creating client:", error)
    return { error: "Не удалось создать клиента. Возможно, такой ИНН уже существует." }
  }
}

export async function deleteClient(id: string) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canDeleteClient(a.role)) return { error: "Недостаточно прав" }

  try {
    await prisma.client.delete({ where: { id } })
    revalidatePath("/clients")
    return { success: true }
  } catch (error) {
    console.error("Error deleting client:", error)
    return { error: "Не удалось удалить клиента" }
  }
}

export async function updateClient(id: string, formData: FormData) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canManageClients(a.role)) return { error: "Недостаточно прав" }

  const name = formData.get("name") as string
  const inn = formData.get("inn") as string
  const contactPerson = formData.get("contact") as string
  const phone = formData.get("phone") as string
  const email = formData.get("email") as string

  if (!name || !inn) {
    return { error: "Название и ИНН обязательны для заполнения" }
  }

  try {
    await prisma.client.update({
      where: { id },
      data: { name, inn, contactPerson, phone, email },
    })
    revalidatePath("/clients")
    return { success: true }
  } catch (error) {
    console.error("Error updating client:", error)
    return { error: "Не удалось обновить клиента" }
  }
}
