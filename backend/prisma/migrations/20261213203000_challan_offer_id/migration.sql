ALTER TABLE "Challan"
ADD COLUMN "offerId" TEXT;

CREATE INDEX "Challan_offerId_idx" ON "Challan"("offerId");
