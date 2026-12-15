import 'dotenv/config';
import { PrismaMssql } from '@prisma/adapter-mssql';
import { PrismaClient } from '../src/generated/prisma/client';

const adapter = new PrismaMssql(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Limpando dados antigos...');
  // Ordem obrigatória por causa das chaves estrangeiras (onDelete: NoAction)
  await prisma.webhookEvent.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.product.deleteMany();

  console.log('Cadastrando produtos...');
  const cafe = await prisma.product.create({
    data: {
      ean: '7891000100103',
      name: 'Café Torrado & Moído 500g',
      costPrice: 11.5,
      salePrice: 18.9,
      stockQty: 25,
      minStockQty: 5,
      ncm: '09012100',
      cfop: '5102',
      csosn: '102',
      icmsRate: 18,
    },
  });

  const refri = await prisma.product.create({
    data: {
      ean: '7894900011517',
      name: 'Refrigerante Cola Lata 350ml',
      costPrice: 2.8,
      salePrice: 5.5,
      stockQty: 40,
      minStockQty: 10,
      ncm: '22021000',
      cfop: '5405',
      csosn: '500',
      icmsRate: 18,
    },
  });

  const arroz = await prisma.product.create({
    data: {
      ean: '7896006700112',
      name: 'Arroz Branco Tipo 1 5kg',
      costPrice: 19.0,
      salePrice: 27.9,
      stockQty: 3, // Já abaixo do mínimo (5) para aparecer no Alerta de Reposição!
      minStockQty: 5,
      ncm: '10063021',
      cfop: '5102',
      csosn: '102',
      icmsRate: 7,
    },
  });

  const chocolate = await prisma.product.create({
    data: {
      ean: '7622210449283',
      name: 'Chocolate Ao Leite 90g',
      costPrice: 4.2,
      salePrice: 7.5,
      stockQty: 2, // Abaixo do mínimo (8) para aparecer no Alerta de Reposição!
      minStockQty: 8,
      ncm: '18063210',
      cfop: '5102',
      csosn: '102',
      icmsRate: 18,
    },
  });

  const agua = await prisma.product.create({
    data: {
      ean: '7891149103003',
      name: 'Água Mineral Sem Gás 500ml',
      costPrice: 0.9,
      salePrice: 2.5,
      stockQty: 60,
      minStockQty: 12,
      ncm: '22011000',
      cfop: '5405',
      csosn: '500',
      icmsRate: 18,
    },
  });

  console.log('Registrando vendas de exemplo...');
  await prisma.sale.create({
    data: {
      customerCpf: '01234567890',
      paymentMethod: 'PIX',
      totalAmount: 43.3,
      taxAmount: 7.79,
      amountPaid: 43.3,
      changeAmount: 0,
      accessKey: '25261100000000000191650010000000011000000011',
      items: {
        create: [
          {
            productId: cafe.id,
            quantity: 2,
            unitPrice: 18.9,
            subtotal: 37.8,
            ncm: cafe.ncm,
            cfop: cafe.cfop,
          },
          {
            productId: refri.id,
            quantity: 1,
            unitPrice: 5.5,
            subtotal: 5.5,
            ncm: refri.ncm,
            cfop: refri.cfop,
          },
        ],
      },
    },
  });

  await prisma.sale.create({
    data: {
      customerCpf: null,
      paymentMethod: 'CASH',
      totalAmount: 35.4,
      taxAmount: 3.3,
      amountPaid: 50.0,
      changeAmount: 14.6,
      accessKey: '25261100000000000191650010000000021000000022',
      items: {
        create: [
          {
            productId: arroz.id,
            quantity: 1,
            unitPrice: 27.9,
            subtotal: 27.9,
            ncm: arroz.ncm,
            cfop: arroz.cfop,
          },
          {
            productId: chocolate.id,
            quantity: 1,
            unitPrice: 7.5,
            subtotal: 7.5,
            ncm: chocolate.ncm,
            cfop: chocolate.cfop,
          },
        ],
      },
    },
  });

  await prisma.sale.create({
    data: {
      customerCpf: '98765432100',
      paymentMethod: 'CREDIT',
      totalAmount: 21.5,
      taxAmount: 3.96,
      amountPaid: 21.5,
      changeAmount: 0,
      accessKey: '25261100000000000191650010000000031000000033',
      items: {
        create: [
          {
            productId: refri.id,
            quantity: 3,
            unitPrice: 5.5,
            subtotal: 16.5,
            ncm: refri.ncm,
            cfop: refri.cfop,
          },
          {
            productId: agua.id,
            quantity: 2,
            unitPrice: 2.5,
            subtotal: 5.0,
            ncm: agua.ncm,
            cfop: agua.cfop,
          },
        ],
      },
    },
  });

  console.log('Seed concluído com sucesso!');
}

main()
  .catch((e) => {
    console.error('Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
