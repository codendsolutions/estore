-- CreateTable
CREATE TABLE "InventoryConfig" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "apiKey" TEXT NOT NULL,
    "webhookUrl" TEXT NOT NULL,
    "softwareName" TEXT NOT NULL,
    "autoSyncEnabled" BOOLEAN NOT NULL DEFAULT true,
    "lastSyncTime" TIMESTAMP(3),

    CONSTRAINT "InventoryConfig_pkey" PRIMARY KEY ("id")
);
