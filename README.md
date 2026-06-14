# PokeHub · 對戰模組 (Battle Module)

手機優先的 Pokémon Champions 對戰輔助工具。MVP 四大功能全部完成：

1. **隊伍建構** — 四語搜尋、Mega 型態、性格、Champions 能力點（0–32／66 總額，即時真實數值）、合法特性池、4 招、道具、多隊 CRUD、傳統（EV/IV/太晶）模式。
2. **6×6 選出表** — 對手快速輸入＋最近使用列，屬性倍率矩陣（依規格配色＋文字），假設特性鈕（自動生成）、唯一特性自動套用、假設 Mega 鈕，點格展開逐招並下鑽傷害計算。
3. **確殺計算器** — 雙 Panel，剩餘血量% 滑桿（originalCurHP）、能力點預設、場地（天氣/場地/雙牆/能力等級）、`kochance`／區間／`desc` 輸出；由選出表自動帶入雙方。
4. **寶可夢圖像** — 列表用 `@pkmn/img` 盒子圖示，編輯／詳情用 PokeAPI HOME 渲染圖。

規格來源：[`pokehub_battle_plan_v2.md`](./pokehub_battle_plan_v2.md)（唯一規格）。後續規劃見 [`BACKLOG.md`](./BACKLOG.md)。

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
  champions.ts            Champions 能力點 → @smogon/calc 換算、真實數值
  effectiveness.ts        屬性倍率引擎 + 防禦特性修正表 (DEF_ABILITY_MODS)
  calc.ts                 傷害/確殺包裝（originalCurHP 殘血、場地、傳統模式）
  presets.ts              守方能力點預設（依招式物理/特殊）
  names.ts                四語查名與搜尋
  pkmn.ts                 dex 種族值/圖示/型態/招式輔助
  engine.test.ts          重現 brief 實測值 + 假設機制單元測試
  calc-cases.test.ts      10 組 Showdown 對照回歸測試
src/components/            UI 元件（隊伍/矩陣/計算器/圖像）
src/App.tsx               頁籤外殼（隊伍建構 / 6×6 選出表 / 確殺計算）
src/store.ts              zustand 狀態（隊伍、對手、計算器；localStorage）
```

## 驗證

`pnpm test`（32 passed）：
- Champions 數值：烈咬陸鯊 Atk 點 0/16/31/32 →（固執）165/182/199/200
- 倍率：火/飛 受 岩 = ×4；假設特性（青銅鐘 飄浮/耐熱）、唯一特性（洛托姆 飄浮）、破格、膽量、假設 Mega 連動
- 確殺：滿血 2HKO → 殘血 50% OHKO（originalCurHP）；反射壁、能力等級、Mega
- 10 組 Showdown 對照回歸（`@smogon/calc` 即 pokemonshowdown.com 計算核心）

## 授權與免責

非營利、教育用途。寶可夢圖像取自社群慣例圖源（Pokémon Showdown / PokeAPI），
版權歸 The Pokémon Company / Nintendo / Game Freak。本工具與官方無關。
