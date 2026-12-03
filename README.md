# 聖誕與四季住宿數據觀測

東京與紐約 2023–2025 互動分析網頁，獨立於完整研究繳交包部署。

## 部署

GitHub Pages 使用 `main` 分支根目錄 `/`。正式網站：

https://nasir-vm.github.io/christmas/

純靜態 HTML、CSS、JavaScript，不需要 Node 建置、API key 或後端。
資源採相對路徑，支援 `/christmas/` 子路徑。

## 內容

- 城市／年份切換、聖誕與四季分析、價位與房型、行政區地圖。
- 互動圖表、故事導覽、瀏覽器本機 CSV 匯出。
- 圖表所需彙總資料與公開來源／雜湊核對。

本倉庫僅含網頁及必要彙總資料，不包含 Notebook、報告、資料庫或完整逐筆評論。
大型原始資料留在完整研究專案，不影響網頁圖表與 CSV 匯出。
網頁保留原有研究署名與資料口徑。

## 本機預覽

```sh
python3 -m http.server 18888 --bind 127.0.0.1
```

開啟 http://127.0.0.1:18888/ 。

發布與維護：Nasir Lin（GitHub：nasircy）。
資料來源：Inside Airbnb；評論發布不代表入住，刊登價格不代表成交價。
