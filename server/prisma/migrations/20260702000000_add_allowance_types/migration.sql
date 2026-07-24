-- CreateTable
CREATE TABLE "allowance_types" (
    "id" SERIAL NOT NULL,
    "tenant_id" INTEGER NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "is_taxable" BOOLEAN NOT NULL DEFAULT true,
    "is_percentage" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_by" INTEGER,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "allowance_types_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "allowance_types_tenant_id_idx" ON "allowance_types"("tenant_id");

-- AddForeignKey
ALTER TABLE "allowance_types" ADD CONSTRAINT "allowance_types_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
