-- AlterTable
ALTER TABLE "public_holidays" ADD COLUMN     "group_id" INTEGER;

-- AddForeignKey
ALTER TABLE "public_holidays" ADD CONSTRAINT "public_holidays_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "employee_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;
