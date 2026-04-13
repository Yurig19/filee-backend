-- CreateTable
CREATE TABLE "refreshTokens" (
    "uuid" TEXT NOT NULL,
    "userUuid" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refreshTokens_pkey" PRIMARY KEY ("uuid")
);

-- CreateIndex
CREATE INDEX "refreshTokens_userUuid_idx" ON "refreshTokens"("userUuid");

-- CreateIndex
CREATE INDEX "refreshTokens_expiresAt_idx" ON "refreshTokens"("expiresAt");

-- AddForeignKey
ALTER TABLE "refreshTokens" ADD CONSTRAINT "refreshTokens_userUuid_fkey" FOREIGN KEY ("userUuid") REFERENCES "users"("uuid") ON DELETE CASCADE ON UPDATE CASCADE;
