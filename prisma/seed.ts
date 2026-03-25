import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()
const ROUNDS = 10

async function main() {
  await prisma.order.deleteMany()
  await prisma.orderSequence.deleteMany()
  await prisma.companySettings.deleteMany()
  await prisma.truck.deleteMany()
  await prisma.driver.deleteMany()
  await prisma.client.deleteMany()
  await prisma.user.deleteMany()

  const hash = (p: string) => bcrypt.hash(p, ROUNDS)

  await prisma.user.createMany({
    data: [
      {
        email: "admin@tms.ru",
        password: await hash("admin"),
        name: "Администратор",
        role: "ADMIN",
      },
      {
        email: "operator@tms.ru",
        password: await hash("operator123"),
        name: "Оператор",
        role: "OPERATOR",
      },
      {
        email: "logist@tms.ru",
        password: await hash("logist123"),
        name: "Логист",
        role: "LOGISTICIAN",
      },
      {
        email: "accountant@tms.ru",
        password: await hash("acc123"),
        name: "Бухгалтер",
        role: "ACCOUNTANT",
      },
    ],
  })

  await prisma.companySettings.create({
    data: {
      id: "default",
      companyName: 'ООО «TMS Логистика»',
      legalAddress: "125047, г. Москва, ул. Лесная, д. 5, стр. 1",
      inn: "7701234567",
      kpp: "770101001",
      companyEmail: "info@tms-logistics.ru",
      phone: "+7 (495) 123-45-67",
      directorTitle: "Генеральный директор",
      directorName: "Иванов Иван Иванович",
      bankName: 'ПАО «Сбербанк»',
      bankAccount: "40702810400000012345",
      corrAccount: "30101810400000000225",
      bik: "044525225",
    },
  })

  await prisma.orderSequence.create({
    data: { id: 1, nextNumber: 0 },
  })

  const client1 = await prisma.client.create({
    data: {
      name: "ООО 'Альфа-Логистик'",
      inn: "7712345678",
      contactPerson: "Иванов И.И.",
      phone: "+7 (999) 111-22-33",
      email: "info@alfa.ru",
    },
  })

  const client2 = await prisma.client.create({
    data: {
      name: "ЗАО 'СтройОптТорг'",
      inn: "9987654321",
      contactPerson: "Смирнова А.В.",
      phone: "+7 (903) 444-55-66",
      email: "zakaz@stroy.ru",
    },
  })

  const driver1 = await prisma.driver.create({
    data: {
      name: "Иванов Иван Иванович",
      licenseNumber: "77 АВ 123456",
      phone: "+7 (999) 123-45-67",
      status: "AVAILABLE",
    },
  })

  const driver2 = await prisma.driver.create({
    data: {
      name: "Петров Петр Петрович",
      licenseNumber: "99 ЕК 654321",
      phone: "+7 (903) 987-65-43",
      status: "ON_TRIP",
    },
  })

  const truck1 = await prisma.truck.create({
    data: {
      brand: "Volvo",
      model: "FH16",
      licensePlate: "М 976 ВН 77",
      capacity: 20,
      volume: 82,
      status: "AVAILABLE",
      driver: { connect: { id: driver1.id } },
    },
  })

  const truck2 = await prisma.truck.create({
    data: {
      brand: "Scania",
      model: "R500",
      licensePlate: "А 123 АА 99",
      capacity: 20,
      volume: 82,
      status: "ON_TRIP",
      driver: { connect: { id: driver2.id } },
    },
  })

  await prisma.order.create({
    data: {
      orderNumber: "ORD-0001",
      clientId: client1.id,
      origin: "Москва",
      destination: "Санкт-Петербург",
      cargoDescription: "Стройматериалы",
      weight: 18,
      price: 45000,
      status: "IN_PROGRESS",
      truckId: truck1.id,
      driverId: driver1.id,
      departureDate: new Date("2026-03-22T10:00:00Z"),
    },
  })

  await prisma.order.create({
    data: {
      orderNumber: "ORD-0002",
      clientId: client2.id,
      origin: "Казань",
      destination: "Екатеринбург",
      cargoDescription: "Оборудование",
      weight: 12,
      price: 38000,
      status: "PENDING",
    },
  })

  await prisma.orderSequence.update({
    where: { id: 1 },
    data: { nextNumber: 2 },
  })

  console.log("Seed: пользователи, реквизиты, заявки созданы")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
