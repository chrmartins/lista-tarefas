-- AlterTable
ALTER TABLE "Board" ADD COLUMN "userId" INTEGER;

-- AlterTable
ALTER TABLE "Note" ADD COLUMN "userId" INTEGER;

-- Quem já tinha conta antes desta migração: recados e projetos passam à mais antiga.
-- Sem conta nenhuma, ficam sem dono até o primeiro cadastro.
UPDATE "Board" SET "userId" = (SELECT "id" FROM "User" ORDER BY "createdAt", "id" LIMIT 1);
UPDATE "Note" SET "userId" = (SELECT "id" FROM "User" ORDER BY "createdAt", "id" LIMIT 1);

-- CreateIndex
CREATE INDEX "Board_userId_idx" ON "Board"("userId");

-- CreateIndex
CREATE INDEX "Note_userId_position_idx" ON "Note"("userId", "position");

-- AddForeignKey
ALTER TABLE "Board" ADD CONSTRAINT "Board_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
