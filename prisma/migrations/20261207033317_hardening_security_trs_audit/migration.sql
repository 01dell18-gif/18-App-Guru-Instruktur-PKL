-- AlterTable
ALTER TABLE "AssessmentConfig" ADD COLUMN "followUpThreshold" REAL;

-- AlterTable
ALTER TABLE "Placement" ADD COLUMN "instructorNote" TEXT;

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "teacherId" TEXT NOT NULL,
    "studentId" TEXT,
    "actorRole" TEXT NOT NULL,
    "actorLabel" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "summary" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_DudiPartner" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "teacherId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "instructorName" TEXT NOT NULL,
    "instructorContact" TEXT NOT NULL DEFAULT '',
    "concentration" TEXT NOT NULL DEFAULT '',
    "accessToken" TEXT NOT NULL,
    "pinCode" TEXT NOT NULL,
    "pinVersion" INTEGER NOT NULL DEFAULT 1,
    "failedPinAttempts" INTEGER NOT NULL DEFAULT 0,
    "pinLockedUntil" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DudiPartner_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_DudiPartner" ("accessToken", "address", "concentration", "createdAt", "failedPinAttempts", "id", "instructorContact", "instructorName", "name", "pinCode", "pinLockedUntil", "teacherId", "updatedAt") SELECT "accessToken", "address", "concentration", "createdAt", "failedPinAttempts", "id", "instructorContact", "instructorName", "name", "pinCode", "pinLockedUntil", "teacherId", "updatedAt" FROM "DudiPartner";
DROP TABLE "DudiPartner";
ALTER TABLE "new_DudiPartner" RENAME TO "DudiPartner";
CREATE UNIQUE INDEX "DudiPartner_accessToken_key" ON "DudiPartner"("accessToken");
CREATE INDEX "DudiPartner_teacherId_idx" ON "DudiPartner"("teacherId");
CREATE TABLE "new_Teacher" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "nip" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "sessionVersion" INTEGER NOT NULL DEFAULT 1,
    "schoolName" TEXT NOT NULL DEFAULT 'SMK Negeri 1 Nusantara',
    "schoolAddress" TEXT NOT NULL DEFAULT 'Jl. Pendidikan No. 1',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Teacher" ("createdAt", "email", "id", "name", "nip", "passwordHash", "schoolAddress", "schoolName", "updatedAt") SELECT "createdAt", "email", "id", "name", "nip", "passwordHash", "schoolAddress", "schoolName", "updatedAt" FROM "Teacher";
DROP TABLE "Teacher";
ALTER TABLE "new_Teacher" RENAME TO "Teacher";
CREATE UNIQUE INDEX "Teacher_email_key" ON "Teacher"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "AuditLog_teacherId_createdAt_idx" ON "AuditLog"("teacherId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_studentId_createdAt_idx" ON "AuditLog"("studentId", "createdAt");
