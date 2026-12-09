-- CreateTable
CREATE TABLE "business_verification_requests" (
    "id" TEXT NOT NULL,
    "business_id" TEXT NOT NULL,
    "proof_media_ids" TEXT[],
    "note" TEXT,
    "status" "verification_request_status" NOT NULL DEFAULT 'PENDING',
    "reviewed_by_id" TEXT,
    "review_reason" TEXT,
    "reviewed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "business_verification_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "business_verification_requests_business_id_status_idx" ON "business_verification_requests"("business_id", "status");

-- CreateIndex
CREATE INDEX "business_verification_requests_status_idx" ON "business_verification_requests"("status");

-- CreateIndex
CREATE INDEX "business_verification_requests_reviewed_by_id_idx" ON "business_verification_requests"("reviewed_by_id");

-- AddForeignKey
ALTER TABLE "business_verification_requests" ADD CONSTRAINT "business_verification_requests_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "business_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "business_verification_requests" ADD CONSTRAINT "business_verification_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

