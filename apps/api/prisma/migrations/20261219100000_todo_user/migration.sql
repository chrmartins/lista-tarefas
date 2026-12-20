-- AlterTable
ALTER TABLE "Todo" ADD COLUMN "userId" INTEGER;

-- Quem já tinha conta antes desta migração: as tarefas passam à mais antiga.
-- Sem conta nenhuma, ficam sem dono até o primeiro cadastro.
UPDATE "Todo" SET "userId" = (SELECT "id" FROM "User" ORDER BY "createdAt", "id" LIMIT 1);

-- CreateIndex
CREATE INDEX "Todo_userId_plannedDate_idx" ON "Todo"("userId", "plannedDate");

-- AddForeignKey
ALTER TABLE "Todo" ADD CONSTRAINT "Todo_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
