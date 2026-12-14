-- DropIndex

-- CreateTable
CREATE TABLE "job_views" (
    "id" TEXT NOT NULL,
    "job_id" TEXT NOT NULL,
    "viewer_hash" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_views_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "job_views_job_id_idx" ON "job_views"("job_id");

-- CreateIndex
CREATE UNIQUE INDEX "job_views_job_id_viewer_hash_day_key" ON "job_views"("job_id", "viewer_hash", "day");

-- AddForeignKey
ALTER TABLE "job_views" ADD CONSTRAINT "job_views_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

