-- AlterTable
ALTER TABLE "users" ADD COLUMN     "stripeCancelAt" TIMESTAMP(3),
ADD COLUMN     "stripeSubscriptionStatus" TEXT;
