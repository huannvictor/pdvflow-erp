export interface Product {
    id: string
    ean: string
    name: string
    costPrice: number | string
    salePrice: number | string
    stockQty: number
    minStockQty: number
    ncm: string
    cfop: string
    csosn: string
    icmsRate: number | string
}

export interface CreateProductDto {
    ean: string
    name: string
    costPrice: number
    salePrice: number
    stockQty?: number
    minStockQty?: number
    ncm: string
    cfop: string
    csosn: string
    icmsRate?: number
}

export type PaymentMethod = 'PIX' | 'CREDIT' | 'DEBIT' | 'CASH'

export interface CreateSaleDto {
    customerCpf?: string
    paymentMethod: PaymentMethod
    amountPaid: number
    items: {
        productId: string
        quantity: number
    }[]
}

export interface SaleItem {
    id: string
    productId: string
    quantity: number
    unitPrice: number | string
    subtotal: number | string
    ncm: string
    cfop: string
    product?: Product
}

export interface Sale {
    id: string
    receiptNumber: number
    customerCpf: string | null
    paymentMethod: PaymentMethod
    totalAmount: number | string
    taxAmount: number | string
    amountPaid: number | string
    changeAmount: number | string
    accessKey: string
    createdAt: string
    items: SaleItem[]
}

export interface DashboardReports {
    paymentSummary: {
        paymentMethod: PaymentMethod
        totalSales: number
        revenue: number
    }[]
    topProducts: {
        name: string
        ean: string
        totalQuantitySold: number
        totalRevenue: number
    }[]
    lowStockAlerts: {
        id: string
        ean: string
        name: string
        stockQty: number
        minStockQty: number
    }[]
}