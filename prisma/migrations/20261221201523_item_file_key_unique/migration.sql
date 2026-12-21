/*
  Warnings:

  - A unique constraint covering the columns `[fileKey]` on the table `items` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "items_fileKey_key" ON "items"("fileKey");
