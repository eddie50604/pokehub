PokeHub 對戰模組 MVP — 6 天衝刺計畫 v2
期間：2026/6/12（今天）～ 6/17（Pokémon Champions 手機版上線日）
角色分工：Eddie = 產品擁有者/驗收；Claude Code = 工程實作
本文件為完整自含的開發 brief（取代 v1），最後一節有 Claude Code 啟動指令

v1 → v2 變更摘要
主客群定案：Pokémon Champions 手機版新玩家（6/17 上線潮）；SV 降為相容模式
移除懸浮視窗（含 /mini 與原生殼，整段移入 Backlog 存檔）
核心功能改為四項（產品擁有者指定）：隊伍建構、6×6 選出表、確殺計算器、寶可夢圖像
速度線、PokePaste 導入、四語 i18n、圖鑑 lite 全部移為彈性項/v0.2
新增 Champions 數值系統支援與「假設特性/假設 Mega」機制（本版招牌設計）

0. TL;DR
手機優先的網頁工具，對應 Champions 對戰的兩個關鍵時刻：
選出階段（看到對方 6 隻時）：30 秒內輸入對方陣容 → 6×6 屬性倍率表，一眼看出誰能打誰、誰被誰打，含「假設特性」「假設 Mega」修正鈕
對戰中：點任一格下鑽到傷害計算器，輸入對方剩餘血量%與猜測的能力點 → 確殺判定
無後端、localStorage、靜態部署，6/17 開服前上線。

1. 市場前提（已查證）
SV 排位 2026/4/1 起為最終賽季（Reg I 凍結至服務終止）
Champions 4/8 上線（免費、對戰特化、Mega 為核心機制）；手機版 6/17 上線
Champions 賽制：備 6 隻，單打選 3、雙打選 4，選出時可見對方完整 6 隻
環境為 Mega 主導（Mega 噴 Y/X、Mega 袋獸、Mega 長耳兔、Mega 耿鬼…）
中文系 Champions 工具幾乎空窗；日文網頁工具已存在（game8/GameWith 有計算機）
選出畫面的資訊限制：只能看到對方 6 隻的「種類與型態」；招式、特性、道具、能力點全部不可見，遊戲也沒有任何 API。所以「讀取對方隊伍」＝使用者手動快速輸入 6 個種類（UX 目標 < 30 秒），未知資訊用「假設」機制補。

2. Champions 數值系統（與引擎驗證結果）
官方規格：
個體值廢除（固定 31）、等級固定 50
努力值 → 能力點：總額 66、單項上限 32，公開可見，1 點 = 實數值 +1
公式：HP =（種族×2＋31＋點×2）×50÷100＋60；其他 ={（種族×2＋31＋點×2）×50÷100＋5}×性格（0.9/1.0/1.1）
訓練可自由重配能力點、更換特性與招式（在該種類合法池內）
例外：Pokémon HOME 遠征個體繼承舊作努力值

容器實測結論（@smogon/calc 最新版）：
換算層：IV=31、Lv=50、EV = min(能力點×8, 252)
→ 與官方公式逐點一致（0/16/31/32 點與 HP 全部 ✅，含 32 點邊界）
→ 傷害引擎零改動，只需 UI 轉換函式

// Champions 模式 → @smogon/calc 輸入（已實測等價）
const champToCalc = (pts, nature) => ({
  level: 50,
  nature,
  ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
  evs: Object.fromEntries(
    Object.entries(pts).map(([k, p]) => [k, Math.min((p ?? 0) * 8, 252)])
  ),
});

UI 規則：Champions 模式（預設）不顯示 IV 與等級，能力點用 0–32 步進器＋66 總額條；「傳統模式」開關供 HOME 遠征個體與 SV 使用（完整 EV/IV/太晶輸入）。

3. 四大功能規格

3.1 功能①：隊伍建構
我的隊伍（可多隊）：每隻 = 種類 → Mega 型態（若有）→ 性格 → 能力點分配（總額條即時顯示剩餘）→ 特性（只列該種類合法池，來自 dex.species.get(x).abilities）→ 4 招（自由選，變化招以灰色「變化」標籤標示）→ 道具
搜尋選擇器支援繁中/英/日名稱（資料層 names.json）
localStorage 持久化；隊伍可複製、改名
對手隊伍：獨立的「快速輸入」流程，只填 6 個種類（＋型態），可儲存為「遇過的隊伍」供回顧

3.2 功能②：6×6 選出表（本產品招牌）
矩陣：列＝我方 6 隻、欄＝對方 6 隻（皆顯示小圖示＋名字）
格子語義：我方該隻的「攻擊招式」（自動排除 category === 'Status'）對該對手防禦屬性的最佳倍率
配色：×4 深紅、×2 紅、×1 白、×½ 淺灰、×¼ 深灰、×0 黑（色弱安全：同時保留文字）
點格展開：該配對的 4 招逐招倍率清單，附「進入傷害細算 →」按鈕
我方未填招式的格子顯示「未設定招式」並可一鍵跳轉隊伍建構

