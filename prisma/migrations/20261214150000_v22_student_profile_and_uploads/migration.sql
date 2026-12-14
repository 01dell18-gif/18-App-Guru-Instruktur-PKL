-- Additive v2.2 migration: student profile & electronic signature + direct upload attachment on deliverables
ALTER TABLE "Student" ADD COLUMN "phone" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Student" ADD COLUMN "email" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Student" ADD COLUMN "avatarUrl" TEXT;
ALTER TABLE "Student" ADD COLUMN "signatureUrl" TEXT;

ALTER TABLE "StudentTaskSubmission" ADD COLUMN "attachmentData" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StudentTaskSubmission" ADD COLUMN "attachmentName" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StudentTaskSubmission" ADD COLUMN "attachmentMime" TEXT NOT NULL DEFAULT '';
