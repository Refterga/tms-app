/** Возвращает сообщение об ошибке или undefined, если значение допустимо */
export function errRequired(value: unknown, message = "Обязательное поле"): string | undefined {
  if (value == null) return message
  const s = String(value).trim()
  if (s === "") return message
  return undefined
}

export function errEmail(value: string, message = "Введите корректный email"): string | undefined {
  const s = value.trim()
  if (!s) return "Укажите email"
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return message
  return undefined
}

export function errPositiveNumber(value: unknown, message = "Укажите число больше 0"): string | undefined {
  const n = Number(value)
  if (Number.isNaN(n) || n <= 0) return message
  return undefined
}

export function errInn(value: string): string | undefined {
  const d = value.replace(/\D/g, "")
  if (d.length !== 10 && d.length !== 12) return "ИНН должен содержать 10 или 12 цифр"
  return undefined
}
