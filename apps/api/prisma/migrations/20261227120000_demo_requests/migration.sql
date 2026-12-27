-- CreateTable
CREATE TABLE "demo_requests" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "phone" VARCHAR(16) NOT NULL,
    "business_name" VARCHAR(120) NOT NULL,
    "industry" VARCHAR(20) NOT NULL,
    "city" VARCHAR(80),
    "slot" VARCHAR(12) NOT NULL,
    "note" VARCHAR(500),
    "source" VARCHAR(60),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "demo_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "demo_requests_created_at_idx" ON "demo_requests"("created_at");

-- CreateIndex
CREATE INDEX "demo_requests_phone_idx" ON "demo_requests"("phone");
