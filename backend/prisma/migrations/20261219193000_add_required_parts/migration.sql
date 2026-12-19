CREATE TABLE "RequiredPart" (
    "id" SERIAL NOT NULL,
    "projectId" TEXT NOT NULL,
    "partName" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RequiredPart_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "RequiredPart_projectId_status_idx"
    ON "RequiredPart"("projectId", "status");

ALTER TABLE "RequiredPart"
    ADD CONSTRAINT "RequiredPart_projectId_fkey"
    FOREIGN KEY ("projectId")
    REFERENCES "Project"("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE;
