BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[products] (
    [id] NVARCHAR(1000) NOT NULL,
    [ean] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(1000) NOT NULL,
    [costPrice] DECIMAL(10,2) NOT NULL,
    [salePrice] DECIMAL(10,2) NOT NULL,
    [stockQty] INT NOT NULL CONSTRAINT [products_stockQty_df] DEFAULT 0,
    [minStockQty] INT NOT NULL CONSTRAINT [products_minStockQty_df] DEFAULT 5,
    [ncm] VARCHAR(8) NOT NULL,
    [cfop] VARCHAR(4) NOT NULL,
    [csosn] VARCHAR(3) NOT NULL,
    [icmsRate] DECIMAL(5,2) NOT NULL CONSTRAINT [products_icmsRate_df] DEFAULT 18.00,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [products_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [products_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [products_ean_key] UNIQUE NONCLUSTERED ([ean])
);

-- CreateTable
CREATE TABLE [dbo].[sales] (
    [id] NVARCHAR(1000) NOT NULL,
    [receiptNumber] INT NOT NULL IDENTITY(1,1),
    [customerCpf] VARCHAR(11),
    [paymentMethod] VARCHAR(20) NOT NULL,
    [totalAmount] DECIMAL(10,2) NOT NULL,
    [taxAmount] DECIMAL(10,2) NOT NULL,
    [amountPaid] DECIMAL(10,2) NOT NULL,
    [changeAmount] DECIMAL(10,2) NOT NULL,
    [accessKey] VARCHAR(44) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [sales_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [sales_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [sales_accessKey_key] UNIQUE NONCLUSTERED ([accessKey])
);

-- CreateTable
CREATE TABLE [dbo].[sale_items] (
    [id] NVARCHAR(1000) NOT NULL,
    [saleId] NVARCHAR(1000) NOT NULL,
    [productId] NVARCHAR(1000) NOT NULL,
    [quantity] INT NOT NULL,
    [unitPrice] DECIMAL(10,2) NOT NULL,
    [subtotal] DECIMAL(10,2) NOT NULL,
    [ncm] VARCHAR(8) NOT NULL,
    [cfop] VARCHAR(4) NOT NULL,
    CONSTRAINT [sale_items_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [sales_createdAt_idx] ON [dbo].[sales]([createdAt]);

-- AddForeignKey
ALTER TABLE [dbo].[sale_items] ADD CONSTRAINT [sale_items_saleId_fkey] FOREIGN KEY ([saleId]) REFERENCES [dbo].[sales]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[sale_items] ADD CONSTRAINT [sale_items_productId_fkey] FOREIGN KEY ([productId]) REFERENCES [dbo].[products]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
