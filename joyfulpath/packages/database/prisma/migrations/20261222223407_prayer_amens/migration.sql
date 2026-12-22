-- CreateTable
CREATE TABLE "prayer_amens" (
    "id" TEXT NOT NULL,
    "prayer_request_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prayer_amens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "prayer_amens_prayer_request_id_user_id_key" ON "prayer_amens"("prayer_request_id", "user_id");

-- AddForeignKey
ALTER TABLE "prayer_amens" ADD CONSTRAINT "prayer_amens_prayer_request_id_fkey" FOREIGN KEY ("prayer_request_id") REFERENCES "prayer_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prayer_amens" ADD CONSTRAINT "prayer_amens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
