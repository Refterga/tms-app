"use client"

import { useState, useEffect, useMemo } from "react"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuGroup } from "@/components/ui/dropdown-menu"
import { FileText, Plus, MoreHorizontal, MapPin, Calendar, ArrowRight, Eye, Edit, Trash2, Printer, Search } from "lucide-react"
import { getOrders, createOrder, deleteOrder, updateOrder } from "@/app/actions/orders"
import { getCompanySettings } from "@/app/actions/settings"
import { getClients } from "@/app/actions/clients"
import { getTrucks } from "@/app/actions/trucks"
import { getDrivers } from "@/app/actions/drivers"
import { useSearchParams, useRouter } from "next/navigation"
import { useRef } from "react"
import { useReactToPrint } from "react-to-print"
import { useSession } from "next-auth/react"
import { formatCurrency, formatDate } from "@/lib/formatters"
import { StatusBadge } from "@/components/ui/status-badge"
import { FieldError } from "@/components/ui/field-error"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { errRequired, errPositiveNumber } from "@/lib/validation"
import { cn } from "@/lib/utils"

type Order = {
  id: string;
  orderNumber: string;
  clientId: string;
  client: { id: string; name: string };
  origin: string;
  destination: string;
  departureDate: Date | null;
  cargoDescription: string;
  price: number;
  status: string;
  truckId?: string | null;
  driverId?: string | null;
  truck?: { id: string; licensePlate: string } | null;
  driver?: { id: string; name: string } | null;
}

type CompanyRow = {
  companyName: string
  legalAddress: string | null
  inn: string | null
  kpp: string | null
  phone: string | null
  companyEmail: string | null
  directorName: string | null
  directorTitle: string | null
}

