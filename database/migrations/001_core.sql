CREATE TABLE dbo.Players(
 id uniqueidentifier PRIMARY KEY, nickname nvarchar(32) NOT NULL,
 settings nvarchar(max) NULL CHECK(ISJSON(settings)=1), rating int NOT NULL DEFAULT 1000,
 kills int NOT NULL DEFAULT 0, deaths int NOT NULL DEFAULT 0,
 assists int NOT NULL DEFAULT 0, headshots int NOT NULL DEFAULT 0);
CREATE TABLE dbo.Identities(
 provider nvarchar(24), subjectId nvarchar(128), player uniqueidentifier NOT NULL REFERENCES dbo.Players,
 PRIMARY KEY(provider,subjectId));
CREATE TABLE dbo.Matches(
 id uniqueidentifier PRIMARY KEY, arena nvarchar(32) NOT NULL, mode nvarchar(24) NOT NULL,
 endedAt datetimeoffset(3) NOT NULL, winner nvarchar(64) NOT NULL, red int NOT NULL, blue int NOT NULL);
CREATE TABLE dbo.Results(
 matchId uniqueidentifier REFERENCES dbo.Matches, player uniqueidentifier REFERENCES dbo.Players,
 team int NOT NULL, kills int NOT NULL, deaths int NOT NULL, assists int NOT NULL, headshots int NOT NULL,
 PRIMARY KEY(matchId,player));
CREATE INDEX IX_Results_player ON dbo.Results(player);
CREATE TABLE dbo.WeaponStats(
 player uniqueidentifier REFERENCES dbo.Players, weapon int, kills int NOT NULL, PRIMARY KEY(player,weapon));
CREATE TABLE dbo.Bans(
 id bigint IDENTITY PRIMARY KEY, player uniqueidentifier NOT NULL REFERENCES dbo.Players,
 reason nvarchar(256) NOT NULL, expires datetimeoffset);
CREATE TABLE dbo.AdminAudit(
 id bigint IDENTITY PRIMARY KEY, actor nvarchar(128) NOT NULL, action nvarchar(256) NOT NULL,
 loggedAt datetimeoffset NOT NULL DEFAULT SYSDATETIMEOFFSET());
