-- Rename the Concierge role to Logistics.

-- Change the column default (SQLite needs the table rebuilt for this).
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'LOGISTICS',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_User" ("id", "name", "email", "passwordHash", "role", "active", "createdAt", "updatedAt")
SELECT "id", "name", "email", "passwordHash", "role", "active", "createdAt", "updatedAt" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
PRAGMA foreign_keys=ON;

-- Move existing accounts to the new role name.
UPDATE "User" SET "role" = 'LOGISTICS' WHERE "role" = 'CONCIERGE';
