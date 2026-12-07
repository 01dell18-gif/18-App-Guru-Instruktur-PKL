-- CreateTable
CREATE TABLE "Teacher" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "nip" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "schoolName" TEXT NOT NULL DEFAULT 'SMK Negeri 1 Nusantara',
    "schoolAddress" TEXT NOT NULL DEFAULT 'Jl. Pendidikan No. 1',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Student" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nis" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "className" TEXT NOT NULL,
    "concentration" TEXT NOT NULL,
    "programKeahlian" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Student_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DudiPartner" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "teacherId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "instructorName" TEXT NOT NULL,
    "instructorContact" TEXT NOT NULL DEFAULT '',
    "concentration" TEXT NOT NULL DEFAULT '',
    "accessToken" TEXT NOT NULL,
    "pinCode" TEXT NOT NULL,
    "failedPinAttempts" INTEGER NOT NULL DEFAULT 0,
    "pinLockedUntil" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DudiPartner_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Placement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "dudiId" TEXT NOT NULL,
    "jobTitle" TEXT NOT NULL DEFAULT '',
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "rotationOrder" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Placement_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Placement_dudiId_fkey" FOREIGN KEY ("dudiId") REFERENCES "DudiPartner" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AssessmentConfig" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "teacherId" TEXT NOT NULL,
    "minPassingScore" REAL NOT NULL DEFAULT 70,
    "predicateMode" TEXT NOT NULL DEFAULT 'KOMPETEN_BK',
    "aggregationMode" TEXT NOT NULL DEFAULT 'AVERAGE',
    "roundingMode" TEXT NOT NULL DEFAULT 'ONE_DECIMAL',
    "academicYear" TEXT NOT NULL DEFAULT '2025/2026',
    "cityName" TEXT NOT NULL DEFAULT 'Jakarta',
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AssessmentConfig_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LearningObjective" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "teacherId" TEXT NOT NULL,
    "dudiId" TEXT,
    "templateGroup" TEXT,
    "concentration" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "assessorRole" TEXT NOT NULL,
    "defaultFollowUp" TEXT,
    "weight" REAL NOT NULL DEFAULT 1,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "LearningObjective_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "Teacher" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LearningObjective_dudiId_fkey" FOREIGN KEY ("dudiId") REFERENCES "DudiPartner" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Indicator" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "learningObjectiveId" TEXT NOT NULL,
    "category" TEXT,
    "description" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Indicator_learningObjectiveId_fkey" FOREIGN KEY ("learningObjectiveId") REFERENCES "LearningObjective" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Assessment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "placementId" TEXT,
    "learningObjectiveId" TEXT NOT NULL,
    "taskNumber" INTEGER NOT NULL DEFAULT 1,
    "assessedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "score" REAL NOT NULL,
    "predicate" TEXT NOT NULL,
    "notes" TEXT,
    "followUpRecommendation" TEXT,
    "assessedByRole" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Assessment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Assessment_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "Placement" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Assessment_learningObjectiveId_fkey" FOREIGN KEY ("learningObjectiveId") REFERENCES "LearningObjective" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AssessmentDetail" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "assessmentId" TEXT NOT NULL,
    "indicatorId" TEXT NOT NULL,
    "value" INTEGER NOT NULL,
    "note" TEXT,
    CONSTRAINT "AssessmentDetail_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "Assessment" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AssessmentDetail_indicatorId_fkey" FOREIGN KEY ("indicatorId") REFERENCES "Indicator" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AttendanceAndFinalNote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "sickDays" INTEGER NOT NULL DEFAULT 0,
    "permitDays" INTEGER NOT NULL DEFAULT 0,
    "absentDays" INTEGER NOT NULL DEFAULT 0,
    "teacherFinalNote" TEXT,
    "instructorFinalNote" TEXT,
    "customDescriptionsJson" TEXT,
    "finalizedAt" DATETIME,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AttendanceAndFinalNote_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Teacher_email_key" ON "Teacher"("email");

-- CreateIndex
CREATE INDEX "Student_teacherId_idx" ON "Student"("teacherId");

-- CreateIndex
CREATE UNIQUE INDEX "Student_teacherId_nis_key" ON "Student"("teacherId", "nis");

-- CreateIndex
CREATE UNIQUE INDEX "DudiPartner_accessToken_key" ON "DudiPartner"("accessToken");

-- CreateIndex
CREATE INDEX "DudiPartner_teacherId_idx" ON "DudiPartner"("teacherId");

-- CreateIndex
CREATE INDEX "Placement_studentId_idx" ON "Placement"("studentId");

-- CreateIndex
CREATE INDEX "Placement_dudiId_idx" ON "Placement"("dudiId");

-- CreateIndex
CREATE UNIQUE INDEX "AssessmentConfig_teacherId_key" ON "AssessmentConfig"("teacherId");

-- CreateIndex
CREATE INDEX "LearningObjective_teacherId_idx" ON "LearningObjective"("teacherId");

-- CreateIndex
CREATE INDEX "LearningObjective_dudiId_idx" ON "LearningObjective"("dudiId");

-- CreateIndex
CREATE INDEX "LearningObjective_assessorRole_idx" ON "LearningObjective"("assessorRole");

-- CreateIndex
CREATE INDEX "Indicator_learningObjectiveId_idx" ON "Indicator"("learningObjectiveId");

-- CreateIndex
CREATE INDEX "Assessment_studentId_idx" ON "Assessment"("studentId");

-- CreateIndex
CREATE INDEX "Assessment_placementId_idx" ON "Assessment"("placementId");

-- CreateIndex
CREATE INDEX "Assessment_learningObjectiveId_idx" ON "Assessment"("learningObjectiveId");

-- CreateIndex
CREATE UNIQUE INDEX "Assessment_placementId_learningObjectiveId_taskNumber_key" ON "Assessment"("placementId", "learningObjectiveId", "taskNumber");

-- CreateIndex
CREATE INDEX "AssessmentDetail_assessmentId_idx" ON "AssessmentDetail"("assessmentId");

-- CreateIndex
CREATE INDEX "AssessmentDetail_indicatorId_idx" ON "AssessmentDetail"("indicatorId");

-- CreateIndex
CREATE UNIQUE INDEX "AssessmentDetail_assessmentId_indicatorId_key" ON "AssessmentDetail"("assessmentId", "indicatorId");

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceAndFinalNote_studentId_key" ON "AttendanceAndFinalNote"("studentId");
