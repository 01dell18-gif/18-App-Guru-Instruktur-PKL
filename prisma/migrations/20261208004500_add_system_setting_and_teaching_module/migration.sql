-- CreateTable
CREATE TABLE "SystemSetting" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "TeachingModule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "teacherId" TEXT NOT NULL,
    "dudiId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "programKeahlian" TEXT NOT NULL,
    "concentration" TEXT NOT NULL,
    "phase" TEXT NOT NULL DEFAULT 'F',
    "classSemester" TEXT NOT NULL DEFAULT 'XII / 1–2',
    "duration" TEXT NOT NULL DEFAULT 'Disesuaikan dengan kondisi pekerjaan',
    "sourceMode" TEXT NOT NULL DEFAULT 'TEMPLATE',
    "aiModelUsed" TEXT,
    "objectiveIdsJson" TEXT NOT NULL DEFAULT '[]',
    "contentJson" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "TeachingModule_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TeachingModule_dudiId_fkey" FOREIGN KEY ("dudiId") REFERENCES "DudiPartner" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "TeachingModule_teacherId_idx" ON "TeachingModule"("teacherId");

-- CreateIndex
CREATE INDEX "TeachingModule_dudiId_idx" ON "TeachingModule"("dudiId");
