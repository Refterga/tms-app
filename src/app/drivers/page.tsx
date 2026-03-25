"use client"

import { useState, useEffect } from "react"
import { MainLayout } from "@/components/layout/main-layout"
import { IMaskInput } from "react-imask"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuGroup } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, MoreHorizontal, Phone, Edit, Trash2, Shield } from "lucide-react"
import { getDrivers, createDriver, deleteDriver, updateDriver } from "@/app/actions/drivers"
import { getTrucks } from "@/app/actions/trucks"
import { FieldError } from "@/components/ui/field-error"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { errRequired } from "@/lib/validation"
import { StatusBadge } from "@/components/ui/status-badge"

// Тип для водителя из БД
type Driver = {
  id: string;
  name: string;
  phone: string;
  licenseNumber: string;
  status: string;
  truckId?: string | null;
  truck?: { id: string; licensePlate: string } | null;
}

export default function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [trucks, setTrucks] = useState<{id: string, licensePlate: string, brand: string, model: string}[]>([])
  const [isOpen, setIsOpen] = useState(false)
  
  // Для формы редактирования
  const [editDriver, setEditDriver] = useState<Driver | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)

  // Для формы деталей
  const [viewDriver, setViewDriver] = useState<Driver | null>(null)
  const [isViewOpen, setIsViewOpen] = useState(false)

  const [phone, setPhone] = useState("")
  const [license, setLicense] = useState("")
  const [selectedTruck, setSelectedTruck] = useState("none")
  const [editStatus, setEditStatus] = useState("AVAILABLE")
  const [isLoading, setIsLoading] = useState(true)
  const [newFormErrors, setNewFormErrors] = useState<Record<string, string>>({})
  const [editFormErrors, setEditFormErrors] = useState<Record<string, string>>({})
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (!isOpen) setNewFormErrors({})
  }, [isOpen])

  useEffect(() => {
    if (!isEditOpen) setEditFormErrors({})
  }, [isEditOpen])

  function validateDriverForm(formData: FormData, phoneVal: string, licenseVal: string) {
    const e: Record<string, string> = {}
    const n = errRequired(formData.get("name"), "Укажите ФИО")
    if (n) e.name = n
    const digits = phoneVal.replace(/\D/g, "")
    if (digits.length < 11) e.phone = "Введите полный номер телефона"
    const lic = licenseVal.replace(/\s/g, "").trim()
    if (lic.length < 8) e.license = "Укажите номер водительского удостоверения"
    return e
  }

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [driversData, trucksData] = await Promise.all([
        getDrivers(),
        getTrucks()
      ])
      setDrivers(driversData as any)
      setTrucks(trucksData)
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
    formData.set("license", license)
    formData.set("truckId", selectedTruck)
    const next = validateDriverForm(formData, phone, license)
    setNewFormErrors(next)
    if (Object.keys(next).length > 0) return

    const result = await createDriver(formData)

    if (result.error) {
      alert(result.error)
      return
    }

    await loadData()
    setIsOpen(false)
    setPhone("")
    setLicense("")
    setSelectedTruck("none")
    setNewFormErrors({})
  }

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editDriver) return

    const formData = new FormData(e.currentTarget)
    formData.set("phone", phone)
    formData.set("license", license)
    formData.set("truckId", selectedTruck)
    formData.set("status", editStatus)

    const next = validateDriverForm(formData, phone, license)
    setEditFormErrors(next)
    if (Object.keys(next).length > 0) return

    const result = await updateDriver(editDriver.id, formData)

    if (result.error) {
      alert(result.error)
      return
    }

    await loadData()
    setIsEditOpen(false)
    setEditFormErrors({})
  }

  const openEditModal = (driver: Driver) => {
    setEditDriver(driver)
    setPhone(driver.phone)
    setLicense(driver.licenseNumber)
    setSelectedTruck(driver.truck?.id || "none")
    setEditStatus(driver.status)
    setIsEditOpen(true)
  }

  const openDeleteConfirm = (id: string) => {
    setDeleteTargetId(id)
    setConfirmDeleteOpen(true)
  }

  const executeDelete = async () => {
    if (!deleteTargetId) return
    setDeleteLoading(true)
    try {
      const result = await deleteDriver(deleteTargetId)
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
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Водители</h2>
          <p className="text-sm text-slate-500">Управление штатом водителей</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger>
              <div className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-green-600 hover:bg-green-700 text-white cursor-pointer">
                <Plus className="mr-2 h-4 w-4" /> Добавить водителя
              </div>
            </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Новый водитель</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-4 pt-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="name">ФИО полностью</Label>
                <Input id="name" name="name" placeholder="Иванов Иван Иванович" aria-invalid={!!newFormErrors.name} aria-describedby={newFormErrors.name ? "drv-new-name" : undefined} />
                <FieldError id="drv-new-name" message={newFormErrors.name} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone">Номер телефона</Label>
                <IMaskInput
                  id="phone"
                  name="phone"
                  mask="+7 (000) 000-00-00"
                  value={phone}
                  unmask={false}
                  onAccept={(value) => setPhone(value)}
                  className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${newFormErrors.phone ? "border-destructive" : "border-input"}`}
                  placeholder="+7 (___) ___-__-__"
                  aria-invalid={!!newFormErrors.phone}
                  aria-describedby={newFormErrors.phone ? "drv-new-phone" : undefined}
                />
                <FieldError id="drv-new-phone" message={newFormErrors.phone} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="license">Номер ВУ</Label>
                <IMaskInput
                  id="license"
                  name="license"
                  mask="00 aa 000000"
                  value={license}
                  unmask={false}
                  onAccept={(value) => setLicense(value)}
                  className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 uppercase ${newFormErrors.license ? "border-destructive" : "border-input"}`}
                  placeholder="99 АВ 123456"
                  aria-invalid={!!newFormErrors.license}
                  aria-describedby={newFormErrors.license ? "drv-new-lic" : undefined}
                />
                <FieldError id="drv-new-lic" message={newFormErrors.license} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="truck">Закрепить ТС</Label>
              <Select value={selectedTruck} onValueChange={(val) => setSelectedTruck(val || "none")}>
                <SelectTrigger className="w-full">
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

              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => { setIsOpen(false); setLicense(""); setPhone(""); setSelectedTruck("none"); }}>Отмена</Button>
                <Button type="submit" className="bg-green-600 hover:bg-green-700">Сохранить</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/80">
            <TableRow>
              <TableHead>Сотрудник</TableHead>
              <TableHead>Контакты</TableHead>
              <TableHead>Водительское Уд.</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead>Закрепленное ТС</TableHead>
              <TableHead className="text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {drivers.map((driver) => (
              <TableRow key={driver.id}>
                <TableCell>
                  <div className="flex items-center">
                    <div className="h-9 w-9 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center mr-3 font-semibold text-sm">
                      {driver.name.charAt(0)}
                    </div>
                    <span className="font-medium text-slate-900">{driver.name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center text-slate-600 text-sm">
                    <Phone className="h-3 w-3 mr-2 text-slate-400" />
                    {driver.phone}
                  </div>
                </TableCell>
                <TableCell className="text-slate-600 font-mono text-sm">{driver.licenseNumber}</TableCell>
                <TableCell><StatusBadge status={driver.status as "AVAILABLE" | "ON_TRIP" | "SICK"} /></TableCell>
                <TableCell>
                  {driver.truck ? (
                    <div className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                      {driver.truck.licensePlate}
                    </div>
                  ) : (
                    <span className="text-sm text-slate-400 italic">Нет машины</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      <div className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-slate-100 hover:text-slate-900 h-10 w-10 text-slate-400 cursor-pointer">
                        <MoreHorizontal className="h-4 w-4" />
                      </div>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-[200px]">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel>Действия</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="cursor-pointer" onClick={() => { setViewDriver(driver); setIsViewOpen(true); }}>
                          <Shield className="mr-2 h-4 w-4" /> Посмотреть детали
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer" onClick={() => openEditModal(driver)}>
                          <Edit className="mr-2 h-4 w-4" /> Редактировать
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer" onClick={() => openDeleteConfirm(driver.id)}>
                          <Trash2 className="mr-2 h-4 w-4" /> Уволить сотрудника
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      </div>

      {/* Edit Modal */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Редактировать водителя</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4 pt-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">ФИО полностью</Label>
              <Input id="edit-name" name="name" defaultValue={editDriver?.name} aria-invalid={!!editFormErrors.name} aria-describedby={editFormErrors.name ? "drv-ed-name" : undefined} />
              <FieldError id="drv-ed-name" message={editFormErrors.name} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-phone">Номер телефона</Label>
              <IMaskInput
                id="edit-phone"
                name="phone"
                mask="+7 (000) 000-00-00"
                value={phone}
                unmask={false}
                onAccept={(value) => setPhone(value)}
                className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${editFormErrors.phone ? "border-destructive" : "border-input"}`}
                aria-invalid={!!editFormErrors.phone}
                aria-describedby={editFormErrors.phone ? "drv-ed-phone" : undefined}
              />
              <FieldError id="drv-ed-phone" message={editFormErrors.phone} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-license">Номер ВУ</Label>
              <IMaskInput
                id="edit-license"
                name="license"
                mask="00 aa 000000"
                value={license}
                unmask={false}
                onAccept={(value) => setLicense(value)}
                className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 uppercase ${editFormErrors.license ? "border-destructive" : "border-input"}`}
                aria-invalid={!!editFormErrors.license}
                aria-describedby={editFormErrors.license ? "drv-ed-lic" : undefined}
              />
              <FieldError id="drv-ed-lic" message={editFormErrors.license} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-status">Статус</Label>
              <Select value={editStatus} onValueChange={(val) => setEditStatus(val || "AVAILABLE")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Выберите статус">
                    {editStatus === "AVAILABLE" ? "Свободен" : editStatus === "ON_TRIP" ? "В рейсе" : "Больничный"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AVAILABLE">Свободен</SelectItem>
                  <SelectItem value="ON_TRIP">В рейсе</SelectItem>
                  <SelectItem value="SICK">Больничный</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-truck">Закрепить ТС</Label>
              <Select value={selectedTruck} onValueChange={(val) => setSelectedTruck(val || "none")}>
                <SelectTrigger className="w-full">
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

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Отмена</Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Сохранить изменения</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Details Modal */}
      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Карточка водителя</DialogTitle>
          </DialogHeader>
          {viewDriver && (
            <div className="space-y-4 pt-4">
              <div className="flex items-center gap-4 border-b pb-4">
                <div className="h-16 w-16 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xl font-bold">
                  {viewDriver.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{viewDriver.name}</h3>
                  <div><StatusBadge status={viewDriver.status as "AVAILABLE" | "ON_TRIP" | "SICK"} /></div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="space-y-1">
                  <p className="text-slate-500">Телефон</p>
                  <p className="font-medium">{viewDriver.phone}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-slate-500">Номер ВУ</p>
                  <p className="font-medium uppercase">{viewDriver.licenseNumber}</p>
                </div>
                <div className="space-y-1 col-span-2">
                  <p className="text-slate-500">Закрепленное ТС</p>
                  <p className="font-medium">
                    {viewDriver.truck ? `${viewDriver.truck.licensePlate}` : "Нет привязанного ТС"}
                  </p>
                </div>
              </div>
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsViewOpen(false)}>Закрыть</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Удалить водителя?"
        description="Запись будет удалена из базы. Убедитесь, что на водителя не назначены активные рейсы."
        confirmLabel="Удалить"
        destructive
        loading={deleteLoading}
        onConfirm={executeDelete}
      />
    </MainLayout>
  )
}
