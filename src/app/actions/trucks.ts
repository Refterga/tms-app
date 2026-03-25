"use server"

import prisma from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { requireAuth } from "@/lib/auth"
import { canManageFleet, canReadAll } from "@/lib/permissions"

export async function getTrucks() {
  const a = await requireAuth()
  if (!a.ok || !canReadAll(a.role)) return []

  try {
    return await prisma.truck.findMany({
      include: { driver: true },
      orderBy: { createdAt: "desc" },
    })
  } catch (error) {
    console.error("Error fetching trucks:", error)
    return []
  }
}

export async function createTruck(formData: FormData) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canManageFleet(a.role)) return { error: "Недостаточно прав" }

  const brand = formData.get("brand") as string
  const model = formData.get("model") as string
  const licensePlate = formData.get("licensePlate") as string
  const capacity = Number(formData.get("capacity"))
  const volume = Number(formData.get("volume"))

  if (!brand || !model || !licensePlate || !capacity || !volume) {
    return { error: "Все поля обязательны для заполнения" }
  }

  try {
    await prisma.truck.create({
      data: {
        brand,
        model,
        licensePlate,
        capacity,
        volume,
        status: "AVAILABLE",
      },
    })
    revalidatePath("/trucks")
    return { success: true }
  } catch (error) {
    console.error("Error creating truck:", error)
    return { error: "Не удалось добавить ТС. Возможно, такой гос. номер уже существует." }
  }
}

export async function deleteTruck(id: string) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canManageFleet(a.role)) return { error: "Недостаточно прав" }

  try {
    await prisma.truck.delete({ where: { id } })
    revalidatePath("/trucks")
    return { success: true }
  } catch (error) {
    console.error("Error deleting truck:", error)
    return { error: "Не удалось удалить ТС" }
  }
}

export async function updateTruck(id: string, formData: FormData) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canManageFleet(a.role)) return { error: "Недостаточно прав" }

  const brand = formData.get("brand") as string
  const model = formData.get("model") as string
  const licensePlate = formData.get("licensePlate") as string
  const capacity = Number(formData.get("capacity"))
  const volume = Number(formData.get("volume"))
  const status = formData.get("status") as string

  if (!brand || !model || !licensePlate || !capacity || !volume) {
    return { error: "Все поля обязательны для заполнения" }
  }

  try {
    await prisma.truck.update({
      where: { id },
      data: {
        brand,
        model,
        licensePlate,
        capacity,
        volume,
        status: status || "AVAILABLE",
      },
    })
    revalidatePath("/trucks")
    return { success: true }
  } catch (error) {
    console.error("Error updating truck:", error)
    return { error: "Не удалось обновить ТС" }
  }
}
