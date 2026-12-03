-- CreateEnum
CREATE TYPE "service_category" AS ENUM ('CLEANING', 'PEST_CONTROL', 'PIGEON_CONTROL');

-- CreateTable
CREATE TABLE "cities" (
    "id" UUID NOT NULL,
    "name_ar" VARCHAR(60) NOT NULL,
    "name_en" VARCHAR(60) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "cities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "services" (
    "id" UUID NOT NULL,
    "category" "service_category" NOT NULL,
    "slug" VARCHAR(60) NOT NULL,
    "name_ar" VARCHAR(100) NOT NULL,
    "name_en" VARCHAR(100) NOT NULL,
    "description_ar" TEXT NOT NULL,
    "description_en" TEXT NOT NULL,
    "icon" VARCHAR(40),
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_options" (
    "id" UUID NOT NULL,
    "service_id" UUID NOT NULL,
    "label_ar" VARCHAR(100) NOT NULL,
    "label_en" VARCHAR(100) NOT NULL,
    "price_halalas" INTEGER,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "service_options_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "cities_name_ar_key" ON "cities"("name_ar");

-- CreateIndex
CREATE UNIQUE INDEX "cities_name_en_key" ON "cities"("name_en");

-- CreateIndex
CREATE UNIQUE INDEX "services_slug_key" ON "services"("slug");

-- CreateIndex
CREATE INDEX "services_category_sort_order_idx" ON "services"("category", "sort_order");

-- CreateIndex
CREATE INDEX "service_options_service_id_sort_order_idx" ON "service_options"("service_id", "sort_order");

-- AddForeignKey
ALTER TABLE "service_options" ADD CONSTRAINT "service_options_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Hand-written (Prisma has no CHECK): no negative prices. NULL = priced after inspection (BR-07).
ALTER TABLE "service_options"
  ADD CONSTRAINT "service_options_price_non_negative" CHECK ("price_halalas" IS NULL OR "price_halalas" >= 0);
