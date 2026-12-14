-- CreateTable
CREATE TABLE "StudentTaskSubmission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "learningObjectiveId" TEXT,
    "taskType" TEXT NOT NULL,
    "taskNumber" INTEGER NOT NULL DEFAULT 1,
    "title" TEXT NOT NULL,
    "workDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payloadJson" TEXT NOT NULL,
    "evidenceUrl" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "reviewerNote" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StudentTaskSubmission_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StudentTaskSubmission_learningObjectiveId_fkey" FOREIGN KEY ("learningObjectiveId") REFERENCES "LearningObjective" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "StudentTaskSubmission_studentId_taskType_idx" ON "StudentTaskSubmission"("studentId", "taskType");

-- CreateIndex
CREATE INDEX "StudentTaskSubmission_learningObjectiveId_idx" ON "StudentTaskSubmission"("learningObjectiveId");
