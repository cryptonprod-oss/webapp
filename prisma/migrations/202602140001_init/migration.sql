-- CreateEnum
CREATE TYPE "CategoryKey" AS ENUM ('SILVER', 'GOLD', 'PLATINUM', 'ALL_IN', 'PRIVATE');
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PAID', 'CANCELED');
CREATE TYPE "PaymentProvider" AS ENUM ('TELEGRAM', 'MOCK');

CREATE TABLE "User" (
  "id" TEXT PRIMARY KEY,
  "telegramId" BIGINT UNIQUE NOT NULL,
  "username" TEXT,
  "firstName" TEXT,
  "lastName" TEXT,
  "languageCode" TEXT,
  "isAuthorized" BOOLEAN NOT NULL DEFAULT false,
  "firstSeenAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastSeenAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "startPayload" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Category" (
  "id" TEXT PRIMARY KEY,
  "key" "CategoryKey" UNIQUE NOT NULL,
  "title" TEXT NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Tariff" (
  "id" TEXT PRIMARY KEY,
  "categoryId" TEXT NOT NULL REFERENCES "Category"("id"),
  "title" TEXT NOT NULL,
  "shortDesc" TEXT NOT NULL,
  "longDesc" TEXT NOT NULL,
  "priceKopecks" INTEGER NOT NULL,
  "lifetime" BOOLEAN NOT NULL DEFAULT true,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "channelIds" TEXT[] NOT NULL,
  "coverMediaId" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Media" (
  "id" TEXT PRIMARY KEY,
  "tariffId" TEXT NOT NULL REFERENCES "Tariff"("id") ON DELETE CASCADE,
  "url" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE "Tariff" ADD CONSTRAINT "Tariff_coverMediaId_fkey" FOREIGN KEY ("coverMediaId") REFERENCES "Media"("id") ON DELETE SET NULL;

CREATE TABLE "View" (
  "id" TEXT PRIMARY KEY,
  "tariffId" TEXT NOT NULL REFERENCES "Tariff"("id") ON DELETE CASCADE,
  "userId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "fingerprint" TEXT,
  "viewedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "unique_user_view" ON "View"("tariffId", "userId");
CREATE INDEX "View_tariffId_viewedAt_idx" ON "View"("tariffId", "viewedAt");

CREATE TABLE "PromoCode" (
  "id" TEXT PRIMARY KEY,
  "code" TEXT UNIQUE NOT NULL,
  "discountPercent" INTEGER NOT NULL,
  "startsAt" TIMESTAMP,
  "endsAt" TIMESTAMP,
  "activationLimit" INTEGER,
  "minAmount" INTEGER,
  "categoryId" TEXT,
  "tariffIds" TEXT[] NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Order" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id"),
  "tariffId" TEXT NOT NULL REFERENCES "Tariff"("id"),
  "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
  "baseAmount" INTEGER NOT NULL,
  "discountAmount" INTEGER NOT NULL DEFAULT 0,
  "finalAmount" INTEGER NOT NULL,
  "promoCodeId" TEXT REFERENCES "PromoCode"("id"),
  "providerPayload" TEXT UNIQUE NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "paidAt" TIMESTAMP
);
CREATE INDEX "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt");

CREATE TABLE "Payment" (
  "id" TEXT PRIMARY KEY,
  "orderId" TEXT UNIQUE NOT NULL REFERENCES "Order"("id"),
  "provider" "PaymentProvider" NOT NULL,
  "telegramChargeId" TEXT UNIQUE,
  "providerChargeId" TEXT,
  "amount" INTEGER NOT NULL,
  "currency" TEXT NOT NULL,
  "rawUpdate" JSONB NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "AccessGrant" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id"),
  "orderId" TEXT NOT NULL REFERENCES "Order"("id"),
  "tariffId" TEXT NOT NULL REFERENCES "Tariff"("id"),
  "channelId" TEXT NOT NULL,
  "inviteLink" TEXT NOT NULL,
  "expiresAt" TIMESTAMP,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "PromoRedemption" (
  "id" TEXT PRIMARY KEY,
  "promoCodeId" TEXT NOT NULL REFERENCES "PromoCode"("id"),
  "userId" TEXT NOT NULL REFERENCES "User"("id"),
  "orderId" TEXT UNIQUE NOT NULL REFERENCES "Order"("id"),
  "discountValue" INTEGER NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "UtmEvent" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT REFERENCES "User"("id"),
  "type" TEXT NOT NULL,
  "source" TEXT,
  "medium" TEXT,
  "campaign" TEXT,
  "content" TEXT,
  "term" TEXT,
  "payload" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Broadcast" (
  "id" TEXT PRIMARY KEY,
  "createdBy" BIGINT NOT NULL,
  "text" TEXT NOT NULL,
  "mediaType" TEXT,
  "mediaUrl" TEXT,
  "audienceType" TEXT NOT NULL,
  "filterJson" JSONB,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "BroadcastLog" (
  "id" TEXT PRIMARY KEY,
  "broadcastId" TEXT NOT NULL REFERENCES "Broadcast"("id"),
  "userId" TEXT NOT NULL REFERENCES "User"("id"),
  "status" TEXT NOT NULL,
  "error" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
