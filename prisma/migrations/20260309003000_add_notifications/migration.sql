-- CreateTable
CREATE TABLE "notifications" (
  "uuid" TEXT NOT NULL,
  "type" VARCHAR(100) NOT NULL,
  "title" VARCHAR(180) NOT NULL,
  "message" TEXT NOT NULL,
  "payload" JSON,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "readAt" TIMESTAMP(3),
  "userUuid" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "notifications_pkey" PRIMARY KEY ("uuid")
);

-- CreateIndex
CREATE INDEX "notifications_userUuid_createdAt_idx" ON "notifications" ("userUuid", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "notifications_type_createdAt_idx" ON "notifications" ("type", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "notifications"
ADD CONSTRAINT "notifications_userUuid_fkey"
FOREIGN KEY ("userUuid") REFERENCES "users"("uuid")
ON DELETE SET NULL ON UPDATE CASCADE;
