-- CreateTable
CREATE TABLE "MasterStudent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nis" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "className" TEXT NOT NULL,
    "programKeahlian" TEXT NOT NULL,
    "concentration" TEXT NOT NULL,
    "phone" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "assignedTeacherId" TEXT,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MasterStudent_assignedTeacherId_fkey" FOREIGN KEY ("assignedTeacherId") REFERENCES "Teacher" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MasterTeacher" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "nip" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL DEFAULT '',
    "department" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "linkedTeacherId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MasterTeacher_linkedTeacherId_fkey" FOREIGN KEY ("linkedTeacherId") REFERENCES "Teacher" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MasterDudi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "instructorName" TEXT NOT NULL,
    "instructorContact" TEXT NOT NULL DEFAULT '',
    "concentration" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "MasterDudiAssignment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "masterDudiId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MasterDudiAssignment_masterDudiId_fkey" FOREIGN KEY ("masterDudiId") REFERENCES "MasterDudi" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MasterDudiAssignment_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "MasterStudent_nis_key" ON "MasterStudent"("nis");

-- CreateIndex
CREATE INDEX "MasterStudent_assignedTeacherId_idx" ON "MasterStudent"("assignedTeacherId");

-- CreateIndex
CREATE INDEX "MasterStudent_className_idx" ON "MasterStudent"("className");

-- CreateIndex
CREATE INDEX "MasterStudent_concentration_idx" ON "MasterStudent"("concentration");

-- CreateIndex
CREATE UNIQUE INDEX "MasterTeacher_email_key" ON "MasterTeacher"("email");

-- CreateIndex
CREATE UNIQUE INDEX "MasterTeacher_linkedTeacherId_key" ON "MasterTeacher"("linkedTeacherId");

-- CreateIndex
CREATE UNIQUE INDEX "MasterDudi_nameKey_key" ON "MasterDudi"("nameKey");

-- CreateIndex
CREATE INDEX "MasterDudi_concentration_idx" ON "MasterDudi"("concentration");

-- CreateIndex
CREATE INDEX "MasterDudiAssignment_teacherId_idx" ON "MasterDudiAssignment"("teacherId");

-- CreateIndex
CREATE UNIQUE INDEX "MasterDudiAssignment_masterDudiId_teacherId_key" ON "MasterDudiAssignment"("masterDudiId", "teacherId");
