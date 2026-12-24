# 線上對戰的測試

先 `npm i peer`（在這個資料夾裡，連線伺服器要用），`pip install playwright pillow`，並用環境變數 `CHROME` 指到 Chrome；都是對 `dist/index.html` 測，要先 `python3 build.py`，再把 `snd/`、`vendor/` 連到 `dist/` 裡。

| 檔案 | 做什麼 |
|---|---|
| `two.py 場數 球場 局數 [trace]` | 兩個機器人各在一個頁面對打整場，每一步都比對兩邊的亂數、球和狀態；加 `trace` 會指出是哪一行先不一樣。兩邊開打前先各自玩過不同的東西 |
| `engines.py 秒數 球場,球場 局數` | 一邊是 Chrome、一邊是 WebKit（iPhone 的瀏覽器引擎），確認算出來的比賽一樣。需要 `webkit2gtk-driver` 和 `xvfb` |
| `hands.py 輸出圖 秒數 球場 390x780 [每幾秒一次牆頂對決]` | 兩邊都用真的點擊和拖曳玩，拼成一張圖 |
| `smooth.py 延遲ms 抖動ms 掉包率 秒數` | 時間走得順不順：各階段的速度、停頓次數 |
| `reload.py`、`heal.py` | 玩到一半重新整理頁面、故意把兩邊弄得不一樣，看能不能接回來 |
| `flow.py 輸出圖` | 從下戰帖、選球場、排名單、打完、再來一場、斷線到離開，走一遍 |
| `pair.py`、`slow_line.js`、`bot.js`、`room_mock.js` … | 上面共用的：開兩個頁面、模擬很慢的網路、機器人、模擬 Claude 頁面的房間 |
