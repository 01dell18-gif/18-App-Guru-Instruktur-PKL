-- AlterTable: Teacher (profile username, phone, avatar, digital signature)
ALTER TABLE "Teacher" ADD COLUMN "username" TEXT;
ALTER TABLE "Teacher" ADD COLUMN "phone" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Teacher" ADD COLUMN "avatarUrl" TEXT;
ALTER TABLE "Teacher" ADD COLUMN "signatureUrl" TEXT;

-- AlterTable: DudiPartner (instructor digital signature)
ALTER TABLE "DudiPartner" ADD COLUMN "instructorSignatureUrl" TEXT;

-- AlterTable: Student (encrypted 6-digit student portal PIN & lockout)
ALTER TABLE "Student" ADD COLUMN "portalPin" TEXT;
ALTER TABLE "Student" ADD COLUMN "portalPinVersion" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Student" ADD COLUMN "failedPortalPinAttempts" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Student" ADD COLUMN "portalPinLockedUntil" DATETIME;

-- CreateTable: StudentLogbook
CREATE TABLE "StudentLogbook" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "entryDate" DATETIME NOT NULL,
    "activityTitle" TEXT NOT NULL,
    "activityDetail" TEXT NOT NULL,
    "reflection" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StudentLogbook_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Teacher_username_key" ON "Teacher"("username");

-- CreateIndex
CREATE INDEX "StudentLogbook_studentId_entryDate_idx" ON "StudentLogbook"("studentId", "entryDate");
