BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[sales] ADD [paymentStatus] VARCHAR(20) NOT NULL CONSTRAINT [sales_paymentStatus_df] DEFAULT 'PAID';

-- CreateTable
CREATE TABLE [dbo].[payments] (
    [id] NVARCHAR(1000) NOT NULL,
    [saleId] NVARCHAR(1000) NOT NULL,
    [provider] VARCHAR(20) NOT NULL,
    [externalId] VARCHAR(255) NOT NULL,
    [checkoutUrl] NVARCHAR(1000),
    [status] VARCHAR(20) NOT NULL,
    [paidAt] DATETIME2,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [payments_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [payments_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [payments_saleId_key] UNIQUE NONCLUSTERED ([saleId]),
    CONSTRAINT [payments_externalId_key] UNIQUE NONCLUSTERED ([externalId])
);

-- CreateTable
CREATE TABLE [dbo].[webhook_events] (
    [id] NVARCHAR(1000) NOT NULL,
    [provider] VARCHAR(30) NOT NULL,
    [externalEventId] VARCHAR(255) NOT NULL,
    [eventType] VARCHAR(100) NOT NULL,
    [processedAt] DATETIME2 NOT NULL CONSTRAINT [webhook_events_processedAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [webhook_events_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [webhook_events_externalEventId_key] UNIQUE NONCLUSTERED ([externalEventId])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [sales_paymentStatus_idx] ON [dbo].[sales]([paymentStatus]);

-- AddForeignKey
ALTER TABLE [dbo].[payments] ADD CONSTRAINT [payments_saleId_fkey] FOREIGN KEY ([saleId]) REFERENCES [dbo].[sales]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
