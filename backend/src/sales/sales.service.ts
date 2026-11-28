import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto';
import { UpdateSaleDto } from './dto/update-sale.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createSaleDto: CreateSaleDto) {
    return this.prisma.$transaction(async (tx) => {
      let totalAmount = 0;
      let taxAmount = 0;

      const saleItemsData: {
        productId: string;
        quantity: number;
        unitPrice: number;
        subtotal: number;
        ncm: string;
        cfop: string;
      }[] = [];

      for (const item of createSaleDto.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product) {
          throw new NotFoundException(`Product ${item.productId} not found.`);
        }

        if (product.stockQty < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for item ${product.name}. Available: ${product.stockQty}`,
          );
        }

        const unitPrice = Number(product.salePrice);
        const subtotal = unitPrice * item.quantity;
        const itemTax = subtotal * (Number(product.icmsRate) / 100);

        totalAmount += subtotal;
        taxAmount += itemTax;

        await tx.product.update({
          where: { id: product.id },
          data: { stockQty: { decrement: item.quantity } },
        });

        saleItemsData.push({
          productId: product.id,
          quantity: item.quantity,
          unitPrice,
          subtotal,
          ncm: product.ncm,
          cfop: product.cfop,
        });
      }

      totalAmount = Number(totalAmount.toFixed(2));
      taxAmount = Number(taxAmount.toFixed(2));

      if (createSaleDto.amountPaid < totalAmount) {
        throw new BadRequestException(
          `Amount paid (R$ ${createSaleDto.amountPaid}) is less than the total amount (R$ ${totalAmount})`,
        );
      }

      const changeAmount = Number(
        (createSaleDto.amountPaid - totalAmount).toFixed(2),
      );
      const accessKey = this.generateAccessKey();

      return tx.sale.create({
        data: {
          customerCpf: createSaleDto.customerCpf ?? null,
          paymentMethod: createSaleDto.paymentMethod,
          totalAmount,
          taxAmount,
          amountPaid: createSaleDto.amountPaid,
          changeAmount,
          accessKey,
          items: {
            create: saleItemsData,
          },
        },
        include: {
          items: {
            include: { product: true },
          },
        },
      });
    });
  }

  private generateAccessKey(): string {
    const ufParaiba = '25';
    const randomDigits = Array.from({ length: 42 }, () =>
      Math.floor(Math.random() * 10),
    ).join('');

    return `${ufParaiba}${randomDigits}`;
  }

  findAll() {
    return this.prisma.sale.findMany({
      orderBy: { createdAt: 'desc' },
      include: { items: true }, // Traz apenas os campos da tabela sale_items. É mais leve para listagens grandes.
    });
  }

  async findOne(id: string) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: {
        items: {
          include: { product: true }, // Faz um JOIN adicional e traz também o objeto product dentro de cada item.
        },
      },
    });
    if (!sale) {
      throw new NotFoundException(`Sale ${id} not found`);
    }
    return sale;
  }

  async generateNfceXml(saleId: string): Promise<string> {
    const sale = await this.findOne(saleId);

    // Official SEFAZ payment methods codes
    const paymentCodes: Record<string, string> = {
      CASH: '01',
      CREDIT: '03',
      DEBIT: '04',
      PIX: '17',
    };
    const tPag = paymentCodes[sale.paymentMethod] ?? '99';
    const escapeXml = (text: string) =>
      text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const itemsXml = sale.items
      .map(
        (item, index) => `<det nItem="${index + 1}">
          <prod>
            <cProd>${item.productId}</cProd>
            <cEAN>${item.product.ean}</cEAN>
            <xProd>${escapeXml(item.product.name)}</xProd>
            <NCM>${item.ncm}</NCM>
            <CFOP>${item.cfop}</CFOP>
            <uCom>UN</uCom>
            <qCom>${item.quantity.toFixed(4)}</qCom>
            <vUnCom>${Number(item.unitPrice).toFixed(2)}</vUnCom>
            <vProd>${Number(item.subtotal).toFixed(2)}</vProd>
          </prod>
        </det>`,
      )
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
    <nfeProc>
      <NFe>
        <infNFe Id="NFe${sale.accessKey}" versao="4.0">
          <ide>
            <cUF>25</cUF>
            <natOp>VENDA AO CONSUMIDOR</natOp>
            <mod>65</mod>
            <nNF>${sale.receiptNumber}</nNF>
            <dhEmi>${sale.createdAt.toISOString()}</dhEmi>
            <tpAmb>2</tpAmb>
          </ide>

          <emit>
            <CNPJ>00000000000191</CNPJ>
            <xNome>NERD BOX</xNome>
            <enderEmit>
              <xMun>JOAO PESSOA</xMun>
              <UF>PB</UF>
            </enderEmit>
          </emit>

          ${sale.customerCpf ? `<dest>\n <CPF>${sale.customerCpf}</CPF>\n </dest>\n` : ``}${itemsXml}
          <total>
            <ICMSTot>
              <vProd>${Number(sale.totalAmount).toFixed(2)}</vProd>
              <vNF>${Number(sale.totalAmount).toFixed(2)}</vNF>
              <vTotTrib>${Number(sale.taxAmount).toFixed(2)}</vTotTrib>
            </ICMSTot>
          </total>

          <pag>
            <detPag>
              <tPag>${tPag}</tPag>
              <vPag>${Number(sale.amountPaid).toFixed(2)}</vPag>
            </detPag>
            <vTroco>${Number(sale.changeAmount).toFixed(2)}</vTroco>
          </pag>
        </infNFe>
      </NFe>
    </nfeProc>
    `;
  }

  async getDashboardReports() {
    const [paymentSummary, topProducts, lowStockAlerts] = await Promise.all([
      this.prisma.$queryRaw<
        { paymentMethod: string; totalSales: number; revenue: number }[]
      >`
        SELECT
          paymentMethod,
          COUNT(id) AS totalSales,
          SUM(totalAmount) AS revenue
        FROM sales
        GROUP BY paymentMethod
      `,
      this.prisma.$queryRaw<
        {
          name: string;
          ean: string;
          totalQuantitySold: number;
          totalRevenue: number;
        }[]
      >`
        SELECT TOP 5
          p.name,
          p.ean,
          SUM(si.quantity) AS totalQuantitySold,
          SUM(si.subtotal) AS totalRevenue
        FROM sale_items si
        INNER JOIN products p ON p.id = si.productId
        GROUP BY p.name, p.ean
        ORDER BY totalRevenue DESC
      `,
      this.prisma.$queryRaw<
        {
          id: string;
          ean: string;
          name: string;
          stockQty: number;
          minStockQty: number;
        }[]
      >`
        SELECT id, ean, name, stockQty, minStockQty
        FROM products
        WHERE stockQty <= minStockQty
        ORDER BY stockQty ASC
      `,
    ]);

    return {
      paymentSummary: paymentSummary.map((row) => ({
        paymentMethod: row.paymentMethod,
        totalSales: Number(row.totalSales),
        revenue: Number(row.revenue),
      })),
      topProducts: topProducts.map((row) => ({
        name: row.name,
        ean: row.ean,
        totalQuantitySold: Number(row.totalQuantitySold),
        totalRevenue: Number(row.totalRevenue),
      })),
      lowStockAlerts,
    };
  }

  update(id: string, updateSaleDto: UpdateSaleDto) {
    return `This action updates a #${id} sale`;
  }

  remove(id: string) {
    return `This action removes a #${id} sale`;
  }
}
