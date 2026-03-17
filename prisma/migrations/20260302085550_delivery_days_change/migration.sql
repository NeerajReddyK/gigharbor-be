/*
  Warnings:

  - You are about to drop the column `delivery_type` on the `Services` table. All the data in the column will be lost.
  - Added the required column `delivery_days` to the `Services` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Services" DROP COLUMN "delivery_type",
ADD COLUMN     "delivery_days" INTEGER NOT NULL;
