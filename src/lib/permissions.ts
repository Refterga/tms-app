/** Роли из Prisma User.role */
export type AppRole = "ADMIN" | "OPERATOR" | "LOGISTICIAN" | "ACCOUNTANT"

export function canReadAll(role: string) {
  return ["ADMIN", "OPERATOR", "LOGISTICIAN", "ACCOUNTANT"].includes(role)
}

export function canMutateOrders(role: string) {
  return ["ADMIN", "OPERATOR", "LOGISTICIAN"].includes(role)
}

export function canDeleteOrder(role: string) {
  return role === "ADMIN"
}

export function canManageClients(role: string) {
  return ["ADMIN", "OPERATOR"].includes(role)
}

export function canDeleteClient(role: string) {
  return ["ADMIN", "OPERATOR"].includes(role)
}

export function canManageFleet(role: string) {
  return ["ADMIN", "LOGISTICIAN"].includes(role)
}

export function canManageSettings(role: string) {
  return role === "ADMIN"
}

export function roleLabelRu(role: string): string {
  switch (role) {
    case "ADMIN":
      return "Администратор"
    case "OPERATOR":
      return "Оператор"
    case "LOGISTICIAN":
      return "Логист"
    case "ACCOUNTANT":
      return "Бухгалтер"
    default:
      return role
  }
}