倍率引擎（已實測）：
import { Dex } from '@pkmn/dex';
const dex = Dex.forGen(9);
// damageTaken 代碼：0=×1, 1=×2, 2=×0.5, 3=×0（實測確認）
const CODE = [1, 2, 0.5, 0];
const effectiveness = (atkType, defTypes) =>
  defTypes.reduce((m, t) => m * CODE[dex.types.get(t).damageTaken[atkType]], 1);
// 複合驗證：火/飛 受 岩 = ×4 ✅

假設機制：
假設特性鈕：對手每隻取合法特性池 ∩「倍率修正特性表」→ 自動在該欄頭下方長出切換鈕（例：青銅鐘池為 {漂浮, 耐熱, 重金屬} → 自動長出「漂浮?」「耐熱?」兩鈕）。切換後整欄倍率即時重算
唯一特性自動套用：若該種類只有一個特性（如洗洛托姆＝漂浮），直接套用、不長鈕
假設 Mega 鈕：對手中可 Mega 的種類自動長「Mega?」切換 → 屬性與特性連動更新
我方端修正自動套用：膽量/心眼、破格系

3.3 功能③：確殺計算器
入口：6×6 格子下鑽（自動帶入雙方）或獨立頁
對方輸入：剩餘血量%滑桿（0–100，預設 100）→ 引擎參數 originalCurHP；能力點猜測預設檔；HOME 遠征個體切「傳統模式」
場地基本項：天氣、雙牆、能力等級 ±6
輸出：傷害區間%＋kochance() 確殺文字＋完整計算式（desc()）
驗收基準：與 calc.pokemonshowdown.com 逐組一致

3.4 功能④：寶可夢圖像
6×6 表頭、隊伍列表：@pkmn/img 的 Icons.getPokemon(name)（Showdown 盒子小圖示）
編輯頁/詳情大圖：PokeAPI sprites repo sprites/pokemon/other/home/{id}.png（HOME 風 3D 渲染圖）
列表絕不用大圖（流量與排版）。

4. 技術棧
Vite + React 18 + TypeScript ＋ Tailwind ＋ zustand
部署：Cloudflare Pages（git push 自動部署）
@smogon/calc 傷害/確殺引擎；@pkmn/dex 屬性相剋/種族值/特性池/招式分類；@pkmn/data 備用；@pkmn/img 小圖示；@pkmn/sets PokePaste 解析（彈性項）

5. 資料

5.1 四語名稱管線（不在 runtime 打 PokeAPI）
PokeAPI GitHub CSV 含官方 zh-hant/zh-hans/ja/en。Showdown ↔ PokeAPI 以 toID() 正規化後幾乎全等。
scripts/build-names.mjs 產生 src/data/names.json。
查名：names.species[toID(showdownName)]?.['zh-Hant'] ?? showdownName；搜尋對四語做 includes。

5.2 倍率修正特性表
// 防禦端（對手可能持有 → 自動長假設鈕）
DEF_ABILITY_MODS = {
  levitate: { Ground: 0 }, flashfire: { Fire: 0 }, waterabsorb: { Water: 0 },
  stormdrain: { Water: 0 }, voltabsorb: { Electric: 0 }, lightningrod: { Electric: 0 },
  motordrive: { Electric: 0 }, sapsipper: { Grass: 0 }, eartheater: { Ground: 0 },
  wellbakedbody: { Fire: 0 }, dryskin: { Water: 0, Fire: 1.25 },
  thickfat: { Fire: 0.5, Ice: 0.5 }, heatproof: { Fire: 0.5 }, waterbubble: { Fire: 0.5 },
  purifyingsalt: { Ghost: 0.5 }, fluffy: { Fire: 2 },
};
// 廣域型：wonderguard 非克制全 ×0；filter/solidrock/prismarmor 被克制 ×0.75
// 攻擊端：scrappy/mindseye 一般&格鬥可命中幽靈；moldbreaker 系無視防禦特性

6. 逐日計畫
Day 1 — 環境＋資料＋骨架：腳手架、Cloudflare Pages、套件、build-names、引擎單測、隊伍建構頁骨架
Day 2 — 功能① 隊伍建構完成
Day 3 — 功能② 6×6 選出表
Day 4 — 功能③ 確殺計算器
Day 5 — 功能④ 圖像＋打磨；晚間凍結部署候選版
Day 6 — QA＋上線

7. 風險
對手輸入太慢：搜尋即選、最近使用列
修正特性表遺漏：視為 bug 即時補
進度落後砍序：Day 5 彈性項 → HOME 渲染大圖 → 假設 Mega 鈕。四功能主幹不可砍

8. v0.2 Backlog
速度線、72 格傷害矩陣、PokePaste 導入匯出、四語 UI 全量 i18n、圖鑑 lite、對戰紀錄、懸浮視窗、Capacitor 打包、帳號雲端同步。

9. Claude Code 啟動指令（Day 1）
1. Vite + React + TS + Tailwind（pnpm），裝 @smogon/calc @pkmn/dex @pkmn/data @pkmn/sets @pkmn/img zustand
2. scripts/build-names.mjs，驗證 species > 1000
3. src/engine/：champToCalc、effectiveness + DEF_ABILITY_MODS，單元測試重現實測值
4. 隊伍建構頁骨架：四語可搜的種類選擇器，選入後顯示種族值
5. git init、首次提交、Cloudflare Pages 部署步驟
