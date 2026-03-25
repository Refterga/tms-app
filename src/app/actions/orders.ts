"use server"

import prisma from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { requireAuth } from "@/lib/auth"
import { canDeleteOrder, canMutateOrders, canReadAll } from "@/lib/permissions"

export async function getOrders() {
  const a = await requireAuth()
  if (!a.ok || !canReadAll(a.role)) return []

  try {
    return await prisma.order.findMany({
      include: {
        client: true,
        driver: true,
        truck: true,
      },
      orderBy: { createdAt: "desc" },
    })
  } catch (error) {
    console.error("Error fetching orders:", error)
    return []
  }
}

export async function getOrdersByClient(clientId: string) {
  const a = await requireAuth()
  if (!a.ok || !canReadAll(a.role)) return []

  try {
    return await prisma.order.findMany({
      where: { clientId },
      include: {
        client: true,
        driver: true,
        truck: true,
      },
      orderBy: { createdAt: "desc" },
    })
  } catch (error) {
    console.error("Error fetching client orders:", error)
    return []
  }
}

export async function createOrder(formData: FormData) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canMutateOrders(a.role)) return { error: "Недостаточно прав" }

  const clientId = formData.get("clientId") as string
  const origin = formData.get("origin") as string
  const destination = formData.get("destination") as string
  const cargoDescription = formData.get("cargo") as string
  const price = Number(formData.get("price"))
  const date = formData.get("date") as string

  if (!clientId || !origin || !destination || !price) {
    return { error: "Заполните все обязательные поля" }
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.orderSequence.upsert({
        where: { id: 1 },
        create: { id: 1, nextNumber: 0 },
        update: {},
      })
      const seq = await tx.orderSequence.update({
        where: { id: 1 },
        data: { nextNumber: { increment: 1 } },
      })
      const orderNumber = `ORD-${String(seq.nextNumber).padStart(4, "0")}`

      await tx.order.create({
        data: {
          orderNumber,
          clientId,
          origin,
          destination,
          cargoDescription: cargoDescription || "Не указан",
          weight: 0,
          price,
          status: "PENDING",
          departureDate: date ? new Date(date) : null,
        },
      })
    })

    revalidatePath("/orders")
    return { success: true }
  } catch (error) {
    console.error("Error creating order:", error)
    return { error: "Не удалось создать заявку" }
  }
}

export async function updateOrder(id: string, formData: FormData) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canMutateOrders(a.role)) return { error: "Недостаточно прав" }

  const clientId = formData.get("clientId") as string
  const origin = formData.get("origin") as string
  const destination = formData.get("destination") as string
  const cargoDescription = formData.get("cargo") as string
  const price = Number(formData.get("price"))
  const date = formData.get("date") as string
  const status = formData.get("status") as string
  const truckId = formData.get("truckId") as string
  const driverId = formData.get("driverId") as string

  if (!clientId || !origin || !destination || !price) {
    return { error: "Заполните все обязательные поля" }
  }

  try {
    await prisma.order.update({
      where: { id },
      data: {
        clientId,
        origin,
        destination,
        cargoDescription: cargoDescription || "Не указан",
        price,
        status: status || "PENDING",
        departureDate: date ? new Date(date) : null,
        truckId: truckId && truckId !== "none" ? truckId : null,
        driverId: driverId && driverId !== "none" ? driverId : null,
      },
    })

    revalidatePath("/orders")
    return { success: true }
  } catch (error) {
    console.error("Error updating order:", error)
    return { error: "Не удалось обновить заявку" }
  }
}

export async function deleteOrder(id: string) {
  const a = await requireAuth()
  if (!a.ok) return { error: "Требуется авторизация" }
  if (!canDeleteOrder(a.role)) return { error: "Недостаточно прав" }

  try {
    await prisma.order.delete({ where: { id } })
    revalidatePath("/orders")
    return { success: true }
  } catch (error) {
    console.error("Error deleting order:", error)
    return { error: "Не удалось удалить заявку" }
  }
}
