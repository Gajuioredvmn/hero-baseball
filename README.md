# 英雄棒球大戰（殺人棒球）

東方眾神對上西方眾神的超能力棒球手機遊戲。東方神將隊（孫悟空、須佐之男、哪吒、九尾狐……）對上西方神祇隊（宙斯、海克力士、索爾、雅典娜……），兩隊共 24 位英雄，每個人都有自己的打擊或投球姿勢、跑步、慶祝、沮喪和上場動作，自己的表情與台詞，還有專屬氣場、必殺技和被動能力。每個必殺技都是一段自己的小劇場，場上也看得到效果。觸身球、強襲球、衝撞和必殺技都會造成傷害，體力歸零就被擊倒退場，場上能打的人少於 6 人直接輸掉比賽。

比賽中會遇到宿敵對決、覺醒、關鍵時刻和天候異變（暴雨、雷雨、強風、濃霧、大雪、魚雨），還有實況字幕、飛身撲接、沒收全壘打、必殺技特寫，全壘打繞場慶祝，以及 24 位英雄各自的應援曲（觀眾合唱、歌詞同步）。球場上隨時會出怪事，共四十多種：野狗叼球（搶輸了就咬屁股）、牛群載走野手、湖中女神問你掉的是金球還是銀球、食人花、天上伸下來的蒼蠅拍、球孵出小雞、神轎出巡、壘包長腳逃走、替身術、全壘打打到停電、投手的媽媽來電、觸身球引發大亂鬥……都會真的影響比賽。

**線上玩：** https://gajuioredvmn.github.io/hero-baseball/

## 操作

- **打擊**：球進本壘板那一刻按下螢幕。打中時畫面變慢、出現力氣條；手指按住往左右滑決定打向左外野或右外野，往上滑打高飛球、往下滑打滾地球，放開手指那一刻決定力氣。
- **投球**：先選球種，再從螢幕下方往上畫出球路，放開手指的位置就是進壘點；也可以直接按住球種往上畫，一筆完成。球會照畫的形狀跑，能彎多少看球種和投手的變化能力；球速看投手能力和球種。
- **必殺技**：必殺槽集滿後點「必殺」，照著符號畫一筆就能發動。
- **守備**：野手會自己追球；接到球時點畫面上的壘包決定傳哪一壘。
- **跑壘**：點「衝！」或「退回」指揮跑者；投手出手前點右下角小鑽石上的壘包可以盜壘。
- 暫停選單可以切換畫質、音效和音樂。

## 開發

```
python3 build.py src/main.js dist/index.html   # 把 src/ 串成單一檔案
cp dist/index.html index.html                   # 根目錄的 index.html 就是 GitHub Pages 上線的版本
```

- `src/*.js` 依 `build.py` 裡的 `ORDER` 串接成一個 IIFE；`src/head.html`、`src/body.html`、`src/style.css` 是頁面骨架與樣式。
- 自製 WebGL2 繪圖（卡通描邊的 3D 角色與球場；角色與武器模型以 Meshy 製作），不依賴外部函式庫；音效是 Web Audio 即時合成。
- `src/crowd.js`、`src/stands.js` 是觀眾、看台與場外景色；`src/show.js` 是繞場等演出；`src/gags.js`、`src/gags2.js` 是球場怪事與大雪、魚雨；`src/props.js`、`src/props2.js` 是道具與頭上戴的東西。
- `src/specials.js` 是 24 個必殺技的小劇場，`src/specialfx.js` 是必殺技在場上的效果；`src/stage.js` 是漫畫背景、地面記號和臉部特寫小格。
- `src/moves.js` 是每位英雄的跑步、待機、勝利、沮喪、上場與傳球動作；`src/mood.js` 是每位英雄的表情與台詞；`src/face.js` 把表情即時畫到臉上（`src/facedata.js` 是五官位置，由 `tools_model/face_fit.py` 量出來）。
- `src/speed.js` 是球本身和速度感（拉長的球、彗星尾、集中線、追球鏡頭）；`src/emotes.js` 是頭上的漫畫符號、眼淚和三種終場小劇場；`src/mesh.js` 裡的 `clearWeapon` 讓武器不穿過身體。
- `src/fonts.css` 是由 `tools_font/subset.py` 從 Potta One 與 Chiron GoRound TC（皆為 SIL OFL 授權）取出遊戲用到的字；改了畫面文字後要重跑一次。
- `tools_audio/` 是配樂、應援曲與觀眾聲的作曲和合成程式（Python：numpy、scipy、pyworld、pypinyin、espeakng-loader，外加 ffmpeg）：依序執行 `music.py`、`cheers.py 0 1`、`crowd.py`、`pack.py`，產生 `src/sounds.js`。
- `test/` 是開發用的測試腳本：Playwright 截圖、模擬玩家操作的機器人、無頭的電腦對打模擬（檢查平衡）。

純原創美術與音效；字型採 SIL Open Font License。
