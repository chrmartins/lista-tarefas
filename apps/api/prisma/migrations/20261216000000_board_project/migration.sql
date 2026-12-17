-- AlterTable
-- O DEFAULT só preenche o quadro que já existe (vira "Meu quadro"); depois é removido.
ALTER TABLE "Board" ADD COLUMN "name" VARCHAR(50) NOT NULL DEFAULT 'Meu quadro',
ADD COLUMN "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "Board" ALTER COLUMN "name" DROP DEFAULT;
