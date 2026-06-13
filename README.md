# PokeHub · 對戰模組 (Battle Module)

手機優先的 Pokémon Champions 對戰輔助工具。MVP 四大功能：隊伍建構、6×6 選出表、確殺計算器、寶可夢圖像。

規格來源：[`pokehub_battle_plan_v2.md`](./pokehub_battle_plan_v2.md)（唯一規格）。

## 技術棧

Vite + React 19 + TypeScript + Tailwind v4 + zustand。引擎：`@smogon/calc`（傷害/確殺）、`@pkmn/dex`（屬性相剋/種族值/特性池）、`@pkmn/img`（圖示）。

## 開發

```bash
pnpm install
pnpm dev          # 開發伺服器 http://localhost:5173
pnpm test         # 引擎單元測試 (vitest)
pnpm build        # tsc -b && vite build → dist/
pnpm build:names  # 重新產生 src/data/names.json（四語名稱，來自 PokeAPI）
```

> 需 Node ≥ 20。pnpm 透過 corepack 啟用：`corepack prepare pnpm@9.15.9 --activate`。

## 目錄

```
scripts/build-names.mjs   四語名稱管線（PokeAPI CSV → names.json）
src/data/names.json       產生的四語名稱表（已提交，部署免連網）
src/engine/
  champions.ts            Champions 能力點 → @smogon/calc 換算
  effectiveness.ts        屬性倍率引擎 + 防禦特性修正表 (DEF_ABILITY_MODS)
  calc.ts                 傷害/確殺包裝 (originalCurHP 殘血)
  names.ts                四語查名與搜尋
  pkmn.ts                 dex 種族值/圖示輔助
  engine.test.ts          重現 brief 實測值的單元測試
src/components/            UI 元件
src/App.tsx               隊伍建構頁
```

## Day 1 驗證

`pnpm test`（10 passed）重現 brief 實測值：
- 烈咬陸鯊 Atk 點 0/16/31/32 →（固執）165/182/199/200
- 火/飛 受 岩 = ×4；青銅鐘特性池 = Levitate/Heatproof/Heavy Metal
- 滿血 guaranteed 2HKO → 殘血 50% 變 guaranteed OHKO（originalCurHP）

## 授權與免責

非營利、教育用途。寶可夢圖像取自社群慣例圖源（Pokémon Showdown / PokeAPI），
版權歸 The Pokémon Company / Nintendo / Game Freak。本工具與官方無關。
