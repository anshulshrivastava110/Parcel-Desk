BEGIN TRY

BEGIN TRAN;

-- CreateSchema
IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = N'dbo') EXEC sp_executesql N'CREATE SCHEMA [dbo];';

-- CreateTable
CREATE TABLE [dbo].[User] (
    [id] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(1000) NOT NULL,
    [email] NVARCHAR(1000) NOT NULL,
    [passwordHash] NVARCHAR(1000) NOT NULL,
    [role] NVARCHAR(1000) NOT NULL CONSTRAINT [User_role_df] DEFAULT 'LOGISTICS',
    [active] BIT NOT NULL CONSTRAINT [User_active_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [User_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [User_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [User_email_key] UNIQUE NONCLUSTERED ([email])
);

-- CreateTable
CREATE TABLE [dbo].[Parcel] (
    [id] NVARCHAR(1000) NOT NULL,
    [refCode] NVARCHAR(1000) NOT NULL,
    [itemName] NVARCHAR(1000) NOT NULL,
    [quantity] INT NOT NULL CONSTRAINT [Parcel_quantity_df] DEFAULT 1,
    [sender] NVARCHAR(1000) NOT NULL,
    [courier] NVARCHAR(1000) NOT NULL CONSTRAINT [Parcel_courier_df] DEFAULT '',
    [trackingNumber] NVARCHAR(1000) NOT NULL CONSTRAINT [Parcel_trackingNumber_df] DEFAULT '',
    [recipient] NVARCHAR(1000) NOT NULL,
    [project] NVARCHAR(1000) NOT NULL CONSTRAINT [Parcel_project_df] DEFAULT '',
    [notes] NVARCHAR(2000) NOT NULL CONSTRAINT [Parcel_notes_df] DEFAULT '',
    [photoFile] NVARCHAR(1000) NOT NULL,
    [photoMime] NVARCHAR(1000) NOT NULL,
    [receivedAt] DATETIME2 NOT NULL CONSTRAINT [Parcel_receivedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [collectedAt] DATETIME2,
    [collectedBy] NVARCHAR(1000) NOT NULL CONSTRAINT [Parcel_collectedBy_df] DEFAULT '',
    [collectedById] NVARCHAR(1000),
    [receivedById] NVARCHAR(1000) NOT NULL,
    [deletedAt] DATETIME2,
    [deletedById] NVARCHAR(1000),
    CONSTRAINT [Parcel_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Parcel_refCode_key] UNIQUE NONCLUSTERED ([refCode])
);

-- CreateTable
CREATE TABLE [dbo].[DigestLog] (
    [day] NVARCHAR(1000) NOT NULL,
    [sentAt] DATETIME2 NOT NULL CONSTRAINT [DigestLog_sentAt_df] DEFAULT CURRENT_TIMESTAMP,
    [count] INT NOT NULL,
    CONSTRAINT [DigestLog_pkey] PRIMARY KEY CLUSTERED ([day])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Parcel_deletedAt_receivedAt_idx] ON [dbo].[Parcel]([deletedAt], [receivedAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Parcel_project_idx] ON [dbo].[Parcel]([project]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Parcel_receivedById_receivedAt_idx] ON [dbo].[Parcel]([receivedById], [receivedAt]);

-- AddForeignKey
ALTER TABLE [dbo].[Parcel] ADD CONSTRAINT [Parcel_receivedById_fkey] FOREIGN KEY ([receivedById]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Parcel] ADD CONSTRAINT [Parcel_deletedById_fkey] FOREIGN KEY ([deletedById]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH

