"use client"

import { useState, useEffect, useMemo } from "react"
import { MainLayout } from "@/components/layout/main-layout"
import { IMaskInput } from "react-imask"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuGroup } from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Truck as TruckIcon, Plus, MoreHorizontal, Edit, Trash2, Settings, FileText, Search } from "lucide-react"
import { getTrucks, createTruck, deleteTruck, updateTruck } from "@/app/actions/trucks"
import { StatusBadge } from "@/components/ui/status-badge"
import { FieldError } from "@/components/ui/field-error"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { errRequired } from "@/lib/validation"
import { cn } from "@/lib/utils"

type Truck = {
  id: string;
  brand: string;
  model: string;
  licensePlate: string;
  capacity: number;
  volume: number;
  status: string;
}

export default function TrucksPage() {
  const [trucks, setTrucks] = useState<Truck[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isStatusOpen, setIsStatusOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [editTruck, setEditTruck] = useState<Truck | null>(null)
  
  const [plate, setPlate] = useState("")
  const [editStatus, setEditStatus] = useState("AVAILABLE")
  const [isLoading, setIsLoading] = useState(true)

  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string | null>(null)
  const [newFormErrors, setNewFormErrors] = useState<Record<string, string>>({})
  const [editFormErrors, setEditFormErrors] = useState<Record<string, string>>({})
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  useEffect(() => {
    loadTrucks()
  }, [])

  useEffect(() => {
    if (!isOpen) setNewFormErrors({})
  }, [isOpen])

  useEffect(() => {
    if (!isEditOpen && !isStatusOpen) setEditFormErrors({})
  }, [isEditOpen, isStatusOpen])

  function validateTruckForm(formData: FormData, plateVal: string) {
    const e: Record<string, string> = {}
    const b = errRequired(formData.get("brand"), "Укажите марку")
    if (b) e.brand = b
    const m = errRequired(formData.get("model"), "Укажите модель")
    if (m) e.model = m
    const p = errRequired(plateVal.trim(), "Укажите гос. номер")
    if (p) e.licensePlate = p
    const cap = Number(formData.get("capacity"))
    const vol = Number(formData.get("volume"))
    if (Number.isNaN(cap) || cap <= 0) e.capacity = "Укажите грузоподъёмность > 0"
    if (Number.isNaN(vol) || vol <= 0) e.volume = "Укажите объём > 0"
    return e
  }

  const filteredTrucks = useMemo(() => {
    return trucks.filter((truck) => {
      const matchesSearch = 
        searchTerm === "" || 
        truck.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
        truck.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
        truck.licensePlate.toLowerCase().includes(searchTerm.toLowerCase());
        
      const matchesStatus = statusFilter === null || truck.status === statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }, [trucks, searchTerm, statusFilter]);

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

  const loadTrucks = async () => {
    setIsLoading(true)
    try {
      const data = await getTrucks()
      setTrucks(data as any)
    } catch (error) {
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    formData.set("licensePlate", plate)
    const next = validateTruckForm(formData, plate)
    setNewFormErrors(next)
    if (Object.keys(next).length > 0) return

    const result = await createTruck(formData)

    if (result.error) {
      alert(result.error)
      return
    }

    await loadTrucks()
    setIsOpen(false)
    setPlate("")
    setNewFormErrors({})
  }

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editTruck) return

    const formData = new FormData(e.currentTarget)
    formData.set("licensePlate", plate)
    formData.set("status", editStatus)

    if (!formData.get("brand")) formData.set("brand", editTruck.brand)
    if (!formData.get("model")) formData.set("model", editTruck.model)
    if (!formData.get("capacity")) formData.set("capacity", editTruck.capacity.toString())
    if (!formData.get("volume")) formData.set("volume", editTruck.volume.toString())

    const next = validateTruckForm(formData, plate)
    setEditFormErrors(next)
    if (Object.keys(next).length > 0) return

    const result = await updateTruck(editTruck.id, formData)

    if (result.error) {
      alert(result.error)
      return
    }

    await loadTrucks()
    setIsEditOpen(false)
    setIsStatusOpen(false)
    setEditFormErrors({})
  }

  const openEditModal = (truck: Truck) => {
    setEditTruck(truck)
    setPlate(truck.licensePlate)
    setEditStatus(truck.status)
    setIsEditOpen(true)
  }

  const openStatusModal = (truck: Truck) => {
    setEditTruck(truck)
    setPlate(truck.licensePlate) // need this so it's sent in handleUpdate
    setEditStatus(truck.status)
    setIsStatusOpen(true)
  }

  const openHistoryModal = (truck: Truck) => {
    setEditTruck(truck)
    setIsHistoryOpen(true)
  }

  const openDeleteConfirm = (id: string) => {
    setDeleteTargetId(id)
    setConfirmDeleteOpen(true)
  }

  const executeDelete = async () => {
    if (!deleteTargetId) return
    setDeleteLoading(true)
    try {
      const result = await deleteTruck(deleteTargetId)
      if (result && "error" in result && result.error) {
        alert(result.error)
        return
      }
      await loadTrucks()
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
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Автопарк</h2>
          <p className="text-sm text-muted-foreground">Управление транспортными средствами компании</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger>
              <div className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 bg-green-600 hover:bg-green-700 text-white cursor-pointer">
                <Plus className="mr-2 h-4 w-4" /> Добавить ТС
              </div>
            </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Добавление нового ТС</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-4 pt-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="brand">Марка</Label>
                  <Input id="brand" name="brand" placeholder="Например: Volvo" aria-invalid={!!newFormErrors.brand} aria-describedby={newFormErrors.brand ? "tr-new-brand" : undefined} />
                  <FieldError id="tr-new-brand" message={newFormErrors.brand} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="model">Модель</Label>
                  <Input id="model" name="model" placeholder="Например: FH16" aria-invalid={!!newFormErrors.model} aria-describedby={newFormErrors.model ? "tr-new-model" : undefined} />
                  <FieldError id="tr-new-model" message={newFormErrors.model} />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="plate">Гос. номер (РФ)</Label>
                <IMaskInput
                  id="plate"
                  name="plate"
                  mask="a 000 aa 00[0]"
                  definitions={{
                    a: /[АВЕКМНОРСТУХавекмнорстухABEKMHOPCTYXabekmhopctyx]/,
                  }}
                  prepare={(appended) => appended.toUpperCase()}
                  value={plate}
                  unmask={false}
                  onAccept={(value) => setPlate(value)}
                  className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${newFormErrors.licensePlate ? "border-destructive" : "border-input"}`}
                  placeholder="А 123 АА 77"
                  aria-invalid={!!newFormErrors.licensePlate}
                  aria-describedby={newFormErrors.licensePlate ? "tr-new-plate" : undefined}
                />
                <p className="text-xs text-muted-foreground">Формат: Буква — 3 цифры — 2 буквы — регион</p>
                <FieldError id="tr-new-plate" message={newFormErrors.licensePlate} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="capacity">Грузоподъемность (т)</Label>
                  <Input id="capacity" name="capacity" type="number" min={0} step={0.1} placeholder="20" aria-invalid={!!newFormErrors.capacity} aria-describedby={newFormErrors.capacity ? "tr-new-cap" : undefined} />
                  <FieldError id="tr-new-cap" message={newFormErrors.capacity} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="volume">Объем (м³)</Label>
                  <Input id="volume" name="volume" type="number" min={0} step={0.1} placeholder="82" aria-invalid={!!newFormErrors.volume} aria-describedby={newFormErrors.volume ? "tr-new-vol" : undefined} />
                  <FieldError id="tr-new-vol" message={newFormErrors.volume} />
                </div>
              </div>

              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Отмена</Button>
                <Button type="submit" className="bg-green-600 hover:bg-green-700">Сохранить</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-muted/40 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 w-full sm:w-auto">
            <Badge 
              variant={statusFilter === null ? "default" : "secondary"} 
              className="cursor-pointer whitespace-nowrap" 
              onClick={() => setStatusFilter(null)}
            >
              Все ТС
            </Badge>
            <Badge
              className={cn(
                "cursor-pointer whitespace-nowrap border",
                statusFilter === "AVAILABLE"
                  ? "border-emerald-700 bg-emerald-600 text-white hover:bg-emerald-700 dark:border-emerald-600 dark:bg-emerald-700 dark:text-emerald-50"
                  : "border-emerald-300/90 bg-emerald-100 text-emerald-950 hover:bg-emerald-200/90 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-50",
              )}
              onClick={() => setStatusFilter(statusFilter === 'AVAILABLE' ? null : 'AVAILABLE')}
            >
              Свободны ({trucks.filter(t => t.status === 'AVAILABLE').length})
            </Badge>
            <Badge
              className={cn(
                "cursor-pointer whitespace-nowrap border",
                statusFilter === "ON_TRIP"
                  ? "border-blue-700 bg-blue-600 text-white hover:bg-blue-700 dark:border-blue-600 dark:bg-blue-700 dark:text-blue-50"
                  : "border-blue-300/90 bg-blue-100 text-blue-950 hover:bg-blue-200/90 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-50",
              )}
              onClick={() => setStatusFilter(statusFilter === 'ON_TRIP' ? null : 'ON_TRIP')}
            >
              В рейсе ({trucks.filter(t => t.status === 'ON_TRIP').length})
            </Badge>
            <Badge
              className={cn(
                "cursor-pointer whitespace-nowrap border",
                statusFilter === "MAINTENANCE"
                  ? "border-orange-700 bg-orange-600 text-white hover:bg-orange-700 dark:border-orange-600 dark:bg-orange-700 dark:text-orange-50"
                  : "border-orange-300/90 bg-orange-100 text-orange-950 hover:bg-orange-200/90 dark:border-orange-800 dark:bg-orange-950/50 dark:text-orange-50",
              )}
              onClick={() => setStatusFilter(statusFilter === 'MAINTENANCE' ? null : 'MAINTENANCE')}
            >
              На ТО ({trucks.filter(t => t.status === 'MAINTENANCE').length})
            </Badge>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск по марке, номеру..."
              className="pl-8 bg-background"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="w-[80px]">ID</TableHead>
              <TableHead>Марка и Модель</TableHead>
              <TableHead>Гос. Номер</TableHead>
              <TableHead>Грузоподъемность</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead className="text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTrucks.length > 0 ? filteredTrucks.map((truck) => (
              <TableRow key={truck.id}>
                <TableCell className="font-medium text-muted-foreground">#{truck.id.slice(-4)}</TableCell>
                <TableCell>
                  <div className="flex items-center">
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center mr-3">
                      <TruckIcon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <span className="font-medium text-foreground">{highlightText(truck.brand, searchTerm)} {highlightText(truck.model, searchTerm)}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="inline-flex items-center px-2.5 py-1 rounded-md border border-border bg-muted/30 font-mono text-sm font-bold tracking-wider text-foreground">
                    {highlightText(truck.licensePlate, searchTerm)}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">{truck.capacity} тонн</TableCell>
                <TableCell><StatusBadge status={truck.status} /></TableCell>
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
                        <DropdownMenuItem className="cursor-pointer" onClick={() => openHistoryModal(truck)}>
                          <FileText className="mr-2 h-4 w-4" /> История рейсов
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer" onClick={() => openStatusModal(truck)}>
                          <Settings className="mr-2 h-4 w-4" /> Изменить статус
                        </DropdownMenuItem>
                        <DropdownMenuItem className="cursor-pointer" onClick={() => openEditModal(truck)}>
                          <Edit className="mr-2 h-4 w-4" /> Редактировать
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer" onClick={() => openDeleteConfirm(truck.id)}>
                          <Trash2 className="mr-2 h-4 w-4" /> Списать в утиль
                        </DropdownMenuItem>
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
      
      {/* Status Modal */}
      <Dialog open={isStatusOpen} onOpenChange={setIsStatusOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Изменить статус ТС</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Новый статус</Label>
              <Select value={editStatus} onValueChange={(val) => setEditStatus(val || "AVAILABLE")}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите статус">
                    {editStatus === "AVAILABLE" ? "Свободна" : editStatus === "ON_TRIP" ? "В рейсе" : "Ремонт"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AVAILABLE">Свободна</SelectItem>
                  <SelectItem value="ON_TRIP">В рейсе</SelectItem>
                  <SelectItem value="MAINTENANCE">Ремонт</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsStatusOpen(false)}>Отмена</Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Сохранить</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Редактировать ТС</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4 pt-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-brand">Марка</Label>
                <Input id="edit-brand" name="brand" defaultValue={editTruck?.brand} aria-invalid={!!editFormErrors.brand} aria-describedby={editFormErrors.brand ? "tr-ed-brand" : undefined} />
                <FieldError id="tr-ed-brand" message={editFormErrors.brand} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-model">Модель</Label>
                <Input id="edit-model" name="model" defaultValue={editTruck?.model} aria-invalid={!!editFormErrors.model} aria-describedby={editFormErrors.model ? "tr-ed-model" : undefined} />
                <FieldError id="tr-ed-model" message={editFormErrors.model} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-licensePlate">Гос. номер</Label>
              <IMaskInput
                id="edit-licensePlate"
                name="licensePlate"
                mask="a 000 aa 000"
                value={plate}
                unmask={false}
                onAccept={(value) => setPlate(value)}
                className={`flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 uppercase ${editFormErrors.licensePlate ? "border-destructive" : "border-input"}`}
                aria-invalid={!!editFormErrors.licensePlate}
                aria-describedby={editFormErrors.licensePlate ? "tr-ed-plate" : undefined}
              />
              <FieldError id="tr-ed-plate" message={editFormErrors.licensePlate} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-capacity">Грузоподъемность (т)</Label>
                <Input id="edit-capacity" name="capacity" type="number" min={0} step={0.1} defaultValue={editTruck?.capacity} aria-invalid={!!editFormErrors.capacity} aria-describedby={editFormErrors.capacity ? "tr-ed-cap" : undefined} />
                <FieldError id="tr-ed-cap" message={editFormErrors.capacity} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-volume">Объем (м³)</Label>
                <Input id="edit-volume" name="volume" type="number" min={0} step={0.1} defaultValue={editTruck?.volume} aria-invalid={!!editFormErrors.volume} aria-describedby={editFormErrors.volume ? "tr-ed-vol" : undefined} />
                <FieldError id="tr-ed-vol" message={editFormErrors.volume} />
              </div>
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Отмена</Button>
              <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Сохранить</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* History Modal */}
      <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>История рейсов: {editTruck?.licensePlate}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="border rounded-md divide-y text-sm">
              <div className="p-3 bg-muted/40 flex justify-between items-center">
                <div>
                  <div className="font-medium text-foreground">ORD-0042 • Москва ➔ Казань</div>
                  <div className="text-muted-foreground mt-1">Груз: Оборудование, 12т</div>
                </div>
                <div className="text-right">
                  <Badge className="bg-green-100 text-green-800">Завершен</Badge>
                  <div className="text-xs text-muted-foreground mt-1">10.05.2025</div>
                </div>
              </div>
              <div className="p-3 bg-muted/40 flex justify-between items-center">
                <div>
                  <div className="font-medium text-foreground">ORD-0038 • Санкт-Петербург ➔ Москва</div>
                  <div className="text-muted-foreground mt-1">Груз: Продукты питания, 20т</div>
                </div>
                <div className="text-right">
                  <Badge className="bg-green-100 text-green-800">Завершен</Badge>
                  <div className="text-xs text-muted-foreground mt-1">02.05.2025</div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setIsHistoryOpen(false)}>Закрыть</Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Удалить транспортное средство?"
        description="ТС будет удалено из автопарка. Убедитесь, что на него не назначены активные рейсы."
        confirmLabel="Удалить"
        destructive
        loading={deleteLoading}
        onConfirm={executeDelete}
      />

      </div>
    </MainLayout>
  )
}
