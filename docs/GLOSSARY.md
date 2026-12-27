# Chinese wording

Traditional Chinese in standard written style, using racing terms heard in Hong Kong. Nothing is colloquial Cantonese. To change a term, edit `src/client/text.js`, run `scripts/font-zh.sh`, then `npm run verify`.

| English | Chinese | Note |
|---|---|---|
| Happy Valley | 跑馬地 | |
| Leader / Stalker / Closer | 領放 / 跟前 / 後上 | Running styles |
| Drive / Press / Settle / Rein in | 全力 / 加速 / 留力 / 收韁 | The effort slider |
| Stamina | 體力 | |
| Heart | 鬥心 | Fills when the horse is happy |
| Whip | 揮鞭 | 剩 3 次 for "3 left" |
| Sprint point | 衝刺 | Also on the trackside sign |
| And they're off! | 開閘！ | |
| Boxed in! | 被困住了！ | |
| I want shelter | 想躲在馬群後 | |
| Create / Join / Ride alone | 開新賽事 / 加入賽事 / 單人比賽 | |
| Host | 房主 | |
| Runners | 出賽馬匹 | |

Version 2 (suggested; keep them unless they do not fit the screen):

| English | Chinese | Note |
|---|---|---|
| Happy Valley 1200 m / 1650 m | 跑馬地 1200 米 / 1650 米 | Courses |
| Sha Tin 1600 m / 1000 m straight | 沙田 1600 米 / 1000 米直路 | |
| Normal / Expert | 普通 / 專家 | Modes |
| For everyone. Your horse helps you. | 適合所有人，馬匹會給你提示 | |
| Real gate odds. Every mistake costs. | 檔位優劣如真實賽事，失誤代價更大 | |
| Single race / Cup of 3 / Cup of 5 | 單場賽事 / 三場盃賽 / 五場盃賽 | |
| Fixed order / Random order | 固定賽程 / 隨機賽程 | |
| Happy Valley Cup / Cup final | 跑馬地盃 / 跑馬地盃決賽 | |
| Race 2 of 3 | 第二場，共三場 | |
| Points / The final counts double | 分數 / 決賽雙倍計分 | |
| Suits this course | 適合此賽道 | |
| Gate: inside / middle / outside | 檔位：內檔 / 中檔 / 外檔 | |
| Pick your horse | 選擇馬匹 | |
| Big Heart! / Heart ready! / Let's go! | 鬥心旺盛！ / 鬥心就緒！ / 出發！ | At the sprint point |
| Photo! | 影相！ | As said in Hong Kong racing |
| Photo for 1st / 2nd / 3rd | 影相定第一 / 影相定第二 / 影相定第三 | |
| Day / Night | 日間 / 夜間 | When a race is run |
| Nose / Short head / Head / Neck / Half length | 鼻位 / 短馬頭位 / 馬頭位 / 頸位 / 半個馬位 | Margins |
| Standings / Podium | 積分榜 / 頒獎台 | |
| Champion / Second / Third | 冠軍 / 亞軍 / 季軍 | |
| Sound on / off | 音效：開 / 關 | |
| This browser can't show 3D | 此瀏覽器無法顯示 3D 畫面 | |
| Course shapes © OpenStreetMap contributors | 賽道形狀 © OpenStreetMap 貢獻者 | Small print |

## What the horse says

Keys come from `next/coach.js`. For `tuck` and `round`, side -1 is towards the rail (**right**) and 1 is away from it (**left**).

| Key | English | Chinese |
|---|---|---|
| `job.leader` | Get me to the front early, then settle. | 早段帶我搶到前面，然後留力。 |
| `job.stalker` | Keep me 3rd to 5th, just behind the leaders. | 讓我排第三至第五，緊跟領放馬。 |
| `job.closer` | Tuck me in behind the others, and wait. | 讓我躲在馬群後面，等待時機。 |
| `valley1200` | Short home straight: be close by the last bend. | 終點直路較短：最後一彎前就要靠近。 |
| `valley1650` | There's a dip in the back straight: roll down, push up. | 對面直路先落後上：落坡順勢，上坡加把勁。 |
| `shatin1600` | Long home straight: there's time, so wait. | 終點直路很長：時間充裕，沉住氣。 |
| `shatin1000` | Straight all the way: find a clear path. | 全程直路：找一條暢通的路。 |
| `save` | Let's save some for the sprint | 留點力給衝刺吧 |
| `breathe` | Settle for a bit | 先留力，喘口氣 |
| `steady` | That's it. Settle here | 就這樣，在這裏留力 |
| `moveUp` (Leader) | Let's get to the front | 上前領放吧 |
| `moveUp` (others) | Move up a little | 跟上一點 |
| `dropBack` | Let one or two go by | 讓一兩匹馬先過 |
| `tuck` | Tuck in behind, to the left / right | 向左 / 向右靠，躲到馬後面 |
| `up` | Uphill: give me a push! | 上坡了，加把勁！ |
| `down` | Downhill: let me roll | 落坡了，讓我順勢跑 |
| `good` | Lovely, right here! | 這位置真舒服！ |
| `drive` | Now! Drive! | 就是現在，全力衝！ |
| `hold` | Press, and wait a moment | 先加速，再等一等 |
| `round` | There's room on the left / right! | 左邊 / 右邊有空位！ |
| `whip` | Now the whip! | 揮鞭！ |
| `keepWhip` | Keep the whip for the orange sign | 過了橙色牌才揮鞭 |
| `home` | Nearly home. Stay with me! | 快到終點了，撐住！ |

