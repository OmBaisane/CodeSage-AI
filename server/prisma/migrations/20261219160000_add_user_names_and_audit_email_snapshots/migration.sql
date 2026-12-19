ALTER TABLE "User"
ADD COLUMN "name" VARCHAR(100);

ALTER TABLE "AuditLog"
ADD COLUMN "actorEmail" VARCHAR(254),
ADD COLUMN "targetUserEmail" VARCHAR(254);

UPDATE "AuditLog" AS audit
SET "actorEmail" = users.email
FROM "User" AS users
WHERE audit."actorId" = users.id;

UPDATE "AuditLog" AS audit
SET "targetUserEmail" = users.email
FROM "User" AS users
WHERE audit."targetUserId" = users.id;
