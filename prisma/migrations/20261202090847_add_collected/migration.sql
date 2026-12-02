-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Parcel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "refCode" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "sender" TEXT NOT NULL,
    "courier" TEXT NOT NULL DEFAULT '',
    "trackingNumber" TEXT NOT NULL DEFAULT '',
    "recipient" TEXT NOT NULL,
    "project" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "photoFile" TEXT NOT NULL,
    "photoMime" TEXT NOT NULL,
    "receivedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "collectedAt" DATETIME,
    "collectedBy" TEXT NOT NULL DEFAULT '',
    "collectedById" TEXT,
    "receivedById" TEXT NOT NULL,
    "deletedAt" DATETIME,
    "deletedById" TEXT,
    CONSTRAINT "Parcel_receivedById_fkey" FOREIGN KEY ("receivedById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Parcel_deletedById_fkey" FOREIGN KEY ("deletedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Parcel" ("courier", "deletedAt", "deletedById", "id", "itemName", "notes", "photoFile", "photoMime", "project", "quantity", "receivedAt", "receivedById", "recipient", "refCode", "sender", "trackingNumber") SELECT "courier", "deletedAt", "deletedById", "id", "itemName", "notes", "photoFile", "photoMime", "project", "quantity", "receivedAt", "receivedById", "recipient", "refCode", "sender", "trackingNumber" FROM "Parcel";
DROP TABLE "Parcel";
ALTER TABLE "new_Parcel" RENAME TO "Parcel";
CREATE UNIQUE INDEX "Parcel_refCode_key" ON "Parcel"("refCode");
CREATE INDEX "Parcel_deletedAt_receivedAt_idx" ON "Parcel"("deletedAt", "receivedAt");
CREATE INDEX "Parcel_project_idx" ON "Parcel"("project");
CREATE INDEX "Parcel_receivedById_receivedAt_idx" ON "Parcel"("receivedById", "receivedAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
