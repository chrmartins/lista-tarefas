-- CreateEnum
CREATE TYPE "NoteColor" AS ENUM ('amarelo', 'rosa', 'menta', 'ceu', 'pessego');

-- CreateTable
CREATE TABLE "Note" (
    "id" SERIAL NOT NULL,
    "text" VARCHAR(280) NOT NULL,
    "color" "NoteColor" NOT NULL DEFAULT 'amarelo',
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "width" DOUBLE PRECISION NOT NULL,
    "height" DOUBLE PRECISION NOT NULL,
    "z" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Note_position_idx" ON "Note"("position");