The report after the race. First the best moment, then *Heart at the sprint: 62* (衝刺時的鬥心：62), then one thing to try.

| Key | English | Chinese |
|---|---|---|
| `passed` | You passed 3 horses in the home straight! | 你在終點直路追過了 3 匹馬！ |
| `spot` | Your horse was in its favourite spot for 62% of the run-up. | 衝刺前，你的馬有 62% 的時間跑在最喜歡的位置。 |
| `bigHeart` | You reached the sprint with a big Heart. | 你帶着旺盛的鬥心進入衝刺。 |
| `led` | You led the field! | 你曾經帶領全場！ |
| `hills` | You rode the hill just right. | 上落坡處理得恰到好處。 |
| `clean` | A clean ride from start to finish. | 全程走位乾淨利落。 |
| `together` | You and your horse got home together. | 你和愛駒一起跑完全程。 |
| `sit.leader` | Next time, try staying in the first two. | 下次試試保持在頭兩位。 |
| `sit.stalker` | Next time, try sitting 3rd to 5th. | 下次試試排在第三至第五。 |
| `sit.closer` | Next time, try tucking in behind other horses. | 下次試試躲在馬群後面。 |
| `later` | Next time, try Drive a little later. | 下次試試遲一點才出全力。 |
| `sooner` | Next time, try Drive a little sooner. | 下次試試早一點出全力。 |
| `useWhip` | Next time, try the whip after the orange sign. | 下次過了橙色牌，試試揮鞭。 |
| `tryHills` | Next time, push uphill and ease down. | 下次試試上坡加把勁，落坡留力。 |
| `tryStyle` | Next time, try another style. | 下次試試另一種跑法。 |

Version 3: jackets, spectators and the caller. What the caller *says* is not here: it is spoken Cantonese, in `src/client/tv/calls.js`.

| English | Chinese |
|---|---|
| Ride / Watch | 策騎 / 觀戰 |
| Jacket | 彩衣 |
| Cap and pattern | 帽與圖案 |
| Plain / Hoops / Stripes / Sash / Chevron / Spots | 淨色 / 橫間 / 直間 / 斜帶 / 人字 / 圓點 |
| Red / Orange / Yellow / Green / Blue / Purple / Pink / Black / White | 紅 / 橙 / 黃 / 綠 / 藍 / 紫 / 粉紅 / 黑 / 白 |
| Change jacket | 更換彩衣 |
| Join the race | 加入賽事 |
| Start cup | 開始盃賽 |
| Spectator / Watching | 觀眾 / 觀戰中 |
| Who will do best? | 你看好哪一位？ |
| You earn the same points as your runner. | 你選中的騎師得多少分，你就得多少分。 |
| Before each race, pick the runner you think will do best. You earn the same points it does. | 每場賽事前，選出你最看好的騎師。騎師得多少分，你就得多少分。 |
| Choose Ride, and the race can start. | 選擇「策騎」，就可以開始比賽。 |
| Caller | 評述 |
| Cantonese / English / Off | 粵語 / 英語 / 關 |
| To hear the caller, open this page in Microsoft Edge. | 用 Microsoft Edge 開啟此頁，即可聽到評述。 |
| Three quarters of a length / Length / Length and a half / Two lengths | 四分三個馬位 / 一個馬位 / 一個半馬位 / 兩個馬位 |
| My career | 我的騎師生涯 |
| Champion Jockey | 冠軍騎師 |
| Apprentice −10 / Apprentice −7 / Apprentice −5 / Senior jockey / Star jockey | 見習騎師 −10 / 見習騎師 −7 / 見習騎師 −5 / 正式騎師 / 星級騎師 |
| Diamonds / Quarters / Stars / The gold jacket | 菱形 / 四格 / 星星 / 金色彩衣 |
| races / wins / in the first three | 場次 / 頭馬 / 上名率 |
| Trophies | 獎座 |
| Won a cup / First win / Won by a nose / Came from behind | 盃賽冠軍 / 首場頭馬 / 鼻位險勝 / 後來居上 |
| Win with all three types / Win in Expert / Win a cup of five | 三種馬都跑出頭馬 / 專家模式頭馬 / 五場盃賽冠軍 |
| You ride from the front / You ride with patience / You ride close to the pace | 你喜歡領放 / 你騎得有耐性 / 你貼近前列 |
| Against the family | 與家人對賽 |
| New trophy / Your career / Wear it / Not now | 新獎座 / 騎師生涯 / 穿上 / 稍後 |
| Ride with someone to earn your first points. | 與其他騎師同場出賽，就可以賺取第一分。 |

Horses: 晨星, 翡翠燈籠, 銅壺, 夜渡輪, 幸運梅, 銀鑊, 海港薄霧, 紅封包, 翠竹飛馬, 紙鳶, 龍舟, 炮仗.
