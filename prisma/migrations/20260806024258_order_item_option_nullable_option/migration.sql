-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_OrderItemOption" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderItemId" TEXT NOT NULL,
    "optionId" TEXT,
    "labelSnapshot" TEXT NOT NULL,
    "priceDeltaCentsSnapshot" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "OrderItemOption_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "OrderItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "OrderItemOption_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "CustomizationOption" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_OrderItemOption" ("id", "labelSnapshot", "optionId", "orderItemId", "priceDeltaCentsSnapshot") SELECT "id", "labelSnapshot", "optionId", "orderItemId", "priceDeltaCentsSnapshot" FROM "OrderItemOption";
DROP TABLE "OrderItemOption";
ALTER TABLE "new_OrderItemOption" RENAME TO "OrderItemOption";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
