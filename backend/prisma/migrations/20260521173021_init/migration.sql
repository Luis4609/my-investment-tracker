-- CreateTable
CREATE TABLE "RulesConfig" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "assetConcentrationLimit" REAL NOT NULL DEFAULT 20.0,
    "sectorConcentrationLimit" REAL NOT NULL DEFAULT 40.0,
    "debtToEquityLimit" REAL NOT NULL DEFAULT 1.5,
    "minMarginOfSafetyForBuy" REAL NOT NULL DEFAULT 20.0,
    "maxMarginOfSafetyForSell" REAL NOT NULL DEFAULT -20.0,
    "qualityWeightsRoe" REAL NOT NULL DEFAULT 25.0,
    "qualityWeightsFcfMargin" REAL NOT NULL DEFAULT 25.0,
    "qualityWeightsDebtToEquity" REAL NOT NULL DEFAULT 25.0,
    "qualityWeightsGrossMargin" REAL NOT NULL DEFAULT 25.0,
    "qualityThresholdsRoe" TEXT NOT NULL DEFAULT '[[25, 1.0], [15, 0.8], [10, 0.6], [5, 0.4]]',
    "qualityThresholdsFcf" TEXT NOT NULL DEFAULT '[[20, 1.0], [12, 0.8], [8, 0.6], [4, 0.4]]',
    "qualityThresholdsDebt" TEXT NOT NULL DEFAULT '[[0.4, 1.0], [0.8, 0.8], [1.2, 0.6], [2.0, 0.4]]',
    "qualityThresholdsGross" TEXT NOT NULL DEFAULT '[[60, 1.0], [40, 0.8], [25, 0.6], [15, 0.4]]',
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Position" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ticker" TEXT NOT NULL,
    "shares" REAL NOT NULL,
    "avgPrice" REAL NOT NULL,
    "broker" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Transaction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ticker" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "shares" REAL NOT NULL,
    "price" REAL NOT NULL,
    "date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "broker" TEXT NOT NULL,
    "notes" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "Position_ticker_key" ON "Position"("ticker");
