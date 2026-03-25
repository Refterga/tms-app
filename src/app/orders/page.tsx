import { Suspense } from "react"
import OrdersClient from "./orders-client"

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[40vh] flex items-center justify-center text-muted-foreground text-sm font-medium">
          Загрузка…
        </div>
      }
    >
      <OrdersClient />
    </Suspense>
  )
}
