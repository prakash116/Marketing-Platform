-- CreateTable
CREATE TABLE "creator_trainings" (
    "id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "institute" VARCHAR(80) NOT NULL,
    "year" INTEGER NOT NULL,
    "credential_url" VARCHAR(500),
    "certificate_media_id" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "creator_trainings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "creator_trainings_creator_id_order_idx" ON "creator_trainings"("creator_id", "order");

-- CreateIndex
CREATE INDEX "creator_trainings_certificate_media_id_idx" ON "creator_trainings"("certificate_media_id");

-- AddForeignKey
ALTER TABLE "creator_trainings" ADD CONSTRAINT "creator_trainings_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "creator_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_trainings" ADD CONSTRAINT "creator_trainings_certificate_media_id_fkey" FOREIGN KEY ("certificate_media_id") REFERENCES "media_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
