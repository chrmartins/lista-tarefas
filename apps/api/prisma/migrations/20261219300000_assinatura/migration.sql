-- AlterTable
ALTER TABLE "User" ADD COLUMN     "assinaturaAte" TIMESTAMPTZ(3),
ADD COLUMN     "assinaturaCancelada" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "assinaturaId" TEXT,
ADD COLUMN     "assinaturaStatus" TEXT,
ADD COLUMN     "isento" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "stripeCustomerId" TEXT;

-- CreateTable
CREATE TABLE "StripeEvent" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StripeEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_stripeCustomerId_key" ON "User"("stripeCustomerId");

