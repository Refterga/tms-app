"use server"

import prisma from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { requireAuth } from "@/lib/auth"
import { canManageFleet, canReadAll } from "@/lib/permissions"

export async function getDrivers() {
  const a = await requireAuth()
  if (!a.ok || !canReadAll(a.role)) return []

  try {
    return await prisma.driver.findMany({
      include: { truck: true },
      orderBy: { createdAt: "desc" },
    })
  } catch (error) {
    console.error("Error fetching drivers:", error)
    return []
  }
}

export async function createDriver(formData: FormData) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canManageFleet(a.role)) return { error: "Недостаточно прав" }

  const name = formData.get("name") as string
  const phone = formData.get("phone") as string
  const licenseNumber = formData.get("license") as string
  const truckId = formData.get("truckId") as string

  if (!name || !phone || !licenseNumber) {
    return { error: "Все поля обязательны для заполнения" }
  }

  try {
    const driver = await prisma.driver.create({
      data: {
        name,
        phone,
        licenseNumber,
        status: "AVAILABLE",
        truckId: truckId && truckId !== "none" ? truckId : null,
      },
    })
    revalidatePath("/drivers")
    return { success: true, data: driver }
  } catch (error) {
    console.error("Error creating driver:", error)
    return { error: "Не удалось создать водителя. Возможно, такой номер ВУ уже существует." }
  }
}

export async function updateDriver(id: string, formData: FormData) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canManageFleet(a.role)) return { error: "Недостаточно прав" }

  const name = formData.get("name") as string
  const phone = formData.get("phone") as string
  const licenseNumber = formData.get("license") as string
  const truckId = formData.get("truckId") as string
  const status = formData.get("status") as string

  if (!name || !phone || !licenseNumber) {
    return { error: "Все поля обязательны для заполнения" }
  }

  try {
    await prisma.driver.update({
      where: { id },
      data: {
        name,
        phone,
        licenseNumber,
        status: status || "AVAILABLE",
        truckId: truckId && truckId !== "none" ? truckId : null,
      },
    })
    revalidatePath("/drivers")
    return { success: true }
  } catch (error) {
    console.error("Error updating driver:", error)
    return { error: "Не удалось обновить водителя" }
  }
}

export async function deleteDriver(id: string) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canManageFleet(a.role)) return { error: "Недостаточно прав" }

  try {
    await prisma.driver.delete({ where: { id } })
    revalidatePath("/drivers")
    return { success: true }
  } catch (error) {
    console.error("Error deleting driver:", error)
    return { error: "Не удалось удалить водителя" }
  }
}
