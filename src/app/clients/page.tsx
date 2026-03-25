"use client"

import { useState, useEffect, useMemo } from "react"
import { MainLayout } from "@/components/layout/main-layout"
import { IMaskInput } from "react-imask"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuGroup } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Briefcase, Plus, MoreHorizontal, Phone, Mail, FileText, Edit, Trash2, Eye, Search, TrendingUp, Activity } from "lucide-react"
import { getClients, createClient, deleteClient, updateClient } from "@/app/actions/clients"
import { getOrdersByClient } from "@/app/actions/orders"
import { formatCurrency, formatDate } from "@/lib/formatters"
import { StatusBadge } from "@/components/ui/status-badge"
import { FieldError } from "@/components/ui/field-error"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { errInn, errEmail } from "@/lib/validation"

type Client = {
  id: string;
  name: string;
  inn: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  _count: { orders: number };
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isViewOpen, setIsViewOpen] = useState(false)
  const [editClient, setEditClient] = useState<Client | null>(null)
  const [isHistoryLoading, setIsHistoryLoading] = useState(false)
  const [profileData, setProfileData] = useState<any>(null)
  
  const [phone, setPhone] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [newFormErrors, setNewFormErrors] = useState<Record<string, string>>({})
  const [editFormErrors, setEditFormErrors] = useState<Record<string, string>>({})
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  useEffect(() => {
    loadClients()
  }, [])

  useEffect(() => {
    if (!isOpen) setNewFormErrors({})
  }, [isOpen])

  useEffect(() => {
    if (!isEditOpen) setEditFormErrors({})
  }, [isEditOpen])

  function validateClientForm(formData: FormData, phoneVal: string) {
    const e: Record<string, string> = {}
    const name = String(formData.get("name") ?? "").trim()
    if (!name) e.name = "Укажите название"
    const innRaw = String(formData.get("inn") ?? "")
    const innErr = errInn(innRaw)
    if (innErr) e.inn = innErr
    const contact = String(formData.get("contact") ?? "").trim()
    if (!contact) e.contact = "Укажите контактное лицо"
    const digits = phoneVal.replace(/\D/g, "")
    if (digits.length < 11) e.phone = "Введите полный номер телефона"
    const email = String(formData.get("email") ?? "").trim()
    if (email) {
      const em = errEmail(email)
      if (em) e.email = em
    } else {
      e.email = "Укажите email"
    }
    return e
  }

  const filteredClients = useMemo(() => {
    return clients.filter((client) => {
      const search = searchTerm.toLowerCase();
      return (
        searchTerm === "" || 
        client.name.toLowerCase().includes(search) ||
        client.inn.toLowerCase().includes(search) ||
        (client.contactPerson && client.contactPerson.toLowerCase().includes(search)) ||
        (client.phone && client.phone.toLowerCase().includes(search)) ||
        (client.email && client.email.toLowerCase().includes(search))
      );
    });
  }, [clients, searchTerm]);

  const highlightText = (text: string | null | undefined, highlight: string) => {
    if (!text) return "";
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

  const loadClients = async () => {
    setIsLoading(true)
    try {
      const data = await getClients()
      setClients(data as any)
    } catch (error) {
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    formData.set("phone", phone)
    const next = validateClientForm(formData, phone)
    setNewFormErrors(next)
    if (Object.keys(next).length > 0) return

    const result = await createClient(formData)

    if (result.error) {
      alert(result.error)
      return
    }

    await loadClients()
    setIsOpen(false)
    setPhone("")
    setNewFormErrors({})
  }

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editClient) return

    const formData = new FormData(e.currentTarget)
    formData.set("phone", phone)
    const next = validateClientForm(formData, phone)
    setEditFormErrors(next)
    if (Object.keys(next).length > 0) return

    const result = await updateClient(editClient.id, formData)

    if (result.error) {
      alert(result.error)
      return
    }

    await loadClients()
    setIsEditOpen(false)
    setEditFormErrors({})
  }

  const openEditModal = (client: Client) => {
    setEditClient(client)
    setPhone(client.phone || "")
    setIsEditOpen(true)
  }

  const openViewModal = async (client: Client) => {
    setEditClient(client)
    setIsViewOpen(true)
    setIsHistoryLoading(true)
    try {
      const orders = await getOrdersByClient(client.id)
      const totalRevenue = orders.reduce((sum: number, order: any) => sum + order.price, 0)
      const statusCounts = orders.reduce((acc: any, order: any) => {
        acc[order.status] = (acc[order.status] || 0) + 1
        return acc
      }, {})
      
      setProfileData({
        orders,
        totalRevenue,
        statusCounts,
        recentOrders: orders.slice(0, 5)
      })
    } catch (e) {
      console.error(e)
    } finally {
      setIsHistoryLoading(false)
    }
  }

  const openDeleteConfirm = (id: string) => {
    setDeleteTargetId(id)
    setConfirmDeleteOpen(true)
  }

  const executeDelete = async () => {
    if (!deleteTargetId) return
    setDeleteLoading(true)
    try {
      const result = await deleteClient(deleteTargetId)
      if (result && "error" in result && result.error) {
        alert(result.error)
        return
      }
      await loadClients()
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
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Клиенты</h2>
            <p className="text-sm text-muted-foreground">База контрагентов и заказчиков</p>
          </div>
          
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger>
              <div className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-green-600 hover:bg-green-700 text-white cursor-pointer">
                <Plus className="mr-2 h-4 w-4" /> Добавить клиента
              </div>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Новый контрагент</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSave} className="space-y-4 pt-4" noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="name">Название компании / ИП</Label>
                  <Input id="name" name="name" placeholder="ООО 'Ромашка'" aria-invalid={!!newFormErrors.name} aria-describedby={newFormErrors.name ? "cli-new-name" : undefined} />
                  <FieldError id="cli-new-name" message={newFormErrors.name} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="inn">ИНН</Label>
                    <Input id="inn" name="inn" placeholder="7712345678" maxLength={12} aria-invalid={!!newFormErrors.inn} aria-describedby={newFormErrors.inn ? "cli-new-inn" : undefined} />
                    <FieldError id="cli-new-inn" message={newFormErrors.inn} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="contact">Контактное лицо</Label>
                    <Input id="contact" name="contact" placeholder="Иванов И.И." aria-invalid={!!newFormErrors.contact} aria-describedby={newFormErrors.contact ? "cli-new-contact" : undefined} />
                    <FieldError id="cli-new-contact" message={newFormErrors.contact} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Телефон</Label>
                    <IMaskInput
                      id="phone"
                      name="phone"
                      mask="+7 (000) 000-00-00"
                      value={phone}
                      unmask={false}
                      onAccept={(value) => setPhone(value)}
                      className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${newFormErrors.phone ? "border-destructive aria-invalid" : "border-input"}`}
                      placeholder="+7 (___) ___-__-__"
                      aria-invalid={!!newFormErrors.phone}
                      aria-describedby={newFormErrors.phone ? "cli-new-phone" : undefined}
                    />
                    <FieldError id="cli-new-phone" message={newFormErrors.phone} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="info@company.ru"
                      aria-invalid={!!newFormErrors.email}
                      aria-describedby={newFormErrors.email ? "cli-new-email" : undefined}
                    />
                    <FieldError id="cli-new-email" message={newFormErrors.email} />
                  </div>
                </div>

                <DialogFooter className="pt-4 border-t mt-6">
                  <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Отмена</Button>
                  <Button type="submit" className="bg-green-600 hover:bg-green-700">Сохранить</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-muted/40 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
            <div className="text-sm text-muted-foreground font-medium">
              Всего клиентов: {clients.length}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Поиск по названию, ИНН, телефону..."
                className="pl-8 bg-background"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <Table>
            <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead>Компания</TableHead>
              <TableHead>ИНН</TableHead>
              <TableHead>Контакты</TableHead>
              <TableHead className="text-center">Кол-во заявок</TableHead>
              <TableHead className="text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredClients.length > 0 ? filteredClients.map((client) => (
              <TableRow key={client.id} className="group">
                <TableCell>
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-lg bg-indigo-50 flex items-center justify-center mr-3 border border-indigo-100">
                      <Briefcase className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-semibold text-foreground">{highlightText(client.name, searchTerm)}</span>
                      <span className="text-xs text-muted-foreground mt-0.5">Контакт: {highlightText(client.contactPerson, searchTerm) || 'Нет данных'}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="font-mono text-sm text-muted-foreground bg-muted px-2 py-1 rounded border border-border">
                    {highlightText(client.inn, searchTerm)}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                    <div className="flex items-center">
                      <Phone className="h-3 w-3 mr-2 text-muted-foreground" />
                      {highlightText(client.phone, searchTerm) || "—"}
                    </div>
                    <div className="flex items-center">
                      <Mail className="h-3 w-3 mr-2 text-muted-foreground" />
                      {highlightText(client.email, searchTerm) || "—"}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <div className="inline-flex items-center justify-center bg-blue-100 text-blue-950 rounded-full px-3 py-1 text-sm font-medium border border-blue-200/60 dark:bg-blue-900/30 dark:text-blue-50 dark:border-blue-800">
                    <FileText className="h-3 w-3 mr-1.5" />
                    {client._count?.orders || 0}
                  </div>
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
                        <DropdownMenuLabel>Действия</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="cursor-pointer" onClick={() => openViewModal(client)}>
                          <Eye className="mr-2 h-4 w-4" /> Посмотреть профиль
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer" onClick={() => openEditModal(client)}>
                          <Edit className="mr-2 h-4 w-4" /> Редактировать
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer" onClick={() => openDeleteConfirm(client.id)}>
                          <Trash2 className="mr-2 h-4 w-4" /> Удалить клиента
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )) : (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  По вашему запросу ничего не найдено
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      
      {/* Edit Modal */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Редактировать клиента</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4 pt-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">Название компании / ФИО</Label>
              <Input id="edit-name" name="name" defaultValue={editClient?.name} aria-invalid={!!editFormErrors.name} aria-describedby={editFormErrors.name ? "cli-ed-name" : undefined} />
              <FieldError id="cli-ed-name" message={editFormErrors.name} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-inn">ИНН</Label>
              <Input id="edit-inn" name="inn" defaultValue={editClient?.inn} aria-invalid={!!editFormErrors.inn} aria-describedby={editFormErrors.inn ? "cli-ed-inn" : undefined} />
              <FieldError id="cli-ed-inn" message={editFormErrors.inn} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-contact">Контактное лицо</Label>
              <Input id="edit-contact" name="contact" defaultValue={editClient?.contactPerson || ""} aria-invalid={!!editFormErrors.contact} aria-describedby={editFormErrors.contact ? "cli-ed-contact" : undefined} />
              <FieldError id="cli-ed-contact" message={editFormErrors.contact} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-phone">Телефон</Label>
              <IMaskInput
                id="edit-phone"
                name="phone"
                mask="+7 (000) 000-00-00"
                value={phone}
                unmask={false}
                onAccept={(value) => setPhone(value)}
                className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${editFormErrors.phone ? "border-destructive" : "border-input"}`}
                aria-invalid={!!editFormErrors.phone}
                aria-describedby={editFormErrors.phone ? "cli-ed-phone" : undefined}
              />
              <FieldError id="cli-ed-phone" message={editFormErrors.phone} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-email">Email</Label>
              <Input
                id="edit-email"
                name="email"
                type="email"
                defaultValue={editClient?.email || ""}
                aria-invalid={!!editFormErrors.email}
                aria-describedby={editFormErrors.email ? "cli-ed-email" : undefined}
              />
              <FieldError id="cli-ed-email" message={editFormErrors.email} />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Отмена</Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Сохранить</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Profile Sidebar (Sheet) */}
      <Sheet open={isViewOpen} onOpenChange={setIsViewOpen}>
        <SheetContent className="w-[400px] sm:w-[540px] overflow-y-auto">
          <SheetHeader className="pb-6 border-b">
            <SheetTitle className="text-2xl font-bold flex items-center gap-2">
              <div className="h-8 w-8 rounded-md bg-indigo-100 flex items-center justify-center">
                <Briefcase className="h-4 w-4 text-indigo-700" />
              </div>
              {editClient?.name}
            </SheetTitle>
            <SheetDescription>
              ИНН: {editClient?.inn}
            </SheetDescription>
          </SheetHeader>
          
          <div className="py-6 space-y-8">
            <div className="space-y-3">
              <h3 className="font-semibold text-foreground text-lg">Контакты</h3>
              <div className="grid grid-cols-1 gap-3 text-sm">
                <div className="flex items-center text-muted-foreground">
                  <span className="w-32 text-muted-foreground">Контактное лицо:</span> 
                  <span className="font-medium">{editClient?.contactPerson || "Не указано"}</span>
                </div>
                <div className="flex items-center text-muted-foreground">
                  <span className="w-32 text-muted-foreground">Телефон:</span> 
                  <span className="font-medium">{editClient?.phone || "Не указан"}</span>
                </div>
                <div className="flex items-center text-muted-foreground">
                  <span className="w-32 text-muted-foreground">Email:</span> 
                  <span className="font-medium">{editClient?.email || "Не указан"}</span>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => {setIsViewOpen(false); openEditModal(editClient!);}}>
                  <Edit className="h-4 w-4 mr-2" /> Редактировать
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-foreground text-lg flex items-center">
                <TrendingUp className="h-5 w-5 mr-2 text-muted-foreground" />
                Сводка
              </h3>
              {isHistoryLoading ? (
                <div className="text-center py-4 text-muted-foreground">Загрузка данных...</div>
              ) : profileData ? (
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/40 p-4 rounded-lg border border-border">
                    <div className="text-sm text-muted-foreground mb-1">Выручка</div>
                    <div className="text-xl font-bold text-emerald-600">{formatCurrency(profileData.totalRevenue)}</div>
                  </div>
                  <div className="bg-muted/40 p-4 rounded-lg border border-border">
                    <div className="text-sm text-muted-foreground mb-1">Всего заявок</div>
                    <div className="text-xl font-bold text-blue-600">{profileData.orders.length}</div>
                  </div>
                  <div className="col-span-2 bg-muted/40 p-4 rounded-lg border border-border space-y-2">
                    <div className="text-sm text-muted-foreground mb-2">Статусы заявок</div>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(profileData.statusCounts).map(([status, count]) => (
                        <div key={status} className="flex items-center gap-1.5">
                          <StatusBadge status={status} className="text-xs py-0" />
                          <span className="text-sm font-medium">× {count as number}</span>
                        </div>
                      ))}
                      {Object.keys(profileData.statusCounts).length === 0 && (
                        <span className="text-sm text-muted-foreground">Нет заявок</span>
                      )}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-foreground text-lg flex items-center">
                <Activity className="h-5 w-5 mr-2 text-muted-foreground" />
                Последние заявки
              </h3>
              {isHistoryLoading ? (
                <div className="text-center py-4 text-muted-foreground">Загрузка...</div>
              ) : profileData?.recentOrders?.length > 0 ? (
                <div className="border rounded-lg divide-y">
                  {profileData.recentOrders.map((order: any) => (
                    <div key={order.id} className="p-3 bg-card hover:bg-muted/40 transition-colors">
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-medium text-sm text-foreground">{order.orderNumber}</span>
                        <StatusBadge status={order.status} className="text-[10px] px-1.5 py-0 h-5" />
                      </div>
                      <div className="text-xs text-muted-foreground mb-2">
                        {order.origin} ➔ {order.destination}
                      </div>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">{formatDate(order.departureDate)}</span>
                        <span className="font-medium text-muted-foreground">{formatCurrency(order.price)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 bg-muted/40 rounded-lg border border-dashed border-border text-muted-foreground text-sm">
                  У клиента пока нет заявок
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Удалить клиента?"
        description="Будут удалены данные контрагента. Связанные заявки могут помешать удалению."
        confirmLabel="Удалить"
        destructive
        loading={deleteLoading}
        onConfirm={executeDelete}
      />

      </div>
    </MainLayout>
  )
}