export default function OrdersPage() {
  const { data: session } = useSession()
  const userRole = (session?.user as { role?: string })?.role || "OPERATOR"
  const canMutate = userRole !== "ACCOUNTANT"
  const router = useRouter()
  const searchParams = useSearchParams()
  const [orders, setOrders] = useState<Order[]>([])
  const [clients, setClients] = useState<{id: string, name: string}[]>([])
  const [trucks, setTrucks] = useState<{id: string, licensePlate: string, brand: string}[]>([])
  const [drivers, setDrivers] = useState<{id: string, name: string}[]>([])
  const [isOpen, setIsOpen] = useState(false)
  
  const [editOrder, setEditOrder] = useState<Order | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isAssignOpen, setIsAssignOpen] = useState(false)
  const [isViewOpen, setIsViewOpen] = useState(false)

  const [selectedClient, setSelectedClient] = useState("")
  const [selectedTruck, setSelectedTruck] = useState("none")
  const [selectedDriver, setSelectedDriver] = useState("none")
  const [editStatus, setEditStatus] = useState("PENDING")

  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string | null>(null)

  const [isLoading, setIsLoading] = useState(true)
  const [company, setCompany] = useState<CompanyRow | null>(null)

  const [newFormErrors, setNewFormErrors] = useState<Record<string, string>>({})
  const [editFormErrors, setEditFormErrors] = useState<Record<string, string>>({})
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const printRef = useRef<HTMLDivElement>(null)
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Накладная_${editOrder?.orderNumber || ''}`,
  })

  useEffect(() => {
    loadData()
    if (searchParams.get('new') === 'true') {
      setIsOpen(true)
      router.replace('/orders')
    }
  }, [searchParams, router])

  useEffect(() => {
    if (!isOpen) setNewFormErrors({})
  }, [isOpen])

  useEffect(() => {
    if (!isEditOpen) setEditFormErrors({})
  }, [isEditOpen])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [ordersData, clientsData, trucksData, driversData, companyData] = await Promise.all([
        getOrders(),
        getClients(),
        getTrucks(),
        getDrivers(),
        getCompanySettings(),
      ])
      setOrders(ordersData as any)
      setClients(clientsData)
      setTrucks(trucksData as any)
      setDrivers(driversData as any)
      setCompany(companyData as CompanyRow | null)
    } catch (error) {
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch = 
        searchTerm === "" || 
        order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (order.client?.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.origin.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.destination.toLowerCase().includes(searchTerm.toLowerCase());
        
      const matchesStatus = statusFilter === null || order.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [orders, searchTerm, statusFilter]);

  const highlightText = (text: string, highlight: string) => {
    if (!highlight.trim()) return text;
    const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
    return (
      <>
        {parts.map((part, i) => 
          part.toLowerCase() === highlight.toLowerCase() ? 
            <span key={i} className="bg-yellow-200 text-yellow-950 dark:bg-amber-900/50 dark:text-amber-50">{part}</span> : part
        )}
      </>
    );
  };

  const validateNewOrder = (formData: FormData, clientId: string) => {
    const e: Record<string, string> = {}
    const ec = errRequired(clientId, "Выберите клиента")
    if (ec) e.clientId = ec
    const ep = errPositiveNumber(formData.get("price"), "Укажите стоимость больше 0")
    if (ep) e.price = ep
    const eo = errRequired(formData.get("origin"), "Укажите адрес погрузки")
    if (eo) e.origin = eo
    const ed = errRequired(formData.get("destination"), "Укажите адрес выгрузки")
    if (ed) e.destination = ed
    const eg = errRequired(formData.get("cargo"), "Укажите описание груза")
    if (eg) e.cargo = eg
    const et = errRequired(formData.get("date"), "Выберите дату погрузки")
    if (et) e.date = et
    return e
  }

  const validateEditOrder = (formData: FormData, clientId: string) => {
    const e: Record<string, string> = {}
    const ec = errRequired(clientId, "Выберите клиента")
    if (ec) e.clientId = ec
    const ep = errPositiveNumber(formData.get("price"), "Укажите стоимость больше 0")
    if (ep) e.price = ep
    const eo = errRequired(formData.get("origin"), "Укажите адрес погрузки")
    if (eo) e.origin = eo
    const ed = errRequired(formData.get("destination"), "Укажите адрес выгрузки")
    if (ed) e.destination = ed
    const eg = errRequired(formData.get("cargo"), "Укажите описание груза")
    if (eg) e.cargo = eg
    return e
  }

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    formData.set("clientId", selectedClient)
    const next = validateNewOrder(formData, selectedClient)
    setNewFormErrors(next)
    if (Object.keys(next).length > 0) return

    const result = await createOrder(formData)

    if (result && "error" in result && result.error) {
      alert(result.error)
      return
    }

    await loadData()
    setIsOpen(false)
    setNewFormErrors({})
  }

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editOrder) return

    const formData = new FormData(e.currentTarget)
    formData.set('clientId', selectedClient)
    formData.set('status', editStatus)
    formData.set('truckId', selectedTruck)
    formData.set('driverId', selectedDriver)

    if (!formData.get('origin')) formData.set('origin', editOrder.origin)
    if (!formData.get('destination')) formData.set('destination', editOrder.destination)
    if (!formData.get('cargo')) formData.set('cargo', editOrder.cargoDescription)
    if (!formData.get('price')) formData.set('price', editOrder.price.toString())
    if (!formData.get('date') && editOrder.departureDate) formData.set('date', new Date(editOrder.departureDate).toISOString().split('T')[0])

    const isAssignOnly = isAssignOpen && !isEditOpen
    if (!isAssignOnly) {
      const next = validateEditOrder(formData, selectedClient)
      setEditFormErrors(next)
      if (Object.keys(next).length > 0) return
    }

    const result = await updateOrder(editOrder.id, formData)

    if (result && "error" in result && result.error) {
      alert(result.error)
      return
    }

    await loadData()
    setIsEditOpen(false)
    setIsAssignOpen(false)
    setEditFormErrors({})
  }

  const openEditModal = (order: Order) => {
    setEditOrder(order)
    setSelectedClient(order.clientId || "")
    setEditStatus(order.status)
    setSelectedTruck(order.truckId || "none")
    setSelectedDriver(order.driverId || "none")
    setIsEditOpen(true)
  }

  const openAssignModal = (order: Order) => {
    setEditOrder(order)
    setSelectedClient(order.clientId || "")
    setEditStatus(order.status)
    setSelectedTruck(order.truckId || "none")
    setSelectedDriver(order.driverId || "none")
    setIsAssignOpen(true)
  }

  const openDeleteConfirm = (id: string) => {
    setDeleteTargetId(id)
    setConfirmDeleteOpen(true)
  }

  const executeDelete = async () => {
    if (!deleteTargetId) return
    setDeleteLoading(true)
    try {
      const result = await deleteOrder(deleteTargetId)
      if (result && "error" in result && result.error) {
        alert(result.error)
        return
      }
      await loadData()
      setConfirmDeleteOpen(false)
      setDeleteTargetId(null)
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <MainLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Заявки на рейс</h2>
          <p className="text-sm text-muted-foreground">Управление грузоперевозками и маршрутами</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            {canMutate && (
            <DialogTrigger>
              <div className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white cursor-pointer shadow-md shadow-emerald-500/20">
                <Plus className="mr-2 h-4 w-4" /> Создать заявку
              </div>
            </DialogTrigger>
            )}
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Новая заявка на рейс</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-6 pt-4" noValidate>
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-stretch gap-4">
                  <div className="space-y-1.5 flex-1">
                    <Label htmlFor="client">Клиент (Заказчик)</Label>
                    <Select value={selectedClient} onValueChange={(val: string | null) => {
                      setSelectedClient(val || "");
                    }}>
                      <SelectTrigger className="w-full" aria-invalid={!!newFormErrors.clientId} aria-describedby={newFormErrors.clientId ? "err-new-client" : undefined}>
                        <SelectValue placeholder="Выберите клиента">
                          {clients.find(c => c.id === selectedClient)?.name || "Выберите клиента"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map(client => (
                          <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError id="err-new-client" message={newFormErrors.clientId} />
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <Label htmlFor="price">Стоимость (₽)</Label>
                    <Input id="price" name="price" type="number" min={0} step={1} placeholder="45000" aria-invalid={!!newFormErrors.price} aria-describedby={newFormErrors.price ? "err-new-price" : undefined} />
                    <FieldError id="err-new-price" message={newFormErrors.price} />
                  </div>
                </div>

                <div className="p-4 bg-muted/50 rounded-lg border border-border space-y-4">
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
                    <div className="flex-1 space-y-1">
                      <Label htmlFor="origin" className="text-xs text-muted-foreground">Точка А (Погрузка)</Label>
                      <Input id="origin" name="origin" placeholder="Город, адрес" className="mt-0.5" aria-invalid={!!newFormErrors.origin} aria-describedby={newFormErrors.origin ? "err-new-origin" : undefined} />
                      <FieldError id="err-new-origin" message={newFormErrors.origin} />
                    </div>
                  </div>
                  <div className="pl-2 border-l-2 border-dashed border-border ml-2 h-4"></div>
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                    <div className="flex-1 space-y-1">
                      <Label htmlFor="destination" className="text-xs text-muted-foreground">Точка Б (Выгрузка)</Label>
                      <Input id="destination" name="destination" placeholder="Город, адрес" className="mt-0.5" aria-invalid={!!newFormErrors.destination} aria-describedby={newFormErrors.destination ? "err-new-dest" : undefined} />
                      <FieldError id="err-new-dest" message={newFormErrors.destination} />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cargo">Груз (Описание)</Label>
                    <Input id="cargo" name="cargo" placeholder="Стройматериалы, 20т" aria-invalid={!!newFormErrors.cargo} aria-describedby={newFormErrors.cargo ? "err-new-cargo" : undefined} />
                    <FieldError id="err-new-cargo" message={newFormErrors.cargo} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="date">Дата погрузки</Label>
                    <Input id="date" name="date" type="date" aria-invalid={!!newFormErrors.date} aria-describedby={newFormErrors.date ? "err-new-date" : undefined} />
                    <FieldError id="err-new-date" message={newFormErrors.date} />
                  </div>
                </div>
              </div>

              <DialogFooter className="pt-4 border-t">
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Отмена</Button>
                <Button type="submit" className="bg-green-600 hover:bg-green-700">Оформить заявку</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-xl border border-border bg-card text-card-foreground shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border bg-muted/40 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 w-full sm:w-auto">
            <Badge 
              variant={statusFilter === null ? "default" : "secondary"} 
              className="cursor-pointer whitespace-nowrap" 
              onClick={() => setStatusFilter(null)}
            >
              Все заявки
            </Badge>
            <Badge 
              className={cn(
                "cursor-pointer whitespace-nowrap border",
                statusFilter === "PENDING"
                  ? "border-amber-700 bg-amber-600 text-white hover:bg-amber-700 dark:border-amber-600 dark:bg-amber-700 dark:text-amber-50"
                  : "border-amber-300/90 bg-amber-100 text-amber-950 hover:bg-amber-200/90 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-50",
              )}
              onClick={() => setStatusFilter(statusFilter === 'PENDING' ? null : 'PENDING')}
            >
              Ожидают машины ({orders.filter(o => o.status === 'PENDING').length})
            </Badge>
            <Badge 
              className={cn(
                "cursor-pointer whitespace-nowrap border",
                statusFilter === "IN_PROGRESS"
                  ? "border-blue-700 bg-blue-600 text-white hover:bg-blue-700 dark:border-blue-600 dark:bg-blue-700 dark:text-blue-50"
                  : "border-blue-300/90 bg-blue-100 text-blue-950 hover:bg-blue-200/90 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-50",
              )}
              onClick={() => setStatusFilter(statusFilter === 'IN_PROGRESS' ? null : 'IN_PROGRESS')}
            >
              В пути ({orders.filter(o => o.status === 'IN_PROGRESS').length})
            </Badge>
            <Badge 
              className={cn(
                "cursor-pointer whitespace-nowrap border",
                statusFilter === "COMPLETED"
                  ? "border-emerald-700 bg-emerald-600 text-white hover:bg-emerald-700 dark:border-emerald-600 dark:bg-emerald-700 dark:text-emerald-50"
                  : "border-emerald-300/90 bg-emerald-100 text-emerald-950 hover:bg-emerald-200/90 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-50",
              )}
              onClick={() => setStatusFilter(statusFilter === 'COMPLETED' ? null : 'COMPLETED')}
            >
              Доставлены ({orders.filter(o => o.status === 'COMPLETED').length})
            </Badge>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск заявок..."
              className="pl-8 bg-background"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead>Номер / Клиент</TableHead>
              <TableHead>Маршрут</TableHead>
              <TableHead>Дата / Финансы</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead>Назначение</TableHead>
              <TableHead className="text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredOrders.length > 0 ? filteredOrders.map((order) => (
              <TableRow key={order.id} className="group">
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-semibold text-foreground">{highlightText(order.orderNumber, searchTerm)}</span>
                    <span className="text-sm text-muted-foreground flex items-center mt-1">
                      <FileText className="h-3 w-3 mr-1" /> {highlightText(order.client?.name || "Неизвестный клиент", searchTerm)}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center text-sm font-medium text-muted-foreground">
                    {highlightText(order.origin, searchTerm)} <ArrowRight className="h-3 w-3 mx-2 text-muted-foreground" /> {highlightText(order.destination, searchTerm)}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="text-sm flex items-center text-muted-foreground">
                      <Calendar className="h-3 w-3 mr-1 text-muted-foreground" /> {formatDate(order.departureDate)}
                    </span>
                    <span className="text-sm font-semibold text-emerald-600 mt-1">
                      {formatCurrency(order.price)}
                    </span>
                  </div>
                </TableCell>
                <TableCell><StatusBadge status={order.status} /></TableCell>
                <TableCell>
                  {order.truck ? (
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded w-fit border border-border">{order.truck.licensePlate}</span>
                      <span className="text-xs text-muted-foreground">{order.driver?.name}</span>
                    </div>
                  ) : canMutate ? (
                    <Button variant="outline" size="sm" className="h-7 text-xs border-dashed border-amber-300 text-amber-700 hover:bg-amber-50" onClick={() => openAssignModal(order)}>
                      Назначить ТС
                    </Button>
                  ) : (
                    <span className="text-xs text-muted-foreground">Не назначено</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <div className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-muted/60 hover:text-foreground h-10 w-10 text-muted-foreground cursor-pointer">
                        <MoreHorizontal className="h-4 w-4" />
                      </div>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-[200px]">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel>Действия по заявке</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="cursor-pointer" onClick={() => { setEditOrder(order); setIsViewOpen(true); }}>
                          <Eye className="mr-2 h-4 w-4" /> Детали заявки
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer" onClick={() => { setEditOrder(order); setTimeout(handlePrint, 100); }}>
                          <Printer className="mr-2 h-4 w-4" /> Печать накладной
                        </DropdownMenuItem>
                        {canMutate && (
                        <DropdownMenuItem className="cursor-pointer" onClick={() => openEditModal(order)}>
                          <Edit className="mr-2 h-4 w-4" /> Редактировать
                        </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        {userRole === "ADMIN" && (
                          <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer" onClick={() => openDeleteConfirm(order.id)}>
                            <Trash2 className="mr-2 h-4 w-4" /> Отменить заявку
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  По вашему запросу ничего не найдено
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      
      {/* Assign Modal */}
      <Dialog open={isAssignOpen} onOpenChange={setIsAssignOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Назначить ТС на заявку</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="assign-truck">Транспортное средство</Label>
              <Select value={selectedTruck} onValueChange={(val) => setSelectedTruck(val || "none")}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите ТС">
                    {selectedTruck === "none" ? "Без машины" : trucks.find(t => t.id === selectedTruck) ? `${trucks.find(t => t.id === selectedTruck)?.licensePlate} (${trucks.find(t => t.id === selectedTruck)?.brand})` : "Выберите ТС"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Без машины</SelectItem>
                  {trucks.map(truck => (
                    <SelectItem key={truck.id} value={truck.id}>{truck.licensePlate} ({truck.brand})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="assign-driver">Водитель</Label>
              <Select value={selectedDriver} onValueChange={(val) => setSelectedDriver(val || "none")}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите водителя">
                    {selectedDriver === "none" ? "Без водителя" : drivers.find(d => d.id === selectedDriver) ? drivers.find(d => d.id === selectedDriver)?.name : "Выберите водителя"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Без водителя</SelectItem>
                  {drivers.map(driver => (
                    <SelectItem key={driver.id} value={driver.id}>{driver.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsAssignOpen(false)}>Отмена</Button>
              <Button type="submit" className="bg-amber-600 hover:bg-amber-700">Назначить</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Редактировать заявку</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-6 pt-4" noValidate>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="space-y-1.5 flex-1">
                  <Label htmlFor="edit-client">Клиент</Label>
                  <Select value={selectedClient} onValueChange={(val) => setSelectedClient(val || "")}>
                    <SelectTrigger className="w-full" aria-invalid={!!editFormErrors.clientId} aria-describedby={editFormErrors.clientId ? "err-edit-client" : undefined}>
                      <SelectValue placeholder="Выберите клиента">
                        {clients.find(c => c.id === selectedClient)?.name || "Выберите клиента"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map(client => (
                        <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError id="err-edit-client" message={editFormErrors.clientId} />
                </div>
                <div className="space-y-1.5 flex-1">
                  <Label htmlFor="edit-price">Стоимость (₽)</Label>
                  <Input id="edit-price" name="price" type="number" min={0} step={1} defaultValue={editOrder?.price} aria-invalid={!!editFormErrors.price} aria-describedby={editFormErrors.price ? "err-edit-price" : undefined} />
                  <FieldError id="err-edit-price" message={editFormErrors.price} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-origin">Откуда</Label>
                  <Input id="edit-origin" name="origin" defaultValue={editOrder?.origin} aria-invalid={!!editFormErrors.origin} aria-describedby={editFormErrors.origin ? "err-edit-origin" : undefined} />
                  <FieldError id="err-edit-origin" message={editFormErrors.origin} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-destination">Куда</Label>
                  <Input id="edit-destination" name="destination" defaultValue={editOrder?.destination} aria-invalid={!!editFormErrors.destination} aria-describedby={editFormErrors.destination ? "err-edit-dest" : undefined} />
                  <FieldError id="err-edit-dest" message={editFormErrors.destination} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-cargo">Груз</Label>
                  <Input id="edit-cargo" name="cargo" defaultValue={editOrder?.cargoDescription} aria-invalid={!!editFormErrors.cargo} aria-describedby={editFormErrors.cargo ? "err-edit-cargo" : undefined} />
                  <FieldError id="err-edit-cargo" message={editFormErrors.cargo} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-date">Дата</Label>
                  <Input id="edit-date" name="date" type="date" defaultValue={editOrder?.departureDate ? new Date(editOrder.departureDate).toISOString().split('T')[0] : ''} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-status">Статус</Label>
                <Select value={editStatus} onValueChange={(val) => setEditStatus(val || "PENDING")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите статус">
                      {editStatus === "PENDING" ? "Ожидает машины" : editStatus === "IN_PROGRESS" ? "В пути" : editStatus === "COMPLETED" ? "Завершен" : "Отменен"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PENDING">Ожидает машины</SelectItem>
                    <SelectItem value="IN_PROGRESS">В пути</SelectItem>
                    <SelectItem value="COMPLETED">Завершен</SelectItem>
                    <SelectItem value="CANCELLED">Отменен</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Отмена</Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Сохранить</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Modal */}
      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Детали заявки {editOrder?.orderNumber}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-muted-foreground block">Клиент:</span> {editOrder?.client?.name}</div>
              <div><span className="text-muted-foreground block">Стоимость:</span> {editOrder?.price} ₽</div>
              <div><span className="text-muted-foreground block">Маршрут:</span> {editOrder?.origin} ➔ {editOrder?.destination}</div>
              <div><span className="text-muted-foreground block">Груз:</span> {editOrder?.cargoDescription}</div>
              <div><span className="text-muted-foreground block">ТС:</span> {editOrder?.truck?.licensePlate || "Не назначено"}</div>
              <div><span className="text-muted-foreground block">Водитель:</span> {editOrder?.driver?.name || "Не назначен"}</div>
              <div><span className="text-muted-foreground block">Статус:</span> {editOrder?.status}</div>
            </div>
            <DialogFooter className="pt-4">
              <Button onClick={() => setIsViewOpen(false)}>Закрыть</Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Скрытый компонент для печати */}
      <div className="hidden">
        <div ref={printRef} className="p-10 font-sans text-black">
          <div className="text-center mb-8 border-b-2 border-black pb-4">
            <h1 className="text-2xl font-bold uppercase tracking-wider">Транспортная накладная</h1>
            <p className="text-lg mt-2">К заявке № {editOrder?.orderNumber}</p>
          </div>
          
          <div className="space-y-6 text-sm">
            <div className="grid grid-cols-2 gap-8">
              <div className="border p-4 rounded-md">
                <h3 className="font-bold text-gray-500 mb-2 uppercase text-xs">Заказчик (Грузоотправитель)</h3>
                <p className="font-semibold text-lg">{editOrder?.client?.name}</p>
              </div>
              <div className="border p-4 rounded-md">
                <h3 className="font-bold text-gray-500 mb-2 uppercase text-xs">Перевозчик</h3>
                <p className="font-semibold text-lg">{company?.companyName ?? "ООО «TMS Логистика»"}</p>
                {(company?.inn || company?.kpp) && (
                  <p className="text-sm text-gray-600 mt-1">
                    ИНН {company?.inn ?? "—"}
                    {company?.kpp ? ` / КПП ${company.kpp}` : ""}
                  </p>
                )}
                {company?.legalAddress && <p className="text-xs text-gray-500 mt-2 leading-relaxed">{company.legalAddress}</p>}
              </div>
            </div>

            <div className="border p-4 rounded-md space-y-3">
              <h3 className="font-bold text-gray-500 mb-2 uppercase text-xs">Сведения о грузе и маршруте</h3>
              <div className="grid grid-cols-4 gap-4">
                <div className="col-span-1 text-gray-500">Наименование груза:</div>
                <div className="col-span-3 font-medium">{editOrder?.cargoDescription}</div>
                
                <div className="col-span-1 text-gray-500">Пункт погрузки:</div>
                <div className="col-span-3 font-medium">{editOrder?.origin}</div>
                
                <div className="col-span-1 text-gray-500">Пункт выгрузки:</div>
                <div className="col-span-3 font-medium">{editOrder?.destination}</div>
                
                <div className="col-span-1 text-gray-500">Дата отправления:</div>
                <div className="col-span-3 font-medium">{editOrder?.departureDate ? new Date(editOrder.departureDate).toLocaleDateString('ru-RU') : "Не указана"}</div>
              </div>
            </div>

            <div className="border p-4 rounded-md space-y-3">
              <h3 className="font-bold text-gray-500 mb-2 uppercase text-xs">Транспортное средство и водитель</h3>
              <div className="grid grid-cols-4 gap-4">
                <div className="col-span-1 text-gray-500">Марка, Гос. номер:</div>
                <div className="col-span-3 font-medium">{editOrder?.truck ? `${editOrder.truck.licensePlate}` : "Не назначено"}</div>
                
                <div className="col-span-1 text-gray-500">Водитель:</div>
                <div className="col-span-3 font-medium">{editOrder?.driver?.name || "Не назначен"}</div>
              </div>
            </div>

            <div className="border p-4 rounded-md flex justify-between items-center bg-gray-50">
              <div className="font-bold text-lg">Стоимость перевозки:</div>
              <div className="font-bold text-2xl">{editOrder?.price.toLocaleString('ru-RU')} руб.</div>
            </div>

            <div className="grid grid-cols-2 gap-16 pt-12 text-xs text-gray-600">
              <div>
                {(company?.directorTitle || company?.directorName) && (
                  <p className="mb-8">
                    {company?.directorTitle ?? "Руководитель"}: {company?.directorName ?? "_______________"}
                  </p>
                )}
                <div className="border-b border-black mb-2 pb-1"></div>
                <div className="text-center text-gray-500">Подпись грузоотправителя / М.П.</div>
              </div>
              <div>
                <p className="mb-8 invisible">.</p>
                <div className="border-b border-black mb-2 pb-1"></div>
                <div className="text-center text-gray-500">Подпись водителя-экспедитора</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Удалить заявку?"
        description="Это действие нельзя отменить. Заявка будет удалена из системы."
        confirmLabel="Удалить"
        destructive
        loading={deleteLoading}
        onConfirm={executeDelete}
      />

      </div>
    </MainLayout>
  )
}
