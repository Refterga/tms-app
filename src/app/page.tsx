"use client"

import { MainLayout } from "@/components/layout/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Truck, FileText, Users, DollarSign, ArrowRight, ArrowUpRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { useEffect, useState } from "react"
import { getOrders } from "./actions/orders"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export default function Home() {
  const [latestOrders, setLatestOrders] = useState<any[]>([])
  const [mounted, setMounted] = useState(false)
  
  // Моковые данные для графика выручки
  const revenueData = [
    { name: 'Пн', value: 120000 },
    { name: 'Вт', value: 95000 },
    { name: 'Ср', value: 145000 },
    { name: 'Чт', value: 180000 },
    { name: 'Пт', value: 210000 },
    { name: 'Сб', value: 85000 },
    { name: 'Вс', value: 45000 },
  ];

  useEffect(() => {
    async function loadLatestOrders() {
      try {
        const data = await getOrders()
        setLatestOrders(data.slice(0, 4))
      } catch (e) {
        console.error(e)
      }
    }
    loadLatestOrders()
    setMounted(true)
  }, [])

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "PENDING": return "secondary"
      case "IN_PROGRESS": return "default"
      case "COMPLETED": return "outline"
      case "CANCELLED": return "destructive"
      default: return "default"
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "PENDING": return "Поиск машины"
      case "IN_PROGRESS": return "В пути"
      case "COMPLETED": return "Завершен"
      case "CANCELLED": return "Отменен"
      default: return status
    }
  }

  return (
    <MainLayout>
      <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">Добро пожаловать в TMS</h2>
        <p className="text-slate-500">Сводка по логистике и финансам за сегодня</p>
      </div>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Активные рейсы</CardTitle>
            <div className="p-2 bg-blue-50 rounded-full">
              <FileText className="h-5 w-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">12</div>
            <p className="text-xs text-emerald-600 flex items-center mt-1 font-medium">
              <ArrowUpRight className="h-3 w-3 mr-1" />
              +2 за последние 24 часа
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Машины в пути</CardTitle>
            <div className="p-2 bg-amber-50 rounded-full">
              <Truck className="h-5 w-5 text-amber-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">8</div>
            <p className="text-xs text-slate-500 mt-1">
              4 ожидают погрузки
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Свободные водители</CardTitle>
            <div className="p-2 bg-green-50 rounded-full">
              <Users className="h-5 w-5 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">5</div>
            <p className="text-xs text-slate-500 mt-1">
              Всего в штате: 24
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-none shadow-md bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Выручка (за месяц)</CardTitle>
            <div className="p-2 bg-purple-50 rounded-full">
              <DollarSign className="h-5 w-5 text-purple-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-900">1,245,000 ₽</div>
            <p className="text-xs text-emerald-600 flex items-center mt-1 font-medium">
              <ArrowUpRight className="h-3 w-3 mr-1" />
              +15% к прошлому месяцу
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 border-none shadow-md bg-white">
          <CardHeader>
            <CardTitle className="text-lg text-slate-800">Выручка за неделю</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px] w-full mt-4">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dx={-10} tickFormatter={(value) => `${value / 1000}k`} />
                    <Tooltip 
                      cursor={{ fill: '#f1f5f9' }}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      formatter={(value: any) => [`${Number(value).toLocaleString('ru-RU')} ₽`, 'Выручка']}
                    />
                    <Bar dataKey="value" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              ) : null}
            </div>
          </CardContent>
        </Card>
        
        <Card className="col-span-3 border-none shadow-md bg-white">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg text-slate-800">Последние заявки</CardTitle>
            <Link href="/orders">
              <Button variant="ghost" size="sm" className="text-blue-600">Все <ArrowRight className="ml-1 h-4 w-4" /></Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-5">
              {latestOrders.length > 0 ? latestOrders.map((order, i) => (
                <div key={i} className="flex items-center justify-between pb-3 border-b last:border-0 last:pb-0">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">{order.orderNumber}</p>
                    <p className="text-xs text-slate-500 flex items-center">
                      {order.origin} → {order.destination}
                    </p>
                  </div>
                  <Badge variant={getStatusBadgeVariant(order.status) as any}>{getStatusLabel(order.status)}</Badge>
                </div>
              )) : (
                <div className="text-sm text-slate-500 text-center py-4">Нет заявок</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-none shadow-md bg-white">
          <CardHeader>
            <CardTitle className="text-lg text-slate-800">Быстрые действия</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <Link href="/orders?new=true" className="p-6 border rounded-xl hover:border-green-500 hover:shadow-sm transition-all cursor-pointer bg-slate-50 flex flex-col items-center justify-center text-center gap-3">
                <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                  <FileText className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h3 className="font-medium text-slate-900">Добавить груз</h3>
                  <p className="text-sm text-slate-500">Создать новую заявку</p>
                </div>
              </Link>
              
              <Link href="/trucks" className="p-6 border rounded-xl hover:border-blue-500 hover:shadow-sm transition-all cursor-pointer bg-slate-50 flex flex-col items-center justify-center text-center gap-3">
                <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                  <Truck className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-medium text-slate-900">Автопарк</h3>
                  <p className="text-sm text-slate-500">Управление машинами</p>
                </div>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
      </div>
    </MainLayout>
  )
}
