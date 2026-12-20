SET XACT_ABORT ON;
BEGIN TRANSACTION;
DECLARE @match uniqueidentifier=JSON_VALUE(@payload,'$.id');
IF NOT EXISTS (SELECT 1 FROM dbo.Matches WITH (UPDLOCK,HOLDLOCK) WHERE id=@match)
BEGIN
 INSERT dbo.Matches(id,arena,mode,endedAt,winner,red,blue)
 SELECT id,arena,mode,endedAt,winner,red,blue FROM OPENJSON(@payload)
 WITH(id uniqueidentifier,arena nvarchar(32),mode nvarchar(24),endedAt datetimeoffset(3),winner nvarchar(64),red int,blue int);
 SELECT * INTO #scores FROM OPENJSON(@payload,'$.players') WITH(
 id uniqueidentifier, nickname nvarchar(32),team int,kills int,deaths int,assists int,headshots int,weapons nvarchar(max) AS JSON);
 INSERT dbo.Players(id,nickname)
 SELECT id,nickname FROM #scores s WHERE NOT EXISTS (SELECT 1 FROM dbo.Players WITH(UPDLOCK,HOLDLOCK) WHERE id=s.id);
 INSERT dbo.Results SELECT @match,id,team,kills,deaths,assists,headshots FROM #scores;
 UPDATE p SET nickname=s.nickname,kills=p.kills+s.kills,deaths=p.deaths+s.deaths,
 assists=p.assists+s.assists,headshots=p.headshots+s.headshots,rating=p.rating+s.kills-s.deaths
 FROM dbo.Players p JOIN #scores s ON p.id=s.id;
 SELECT s.id player,CONVERT(int,j.[key]) weapon,CONVERT(int,j.value) kills INTO #stats
 FROM #scores s CROSS APPLY OPENJSON(s.weapons) j;
 INSERT dbo.WeaponStats SELECT player,weapon,0 FROM #stats s
 WHERE NOT EXISTS (SELECT 1 FROM dbo.WeaponStats WITH(UPDLOCK,HOLDLOCK) WHERE player=s.player AND weapon=s.weapon);
 UPDATE w SET kills=w.kills+s.kills FROM dbo.WeaponStats w JOIN #stats s ON w.player=s.player AND w.weapon=s.weapon;
END;
COMMIT;
