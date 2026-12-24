-- CreateTable
CREATE TABLE "OAuthLinkTicket" (
    "id" TEXT NOT NULL,
    "ticketHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OAuthLinkTicket_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OAuthLinkTicket_ticketHash_key" ON "OAuthLinkTicket"("ticketHash");

-- CreateIndex
CREATE INDEX "OAuthLinkTicket_userId_idx" ON "OAuthLinkTicket"("userId");

-- CreateIndex
CREATE INDEX "OAuthLinkTicket_expiresAt_idx" ON "OAuthLinkTicket"("expiresAt");

-- AddForeignKey
ALTER TABLE "OAuthLinkTicket" ADD CONSTRAINT "OAuthLinkTicket_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
