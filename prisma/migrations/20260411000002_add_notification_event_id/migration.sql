ALTER TABLE "notifications" ADD COLUMN "eventId" VARCHAR(255);
CREATE UNIQUE INDEX "notifications_eventId_key" ON "notifications"("eventId");
