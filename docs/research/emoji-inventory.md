# جرد الإيموجي في التصاميم

> القاعدة من صاحب المشروع: «لا تعتمد اي ايموجي في التصاميم ابدا». هذا الجرد هو الخطوة الأولى: وين الإيموجي اللي يشوفه اللاعب الحين، وكم مرة، وبأي لعبة. ما غيّرنا شي في الألعاب للحين.

تاريخ الجرد: 2026-11-28. الملفات: `public/js` و`public/css` و`public/index.html`.

## كيف انحسب

- قرينا كل ملف JS بمحلل (acorn) وأخذنا **النصوص بس** (السلاسل والقوالب)، يعني التعليقات ما انحسبت لأن اللاعب ما يشوفها.
- في CSS شلنا التعليقات وأخذنا الباقي (أغلبه `content:`).
- الإيموجي = أي حرف من نوع `Extended_Pictographic` أو علم، ومعهم ✓ ✗ ✕ ★ لأنها تطلع إيموجي أو شبهها على بعض الجوالات. ©️ و®️ ما انحسبت.
- «المكان» = سطر في ملف. «اللعبة» من أقرب `GAMES.<id>=` (وفي `help.js` من مفتاح القوانين).
- رموز الورق ♠ ♥ ♦ ♣ انحسبت، بس هي نص على وجه الورقة أكثر من كونها إيموجي (انظر الملاحظات).

## الأرقام باختصار

| القسم | المرات | إيموجي مختلف | الأماكن (سطور) | الألعاب |
|---|---|---|---|---|
| **التصميم** (أزرار، حالة، قوانين، صور ثابتة، CSS) | 1136 | 232 | 797 | 174 + شاشات التطبيق |
| صور المحتوى (بنوك صور: ذاكرة، تمثيل، المختلف، العد...) | 1565 | 625 | 313 | 14 |
| المحادثة (مستثناة) | 9 | 5 | 6 | - |
| **المجموع** | 2710 | 693 | 1116 | 175 من 232 مفتاح في `GAMES` |

- شاشات التطبيق نفسها (`core.js` و`net.js` و`style.css`): 56 مرة في 44 سطر، وتطلع في **كل** الألعاب (دورك، البوت يلعب عنك، صاحب الغرفة، الانسحاب، الصوت، الإعدادات...).
- قوانين الألعاب (`help.js`): 34 مرة.
- لو نحسب الشاشة بس (بدون نص القوانين): 174 لعبة فيها إيموجي في تصميمها، و164 لعبة لو شلنا أيقونة المربع.
- أيقونات مربعات الألعاب المبنية على إيموجي (`iconE(...)` و`zIc`): 44 مرة في 36 لعبة. هذي أول شي يشوفه اللاعب في القائمة.
- في CSS (`content:`): 9 أماكن.

## 1. التصميم: مجمّع حسب المعنى

كل صف معنى واحد، ولو له أكثر من إيموجي انجمعوا. العمود الأخير اسم الأيقونة المرسومة اللي بتحل محله (في `public/js/icons.js`، والمعلّمة بـ ✔ موجودة في العينة).

| # | المعنى | الإيموجي | المرات | الألعاب (عدد) | الألعاب | الأماكن (ملف:سطور) | الأيقونة |
|---|---|---|---|---|---|---|---|
| 1 | صح، تم، جواب صحيح | ✓ (88) ✔ (2) ✅ (5) | 95 | 53 | (التطبيق)، *n-guess.js، arena، bara، bingo، c_estim، c_hearts، c_kout، c_scat، c_spades، c_tarneeb، cats، d_beetle، d_foot، d_mex، d_three، g_cycles، hide، hilo، jakaro، k_durak، k_ers، k_snap، k_soli، k_speed، mafia، oldmaid، p_2t1l، p_fake، p_link، p_major، p_mime، p_potato، p_qa، p_story، r_hoops، r_hop، r_jump، react، rps، s_arrow، s_big، s_cword، s_shape، sea، tele، tf، treasure، trivia، u_nono، w_grid، w_long، w_thread، wasla، wires | js/core.js:735<br>js/games/boards.js:138<br>js/games/cards.js:120,479,484<br>js/games/classic.js:326,328,336<br>js/games/combat.js:45<br>js/games/extra.js:70,105<br>js/games/more.js:366<br>js/games/n-cards2.js:204,247,248,342,452,671<br>js/games/n-cards2b.js:367<br>js/games/n-dice2.js:151,507,633,634,658,722<br>js/games/n-guess.js:79,160,164,181<br>js/games/n-hide.js:244,363<br>js/games/n-jakaro-ui.js:203<br>js/games/n-party2.js:271,342,556,567<br>js/games/n-party2b.js:7,43,53,145,217,227,235,298,361<br>js/games/n-pencil2.js:277,278<br>js/games/n-puzzle2.js:101,104<br>js/games/n-speed2.js:40,84,197,262,263<br>js/games/n-speed2b.js:93<br>js/games/n-sport2.js:454<br>js/games/n-sport2b.js:282,348<br>js/games/n-tiles2.js:457,479<br>js/games/n-tiles2b.js:60,131,193,275<br>js/games/n-words2b.js:23,728<br>js/games/party.js:92,93,95,104,107,213<br>js/games/quiz.js:18,30,103,150<br>js/games/social.js:66,226,383<br>js/games/speed.js:30<br>js/games/tele.js:137,149<br>js/games/w-thread.js:22,38,59,64,93,103<br>js/help.js:50<br>css/style.css:820,848 | `check` ✔ |
| 2 | غلط، خطأ، وإغلاق (✕) | ✗ (44) ❌ (9) ✕ (8) | 61 | 38 | (التطبيق)، *n-guess.js، bara، c_estim، c_kout، c_spades، c_tarneeb، cats، d_balut، d_beetle، d_foot، d_mex، g_cycles، g_notakto، hilo، mines، mono، p_fake، p_link، p_who، r_hop، r_pen، react، rps، s_arrow، s_big، s_cword، s_diff، s_letter، s_pop، s_schulte، s_shape، sea، simon، tf، treasure، trivia، u_nono، u_slither، word | js/bots.js:230<br>js/core.js:839,854,861<br>js/games/boards.js:138,178<br>js/games/cards.js:117<br>js/games/extra.js:202<br>js/games/mind.js:67<br>js/games/mono.js:125<br>js/games/n-cards2.js:204,247,248,342,671<br>js/games/n-dice2.js:151,287,640,658,659,722<br>js/games/n-guess.js:71,79<br>js/games/n-party2.js:491,498,556,567<br>js/games/n-party2b.js:235<br>js/games/n-pencil2.js:287,771<br>js/games/n-puzzle2.js:49,104,202,203<br>js/games/n-puzzle2c.js:229<br>js/games/n-speed2.js:84,122,123,197,199,227,261,262,263<br>js/games/n-speed2b.js:18,92,93,118<br>js/games/n-sport2.js:100<br>js/games/n-sport2b.js:349,351<br>js/games/party.js:104,213<br>js/games/quiz.js:18,103<br>js/games/social.js:66<br>js/games/speed.js:14,21,25,30<br>css/style.css:82 | `cross` ✔ |
| 3 | سلسلة، حماس، «ولّعت» | 🔥 (50) | 50 | 26 | baloot، c_konkan، caps، d_21، d_ceelo، farkle، geo، hand، hide، hilo، islam، jakaro، math، nim، p_major، p_mime، prov، r_falcon، sci، sea، simon، tele، tf، trivia، w_miss، z_flags | js/bots.js:229<br>js/games/baloot.js:228<br>js/games/cards.js:105<br>js/games/classic.js:264<br>js/games/extra.js:176,186,205<br>js/games/hand.js:66<br>js/games/mind.js:165,185,186<br>js/games/n-cards2b.js:497<br>js/games/n-dice2.js:463,580,592<br>js/games/n-hide.js:306<br>js/games/n-jakaro-ui.js:194,195,209<br>js/games/n-jakaro.js:14,155,162,163,189<br>js/games/n-party2.js:253<br>js/games/n-party2b.js:297,300,318<br>js/games/n-quiz2.js:18<br>js/games/n-sport2b.js:112,114,129<br>js/games/n-words2.js:509,510,511,512<br>js/games/quiz.js:136<br>js/games/speed.js:237<br>js/games/tele.js:151,166<br>js/help.js:22,44,47,48,49,53,58,66,67,68 | `fire` ✔ |
| 4 | رموز الورق (بستوني، هاص، ديمن، سباتي) | ♠ (16) ♥ (13) ♦ (10) ♣ (8) | 47 | 15 | baloot، c_basra، c_estim، c_hearts، c_kout، c_pres، c_scat، c_shakba، c_spades، c_tarneeb، c_trix، jakaro، k_okey، memory، oldmaid | js/games/baloot.js:14,180<br>js/games/cards.js:5<br>js/games/extra.js:73<br>js/games/n-cards2.js:12,190,282,328,441,463,563,647<br>js/games/n-cards2b.js:77,147,165,351,432<br>js/games/n-jakaro-ui.js:201<br>js/games/n-jakaro.js:22,154<br>js/games/n-tiles2.js:12 | `suit` ✔ |
| 5 | دورك، هدف، تصويب، متأكد | 🎯 (42) | 42 | 19 | (التطبيق)، *n-guess.js، b_halma، close، cups، d_21، d_chi، d_three، hide، k_fives، liar، mafia، num، p_20q، p_who، r_arch، r_darts، s_stop، sea، tapwar، word | js/core.js:705,759<br>js/games/classic.js:335,364,374<br>js/games/combat.js:225,230<br>js/games/dice.js:150<br>js/games/mind.js:68,126,136,139<br>js/games/n-boards2b.js:338<br>js/games/n-dice2.js:209,214,217,493,580<br>js/games/n-guess.js:165,177<br>js/games/n-hide.js:305<br>js/games/n-party2.js:417,430,433,474,489<br>js/games/n-speed2b.js:61<br>js/games/n-sport2.js:191,217,227,229,515<br>js/games/n-tiles2.js:234<br>js/games/party.js:193<br>js/games/social.js:147,189,243<br>js/games/tele.js:216,231,245<br>js/help.js:71<br>css/g-boards.css:80 | `target` ✔ |
| 6 | حجر لوحة ملوّن (أسود، أبيض، أحمر، أزرق...) | ⚫ (10) ⚪ (9) 🔴 (10) 🔵 (8) 🟤 (1) 🟥 (1) 🟦 (1) ⬛ (2) | 42 | 22 | b_alquerq، b_fanoron، b_go، b_hex، b_mahbusa، b_morris3، b_morris9، b_seega، b_tablut، b_xiangqi، g_chomp، g_conn6، g_domin، g_hacken، g_kayles، g_lines، g_notakto، g_sim، g_tower، tavla، u_hito، u_nono | js/games/n-boards2.js:161,206,268,329,392,467<br>js/games/n-boards2b.js:65,152,254,455<br>js/games/n-pencil2.js:87,133,176,511,612,657,704,755,820<br>js/games/n-puzzle2.js:202<br>js/games/n-puzzle2b.js:167<br>js/games/tavla.js:75 | `stone` ✔ |
| 7 | أسهم واتجاهات | ⬇ (7) ⬆ (5) ⬅ (5) ➡ (5) ◀ (5) ▶ (5) ↕ (3) ↔ (3) ↗ (1) | 39 | 13 | (التطبيق)، c4، d_balut، domino، g_domin، g_kings، hilo، k_fives، oldmaid، r_arch، r_bowl، r_pen، tanks، u_maze | js/core.js:427,551<br>js/games/boards.js:39,50<br>js/games/cards.js:106,402<br>js/games/combat.js:120<br>js/games/extra.js:105<br>js/games/n-dice2.js:250<br>js/games/n-pencil2.js:135,414<br>js/games/n-puzzle2.js:349<br>js/games/n-sport2.js:107,308,529,536<br>js/games/n-tiles2.js:256,259<br>js/help.js:5 | `arrow` ✔ |
| 8 | صاحب الغرفة، الملك، الأول | 👑 (27) | 27 | 12 | (التطبيق)، (مسابقات الجمعات)، b_tablut، baloot، c_estim، c_konkan، c_kout، c_pres، c_tarneeb، c_trix، k_ers، mafia، p_most، r_hoops | js/core.js:614,623,707,847,982<br>js/games/baloot.js:209<br>js/games/n-boards2.js:467<br>js/games/n-cards2.js:200,337,545,546,664<br>js/games/n-cards2b.js:417,426,497,531,546<br>js/games/n-party2b.js:97,112<br>js/games/n-sport2.js:502<br>js/games/n-tiles2b.js:128,129<br>js/games/social.js:184,231<br>js/net.js:137<br>css/g-party.css:465 | `crown` ✔ |
| 9 | فلوس، عملة، نقاط ذهب، رهان | 🪙 (16) 💰 (8) 💸 (2) | 26 | 9 | bj، camel، hilo، k_pont، luck، mono، p_auction، r_horse، treasure | js/games/boards.js:106,126<br>js/games/cards.js:107,110,183,190,196<br>js/games/dice.js:279,291,326,336,341<br>js/games/mono.js:41,122,154<br>js/games/n-party2b.js:424,425,445<br>js/games/n-sport2b.js:29,31,41,66<br>js/games/n-tiles2b.js:584,586,592<br>js/help.js:32 | `coin` ✔ |
| 10 | انفجار، ضربة، إصابة | 💥 (24) | 24 | 14 | arena، c31، d_knuck، farkle، g_cycles، jakaro، luck، ludo، mines، num، p_potato، sea، tanks، wires | js/games/boards.js:180<br>js/games/classic.js:364,374<br>js/games/combat.js:27,120<br>js/games/dice.js:340,348<br>js/games/mind.js:134,139,155,254<br>js/games/more.js:341,362<br>js/games/n-dice2.js:375<br>js/games/n-jakaro-ui.js:154<br>js/games/n-jakaro.js:166<br>js/games/n-party2.js:323,339<br>js/games/n-pencil2.js:223<br>js/games/race.js:63<br>js/games/speed.js:223,232<br>css/g-boards.css:102 | `boom` ✔ |
| 11 | فوز، مبروك، احتفال | 🎉 (23) ✨ (1) | 24 | 16 | (التطبيق)، *n-guess.js، bingo، c_basra، c_scat، c_shakba، d_balut، d_bunco، d_foot، hilo، jakaro، k_gin، mafia، p_mime، r_bowl، tele، w_thread، yatzy | js/core.js:404,405<br>js/games/cards.js:119,479,484<br>js/games/dice.js:59<br>js/games/n-cards2b.js:51,129,345<br>js/games/n-dice2.js:268,331,636<br>js/games/n-guess.js:68,82<br>js/games/n-jakaro-ui.js:197<br>js/games/n-party2.js:253<br>js/games/n-sport2.js:280<br>js/games/n-tiles2.js:579,584<br>js/games/social.js:210<br>js/games/tele.js:151<br>js/games/w-thread.js:117 | `party` ✔ |
| 12 | كأس، فائز، ميدالية | 🏆 (21) 🏅 (1) 🥈 (1) | 23 | 16 | (التطبيق)، (مسابقات الجمعات)، c_basra، c_eights، d_bunco، dwars، k_fives، k_okey، k_r500، nim، p_20q، p_2t1l، p_auction، p_link، p_mime، r_hop، r_horse، taqiya | js/core.js:803<br>js/games/combat.js:190<br>js/games/mind.js:165<br>js/games/n-cards2b.js:91,240<br>js/games/n-dice2.js:332,346<br>js/games/n-party2.js:273,430,431,568<br>js/games/n-party2b.js:8,426<br>js/games/n-sport2b.js:41,353<br>js/games/n-taqiya.js:315<br>js/games/n-tiles2.js:134,145,276<br>js/games/n-tiles2b.js:444<br>css/g-party.css:457 | `trophy` ✔ |
| 13 | ستوب، وقف، يد | ✋ (18) 🤚 (1) 🖐 (1) 🤲 (1) | 21 | 13 | cats، d_21، d_balut، d_poker، k_ers، k_pont، k_snap، nim، r_dhow، react، rps، tapwar، taqiya | js/games/combat.js:225,230<br>js/games/mind.js:165<br>js/games/n-dice2.js:250,435,590<br>js/games/n-sport2b.js:234,263<br>js/games/n-taqiya.js:282,319<br>js/games/n-tiles2b.js:34,60,131,538<br>js/games/party.js:79,92<br>js/games/quiz.js:34,56<br>js/games/speed.js:55<br>js/help.js:50 | `hand` ✔ |
| 14 | حياة، قلب، روح (وخسارة روح 💔) | ❤ (13) 💔 (5) 💓 (1) 💚 (1) | 20 | 9 | arena، c_scat، d_mex، hide، n99، p_potato، s_chain، tanks، w_chain | js/games/combat.js:27,102<br>js/games/more.js:482<br>js/games/n-cards2b.js:357,367<br>js/games/n-dice2.js:138,149,159<br>js/games/n-hide.js:287<br>js/games/n-party2.js:338<br>js/games/n-speed2b.js:136,140,150,166<br>js/games/n-words2.js:536,544,554 | `heart` ✔ |
| 15 | نجمة، مفضلة، خانة ذهبية | ★ (10) ⭐ (9) 🌟 (1) | 20 | 10 | (التطبيق)، c_tarneeb، cats، d_balut، g_swallow، hand، jakaro، k_r500، s_cword، u_star، w_hive | js/core.js:38,717,907<br>js/games/hand.js:18<br>js/games/n-cards2.js:21<br>js/games/n-dice2.js:250,270<br>js/games/n-jakaro-ui.js:78<br>js/games/n-pencil2.js:545<br>js/games/n-puzzle2b.js:205,206<br>js/games/n-speed2.js:35<br>js/games/n-tiles2b.js:424,442<br>js/games/n-words2b.js:120<br>js/games/party.js:86,91,102<br>js/help.js:50 | `star` ✔ |
| 16 | إعادة، تبديل، جولة ثانية، عشوائي | 🔄 (9) 🔁 (8) 🔀 (3) | 20 | 9 | *party.js، bara، bingo، hilo، major، oddc، oldmaid، sea، simon، w_hive | js/games/cards.js:107,115,471,479<br>js/games/classic.js:328<br>js/games/extra.js:105,170,175,176,183<br>js/games/n-words2b.js:112<br>js/games/party.js:167,171,264<br>js/games/social.js:106<br>js/games/speed.js:124<br>js/help.js:22,44,51 | `again` ✔ |
| 17 | تسمّع، صوت خطوات | 👂 (6) 👣 (6) 🏃 (6) 🚶 (1) | 19 | 3 | hide، r_hop، taqiya | js/games/n-hide.js:290,298,308,366,368,372,373,375<br>js/games/n-sport2b.js:352,376<br>js/games/n-taqiya.js:248,266,282,316,317,318,319 | `ears` |
| 18 | ورق، ورقة، توزيع | 🃏 (16) 🎴 (2) | 18 | 8 | bara، hand، jakaro، k_durak، k_gin، mafia، memory، mono | js/games/cards.js:60,68<br>js/games/hand.js:92<br>js/games/mono.js:53,168<br>js/games/n-jakaro-ui.js:336<br>js/games/n-jakaro.js:182<br>js/games/n-tiles2.js:438,458,460,466,572<br>js/games/social.js:98,147,177,227<br>js/help.js:21 | `cards` ✔ |
| 19 | خسارة، طاح، مات | 💀 (8) 😵 (9) | 17 | 9 | c31، c_scat، d_mex، hide، mafia، n99، p_potato، pig، taqiya | js/games/cards.js:511<br>js/games/more.js:478,482<br>js/games/n-cards2b.js:357,367<br>js/games/n-dice2.js:138,149<br>js/games/n-hide.js:287,311,332<br>js/games/n-party2.js:338<br>js/games/n-taqiya.js:231,282,319<br>js/games/social.js:184<br>css/g-mind.css:151 | `skull` ✔ |
| 20 | سرعة، قوة، ضربة خاصة | ⚡ (16) | 16 | 8 | arena، jakaro، k_speed، mono، r_jump، react، s_chain، u_nono | js/games/combat.js:27<br>js/games/mono.js:121,128<br>js/games/n-jakaro-ui.js:181,198,211<br>js/games/n-jakaro.js:165,199<br>js/games/n-puzzle2.js:49<br>js/games/n-speed2b.js:150,152<br>js/games/n-sport2b.js:272<br>js/games/n-tiles2b.js:162<br>js/games/speed.js:25,51,55 | `bolt` ✔ |
| 21 | علم، انسحاب، نهاية | 🚩 (7) 🏳 (6) 🏁 (3) | 16 | 5 | (التطبيق)، bj، camel، k_train، ludo، mines | js/core.js:400,839,859<br>js/games/boards.js:167,170,177<br>js/games/cards.js:195,200<br>js/games/dice.js:287,308<br>js/games/n-tiles2.js:328,343,374<br>js/games/race.js:63<br>js/help.js:23 | `flag` ✔ |
| 22 | قنبلة، لغم | 💣 (15) | 15 | 6 | luck، mines، num، s_chain، tanks، wires | js/games/boards.js:154,170<br>js/games/combat.js:119,131<br>js/games/dice.js:328,336,339<br>js/games/mind.js:118,136<br>js/games/more.js:366<br>js/games/n-speed2b.js:149,166<br>js/help.js:5,33,40 | `bomb` ✔ |
| 23 | سر، سكوت، لا تقول | 🤫 (11) 🤐 (4) | 15 | 9 | *n-guess.js، d_mex، hide، mafia، p_20q، p_auction، p_mime، w_rope، w_thread، wires | js/games/more.js:369<br>js/games/n-dice2.js:125<br>js/games/n-guess.js:151<br>js/games/n-hide.js:361,373,375<br>js/games/n-party2.js:249,250,411,412<br>js/games/n-party2b.js:422<br>js/games/n-words2.js:617<br>js/games/social.js:234<br>js/games/w-thread.js:69 | `secret` |
| 24 | شوف، كشف، الكل يشوف | 👀 (9) 👁 (5) | 14 | 9 | hide، k_golf، oldmaid، p_20q، p_2t1l، p_auction، p_fake، taqiya، tele | js/games/extra.js:122<br>js/games/n-hide.js:311,331,332,333<br>js/games/n-party2.js:414<br>js/games/n-party2b.js:49,221,417<br>js/games/n-taqiya.js:217,240,274<br>js/games/n-tiles2.js:661<br>js/games/tele.js:136 | `eye` ✔ |
| 25 | وقت، عدّاد، انتظار | ⏱ (9) ⏳ (3) ⌛ (1) ⏹ (1) | 14 | 10 | cats، hide، k_gin، mm، p_mime، r_pen، s_stop، taqiya، tele، u_nono | js/games/mind.js:217<br>js/games/n-hide.js:301,423<br>js/games/n-party2.js:249,271<br>js/games/n-puzzle2.js:106<br>js/games/n-speed2b.js:63<br>js/games/n-sport2.js:100<br>js/games/n-taqiya.js:55,262<br>js/games/n-tiles2.js:572<br>js/games/party.js:89,95<br>js/games/tele.js:135 | `timer` ✔ |
| 26 | بيت، الرجعة للبيت | 🏠 (13) | 13 | 5 | hide، k_soli، mono، p_mime، r_hop | js/games/mono.js:186,216<br>js/games/n-hide.js:287,307,311,332<br>js/games/n-party2.js:179<br>js/games/n-sport2b.js:369,374,380,384,390<br>js/games/n-tiles2b.js:256 | `home` |
| 27 | زهر، رمي، عشوائي | 🎲 (12) | 12 | 9 | (التطبيق)، bara، camel، d_balut، d_knuck، d_poker، d_ship، farkle، liar، pig | js/core.js:976<br>js/games/cards.js:497<br>js/games/dice.js:107,125,291<br>js/games/n-dice2.js:14,48,281,386,435<br>js/games/social.js:95<br>js/games/speed.js:207 | `dice` ✔ |
| 28 | تخطّي، مرّر الدور، إنهاء الدور | ⏭ (12) | 12 | 6 | dwars، mono، num، p_fake، p_mime، wires | js/games/combat.js:191<br>js/games/mind.js:145,150<br>js/games/mono.js:184<br>js/games/more.js:374,379<br>js/games/n-party2.js:262,271<br>js/games/n-party2b.js:227<br>js/help.js:45 | `skip` |
| 29 | بحث، افحص، اكشف | 🔍 (10) | 10 | 5 | (التطبيق)، cnt، d_mex، jakaro، wasla، wires | js/core.js:714<br>js/games/more.js:373,382<br>js/games/n-dice2.js:159,160<br>js/games/n-jakaro-ui.js:213<br>js/games/social.js:403<br>js/games/speed.js:83<br>js/help.js:45,80 | `search` |
| 30 | درع، حماية، حارس | 🛡 (10) | 10 | 4 | arena، dwars، hide، jakaro | js/games/combat.js:27,190<br>js/games/n-hide.js:302,367,374<br>js/games/n-jakaro-ui.js:121,180,341<br>js/games/n-jakaro.js:167,199 | `shield` |
| 31 | اتفاق، تعادل، شريك | 🤝 (10) | 10 | 2 | (التطبيق)، jakaro، mono | js/core.js:801,803<br>js/games/mono.js:93,143,177,186<br>js/games/n-jakaro-ui.js:193,323<br>js/games/n-jakaro.js:193,196 | `deal` |
| 32 | موية، بحر، رشّة | 🌊 (4) 💦 (4) 💧 (2) | 10 | 6 | d_ship، mono، r_fish، r_golf، r_jump، sea | js/games/classic.js:366,374,377<br>js/games/mono.js:121,128<br>js/games/n-dice2.js:72,94<br>js/games/n-sport2.js:370<br>js/games/n-sport2b.js:136,283 | `wave` |
| 33 | ضربة، لكمة، قبضة | 👊 (7) ✊ (2) | 9 | 3 | c_scat، rps، tapwar | js/games/combat.js:225,230,235<br>js/games/n-cards2b.js:339,367,369<br>js/games/quiz.js:34,56 | `punch` |
| 34 | اكتب، سؤال من عندك | ✍ (5) ✏ (3) | 8 | 5 | cats، p_20q، p_qa، p_story، tele | js/games/n-party2.js:417<br>js/games/n-party2b.js:147,359<br>js/games/party.js:95<br>js/games/tele.js:79,128,131 | `write` |
| 35 | تذكرة، كرت مجاني | 🎫 (5) 🏷 (3) | 8 | 2 | mono، w_rope | js/games/mono.js:17,20,79,171,182,183,204<br>js/games/n-words2.js:613 | `ticket` |
| 36 | البوت يلعب | 🤖 (7) | 7 | 1 | (التطبيق)، s_chain | js/core.js:50,420,421,661,705,735<br>js/games/n-speed2b.js:149 | `bot` |
| 37 | لا تشوف (غطّي الشاشة) | 🙈 (7) | 7 | 1 | (التطبيق)، hide | js/core.js:747<br>js/games/n-hide.js:295,311,332,333,362 | `nolook` |
| 38 | تنبيه، خطر | ⚠ (2) 🚨 (5) | 7 | 2 | (التطبيق)، cups، p_mime | js/games/n-party2.js:249,262,263,271,280<br>js/games/tele.js:230<br>js/net.js:210 | `warn` |
| 39 | يا ساتر، قريب تخسر | 😬 (4) 😅 (1) 😕 (1) 😏 (1) | 7 | 7 | cups، d_balut، d_ceelo، jakaro، r_bowl، taqiya، yatzy | js/games/dice.js:59<br>js/games/n-dice2.js:268,463<br>js/games/n-jakaro-ui.js:195<br>js/games/n-sport2.js:280<br>js/games/n-taqiya.js:254<br>js/games/tele.js:247 | `grimace` |
| 40 | قفل، مقفول، مفتوح | 🔒 (5) 🔓 (1) | 6 | 3 | (التطبيق)، b_mahbusa، mm، p_link | js/core.js:615<br>js/games/mind.js:214<br>js/games/n-boards2b.js:394,492<br>js/games/n-party2.js:558 | `lock` |
| 41 | غرفة قريبة (بدون نت) | 📶 (2) 📡 (4) | 6 | 1 | (التطبيق)، treasure | js/core.js:615,781<br>js/games/boards.js:130,138 | `near` |
| 42 | تمام، رجعت، أعجبني (ولا 👎) | 👍 (4) 👌 (1) 👎 (1) | 6 | 3 | (التطبيق)، cats، p_story، s_beat | js/core.js:308,1014<br>js/games/n-party2b.js:145<br>js/games/n-speed2.js:154<br>js/games/party.js:104<br>js/net.js:34 | `thumb` |
| 43 | مخزون، صندوق | 📦 (5) | 5 | 3 | d_ship، dwars، p_auction | js/games/combat.js:174<br>js/games/n-dice2.js:91,94<br>js/games/n-party2b.js:425<br>js/help.js:6 | `box` |
| 44 | سؤال، ما لقينا، أفكر | ❓ (4) 🤔 (1) | 5 | 3 | (التطبيق)، bara، p_20q، p_who | js/core.js:696<br>js/games/n-party2.js:417,485,489<br>js/games/social.js:95 | `ask` |
| 45 | كذب، مخادع | 🤥 (4) 😇 (1) | 5 | 2 | c_cheat، p_2t1l | js/games/n-cards2b.js:298,301<br>js/games/n-party2b.js:42,53 | `lie` |
| 46 | ليل، نوم | 🌙 (3) 😴 (2) | 5 | 3 | c_hearts، mafia، r_falcon | js/games/n-cards2.js:436,456<br>js/games/n-sport2b.js:118<br>js/games/social.js:244,259 | `moon` |
| 47 | الصوت، بدون صوت | 🔊 (2) 🔇 (2) | 4 | 0 | (التطبيق) | js/core.js:527,857 | `sound` |
| 48 | الإعدادات | ⚙ (4) | 4 | 1 | (التطبيق)، mafia | js/core.js:615,713,782<br>js/games/social.js:176 | `gear` |
| 49 | ممنوع، لا تكرر | 🚫 (3) ⛔ (1) | 4 | 2 | c31، p_fake | js/games/mind.js:246,247<br>js/help.js:43<br>css/n-party2.css:52 | `nope` |
| 50 | محقق، مين كتب | 🕵 (4) | 4 | 3 | bara، mafia، p_qa | js/games/n-party2b.js:354<br>js/games/social.js:61,96,210 | `spy` |
| 51 | لاعبين، فرق، لاعب | 👥 (2) 👤 (1) | 3 | 1 | (التطبيق)، d_ship | js/core.js:661,832<br>js/games/n-dice2.js:89 | `people` |
| 52 | ورقة قديمة، أمثال، قصيدة | 📜 (3) | 3 | 3 | mafia، prov، w_poem | js/games/more.js:284<br>js/games/n-words2b.js:664<br>js/games/social.js:288 | `scroll` |
| 53 | محادثة، كلام | 💬 (1) | 1 | 1 | p_mime | js/games/n-party2.js:229 | `chat` |

## 2. التصميم: الباقي (معنى خاص بلعبة أو لعبتين)

111 إيموجي، 220 مرة. أغلبها صور أشياء داخل لعبة وحدة (كشّاف الغميضة، قطار الدومينو، طيور الصقارة...)، وتنرسم مع اللعبة نفسها وقت نوصل لها، مو في المجموعة العامة.

| الإيموجي | المعنى | المرات | الألعاب | الأماكن |
|---|---|---|---|---|
| 🔦 | كشّاف (غميضة) | 9 | hide | js/games/n-hide.js:290,299,300,303,366,367,368,374 |
| 🎭 | تمثيل، أقنعة | 9 | p_fake، p_mime | js/games/n-party2.js:229,249,250<br>js/games/n-party2b.js:208,216,218,221,231,234 |
| ⚽ | كورة | 7 | d_foot، r_pen | js/games/n-dice2.js:636,640,657,659,662<br>js/games/n-sport2.js:100,102 |
| ⛳ | قولف، حفرة | 6 | d_golf، r_golf | js/games/n-dice2.js:546,551,560,567<br>js/games/n-sport2.js:370,415 |
| 🧢 | طاقية | 6 | taqiya | js/games/n-taqiya.js:209,217,276,311,312,314 |
| 🚔 | شرطة، سجن (مونوبولي) | 5 | mono | js/games/mono.js:18,21,52,73,171 |
| 🦂 | عقرب | 5 | w_thread | js/games/w-thread.js:38,92,93,118,119 |
| 🎨 | ألوان، رسم | 4 | oddc، p_fake، simon، uno | js/games/cards.js:213<br>js/games/extra.js:170<br>js/games/n-party2b.js:208<br>js/games/speed.js:124 |
| 🐪 | جمل | 4 | camel، w_chain | js/games/dice.js:272,281,290<br>js/games/n-words2.js:518 |
| 🎣 | صيد، سنارة | 4 | fish، r_fish | js/games/more.js:400,430<br>js/games/n-sport2b.js:152,179 |
| 🌀 | دفعة، دوامة | 4 | jakaro | js/games/n-jakaro-ui.js:121,180,341<br>js/games/n-jakaro.js:167 |
| 🪤 | فخ | 4 | jakaro | js/games/n-jakaro-ui.js:121,180,341<br>js/games/n-jakaro.js:167 |
| 🍀 | حظ | 4 | jakaro | js/games/n-jakaro-ui.js:176,183<br>js/games/n-jakaro.js:182,210 |
| 🏀 | سلة | 4 | r_hoops | js/games/n-sport2.js:452,487,489 |
| 🪜 | سلم | 3 | snakes | js/games/classic.js:123,155<br>js/help.js:14 |
| 🐍 | ثعبان | 3 | snakes | js/games/classic.js:123,156<br>js/help.js:14 |
| 🪃 | عصا الهجّان | 3 | camel | js/games/dice.js:292,305<br>js/help.js:32 |
| 🌈 | ألوان كثيرة | 3 | oddc، simon | js/games/extra.js:170<br>js/games/speed.js:124<br>js/help.js:44 |
| 🔨 | مزاد، مطرقة | 3 | mono | js/games/mono.js:86,158,172 |
| ⛵ | سفينة، شراع | 3 | d_ship، r_dhow | js/games/n-dice2.js:89<br>js/games/n-sport2b.js:235,250 |
| 🧤 | حارس مرمى، قفاز | 3 | d_foot، r_pen | js/games/n-dice2.js:637<br>js/games/n-sport2.js:100,105 |
| 🌶 | الحارّة (السم) | 3 | g_chomp | js/games/n-pencil2.js:694,711,721 |
| 👏 | تصفيق | 3 | taqiya | js/games/n-taqiya.js:233,281 |
| 🚂 | قطار | 3 | k_train | js/games/n-tiles2.js:334,342,363 |
| 🏦 | بنك | 3 | k_pont | js/games/n-tiles2b.js:584,587,589 |
| 🗺 | خريطة | 3 | cats، geo، w_chain | js/games/n-words2.js:518<br>js/games/party.js:12<br>js/games/speed.js:195 |
| 🗳 | تصويت | 3 | bara، mafia | js/games/social.js:78,106,189 |
| ⚔ | معركة، سيوف | 2 | arena، war | js/games/combat.js:27<br>js/games/more.js:14 |
| 💨 | ريح، سرعة | 2 | r_arch، tanks | js/games/combat.js:116<br>js/games/n-sport2.js:535 |
| 🔢 | أرقام | 2 | c31، num | js/games/mind.js:115,246 |
| 🚆 | محطة قطار | 2 | mono | js/games/mono.js:121,127 |
| ✂ | قص، مقص | 2 | k_gin، wires | js/games/more.js:343<br>js/games/n-tiles2.js:579 |
| 🍲 | أكل، قدر | 2 | hide، w_chain | js/games/n-hide.js:296<br>js/games/n-words2.js:519 |
| 🌤 | نهار، صبح | 2 | hide، mafia | js/games/n-hide.js:306<br>js/games/social.js:191 |
| 🧠 | ذاكرة، تفكير | 2 | jakaro، nmem | js/games/n-jakaro.js:12<br>js/games/speed.js:60 |
| 🐾 | أثر قطو | 2 | cats، p_mime | js/games/n-party2.js:175<br>js/games/party.js:12 |
| 🥔 | البطاطس الحارّة | 2 | p_potato | js/games/n-party2.js:341,342 |
| 🔑 | مفتاح، كلمة السر | 2 | p_story | js/games/n-party2b.js:145,147 |
| 🎁 | هدية، جايزة | 2 | p_auction | js/games/n-party2b.js:419,422 |
| 🎈 | بالون | 2 | s_pop | js/games/n-speed2.js:106,123 |
| 🎳 | بولنق | 2 | r_bowl | js/games/n-sport2.js:280,320 |
| 🎱 | بلياردو | 2 | r_pool | js/games/n-sport2.js:595,649 |
| 🕊 | حمامة | 2 | r_falcon | js/games/n-sport2b.js:74 |
| 🐟 | سمكة | 2 | r_fish | js/games/n-sport2b.js:174,192 |
| 💪 | قوة | 2 | r_fish، w_chain | js/games/n-sport2b.js:181<br>js/games/n-words2.js:519 |
| 🐎 | خيل | 2 | r_jump | js/games/n-sport2b.js:272,318 |
| ✌ | مقص (حجرة ورقة مقص) | 2 | rps | js/games/quiz.js:34,56 |
| 🎩 | قبعة الساحر | 2 | mafia | js/games/social.js:147,184 |
| 🤡 | مهرج | 2 | mafia | js/games/social.js:147,210 |
| ☕ | قهوة | 1 | baloot | js/games/baloot.js:190 |
| 📣 | أونو! (نداء) | 1 | uno | js/games/cards.js:288 |
| 🚀 | صاروخ | 1 | sea | js/games/classic.js:335 |
| ⛽ | وقود | 1 | tanks | js/games/combat.js:120 |
| 🚜 | حفّارة | 1 | tanks | js/games/combat.js:125 |
| 🏨 | فندق | 1 | mono | js/games/mono.js:216 |
| 📚 | مجموعة كاملة (كتب) | 1 | fish | js/games/more.js:417 |
| 🧭 | بوصلة | 1 | d_ship | js/games/n-dice2.js:89 |
| ⚓ | مرساة | 1 | d_ship | js/games/n-dice2.js:92 |
| 🥅 | مرمى | 1 | d_foot | js/games/n-dice2.js:660 |
| 🪲 | خنفساء | 1 | d_beetle | js/games/n-dice2.js:712 |
| 🐕 | كلب | 1 | hide | js/games/n-hide.js:297 |
| 🏪 | بقالة | 1 | hide | js/games/n-hide.js:304 |
| ❄ | برد، تجمّد | 1 | hide | js/games/n-hide.js:306 |
| 🐈 | قطو | 1 | hide | js/games/n-hide.js:308 |
| 🪵 | خشب | 1 | jakaro | js/games/n-jakaro.js:10 |
| 🍽 | مطعم | 1 | p_mime | js/games/n-party2.js:177 |
| 🚦 | إشارة | 1 | p_mime | js/games/n-party2.js:181 |
| 📍 | مكان | 1 | p_mime | js/games/n-party2.js:183 |
| 💼 | شغل | 1 | p_mime | js/games/n-party2.js:185 |
| 🔗 | رابط، سلسلة | 1 | p_link | js/games/n-party2.js:559 |
| 👋 | مع السلامة، خلّها له | 1 | p_link | js/games/n-party2.js:562 |
| 🏹 | سهم، رماية | 1 | r_arch | js/games/n-sport2.js:539 |
| ☀ | مشمس | 1 | r_horse | js/games/n-sport2b.js:12 |
| 🌦 | غيم ومطر خفيف | 1 | r_horse | js/games/n-sport2b.js:12 |
| 🌧 | مطر | 1 | r_horse | js/games/n-sport2b.js:12 |
| 🪶 | ريشة | 1 | r_falcon | js/games/n-sport2b.js:74 |
| 🐦 | طير | 1 | r_falcon | js/games/n-sport2b.js:74 |
| 🐇 | أرنب | 1 | r_falcon | js/games/n-sport2b.js:74 |
| 🦅 | صقر | 1 | r_falcon | js/games/n-sport2b.js:115 |
| ⛺ | مخيم | 1 | r_falcon | js/games/n-sport2b.js:117 |
| 🏝 | جزيرة | 1 | r_fish | js/games/n-sport2b.js:136 |
| 🌫 | ضباب | 1 | r_fish | js/games/n-sport2b.js:136 |
| 🐢 | سلحفاة | 1 | r_jump | js/games/n-sport2b.js:272 |
| 🪨 | حجر نط | 1 | r_hop | js/games/n-sport2b.js:375 |
| 🎵 | أنشودة، غنا | 1 | taqiya | js/games/n-taqiya.js:270 |
| 📱 | جوال | 1 | taqiya | js/games/n-taqiya.js:271 |
| 👆 | مرّر إصبعك | 1 | taqiya | js/games/n-taqiya.js:276 |
| 🔔 | جرس | 1 | k_okey | js/games/n-tiles2.js:148 |
| 👸 | ملكة | 1 | k_ers | js/games/n-tiles2b.js:129 |
| 🍉 | بطيخ | 1 | w_chain | js/games/n-words2.js:518 |
| 🛋 | كنب، بيت | 1 | w_chain | js/games/n-words2.js:518 |
| 👷 | عامل، مهنة | 1 | w_chain | js/games/n-words2.js:519 |
| 🏔 | جبل | 1 | w_chain | js/games/n-words2.js:519 |
| 🧑 | شخص | 1 | cats | js/games/party.js:12 |
| 🌿 | نبتة | 1 | cats | js/games/party.js:12 |
| 🪑 | كرسي | 1 | cats | js/games/party.js:12 |
| 🍎 | تفاحة (أيقونة لعبة) | 1 | odd | js/games/party.js:239 |
| 🍌 | موز (أيقونة لعبة) | 1 | odd | js/games/party.js:239 |
| 🍇 | عنب (أيقونة لعبة) | 1 | odd | js/games/party.js:239 |
| 🚗 | سيارة (أيقونة لعبة) | 1 | odd | js/games/party.js:239 |
| 💡 | فكرة (أيقونة لعبة) | 1 | trivia | js/games/quiz.js:177 |
| ➗ | قسمة (أيقونة لعبة) | 1 | math | js/games/quiz.js:180 |
| 🌍 | الكرة الأرضية (أيقونة لعبة) | 1 | caps | js/games/quiz.js:349 |
| 🔪 | سكين (المافيا) | 1 | mafia | js/games/social.js:189 |
| 🔤 | حروف | 1 | oddc | js/games/speed.js:124 |
| ⌨ | كيبورد (أيقونة لعبة) | 1 | typing | js/games/speed.js:180 |
| 🕌 | مسجد (أيقونة لعبة) | 1 | islam | js/games/speed.js:193 |
| 🔬 | مجهر (أيقونة لعبة) | 1 | sci | js/games/speed.js:194 |
| 🧽 | ممحاة | 1 | tele | js/games/tele.js:144 |
| 🗑 | امسح | 1 | tele | js/games/tele.js:146 |
| 🧵 | خيط | 1 | w_thread | js/games/w-thread.js:49 |

## 3. صور المحتوى (بنوك صور)

هذي مو أزرار ولا حالة: هي **صور الأشياء نفسها** اللي تنلعب فيها اللعبة (ورق الذاكرة، كلمات التمثيل، «وش المختلف»، العدّ...). كل بنك فيه عشرات الصور، فتبديلها يبي رسومات كثيرة، وهي مرحلة لحالها بعد موافقة صاحب المشروع.

| اللعبة | الاسم | المرات | إيموجي مختلف | الأماكن |
|---|---|---|---|---|
| tele | ارسم وخمّن | 470 | 470 | js/games/tele.js:9,10,11,12,13,14,15,16,17,18,21,22,23,24,25,26,27,28,29,30 |
| z_emoji | فوازير الإيموجي | 348 | 236 | js/games/n-quiz2.js:272,273,274,275,276,277,278,279,280,281,282,283,284,285,286,287,288,289,290,291,292,293,294,295,296,297,298,299,300,301,302,303,304,305,306,307,308,309,310,311,312,313,314,315,316,317,318,319,320,321,322,323,324,325,326,327,328,329,330,331,333,334,335,336,337,338,339,340,341,342,343,344,345,346,347,348,349,350,351,352,353,354,355,356,357,358,359,360,361,362,363,364,365,366,367,368,369,370,371,372,373,374,375,376,377,378,379,380,381,382,383,384,385,386,387,388,389,390,391,393,394,395,396,397,398,399,400,401,402,403,404,405,406,407,408,409,410,411 |
| odd | مين المختلف | 207 | 207 | js/games/party.js:235 |
| p_mime | تمثيل صامت | 193 | 133 | js/games/n-party2.js:45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,176,178,180,182,184,186 |
| memory | لعبة الذاكرة | 127 | 114 | js/games/cards.js:40,43,44,45,46,47,48,49 |
| cnt | عدّ الأشكال | 102 | 96 | js/games/speed.js:71,73,74,75,76 |
| p_fake | الرسام المزيف | 36 | 36 | js/games/n-party2b.js:181,182,183,184,185,186 |
| bara | برة السالفة | 20 | 20 | js/games/social.js:51 |
| oddc | اللون المختلف | 16 | 16 | js/games/speed.js:107 |
| mono | عقارات الحارة | 14 | 13 | js/games/mono.js:113,136 |
| hide | غميضة الحارة | 9 | 9 | js/games/n-hide.js:442 |
| c_estim | استيميشن | 8 | 4 | js/games/n-cards2.js:679 |
| r_dhow | سباق السفن الشراعية | 8 | 8 | js/games/n-sport2b.js:262 |
| r_horse | سباق الخيل | 7 | 5 | js/games/n-sport2b.js:39 |

## 4. المحادثة والستيكرات (مستثناة، للعلم بس)

- **الستيكرات والردود السريعة وصور اللاعبين** (`public/js/emoji.js`، `EMJ`): كلها **مرسومة SVG من الأساس**، وما فيها ولا إيموجي يونيكود. ما تحتاج شي.
- اللي يكتبه اللاعب في المحادثة ممكن يكون فيه إيموجي من كيبورد جواله. هذا محتوى المستخدم، مو تصميم، وما نلمسه.
- إيموجي داخل شاشة المحادثة نفسها (نصوص التطبيق):

| الإيموجي | وين | النص |
|---|---|---|
| 💬 | js/core.js:834 | '💬 المحادثة مفتوحة' |
| 🔇 | js/core.js:834 | '🔇 مقفلة للكل' |
| 👥 | js/core.js:837 | ">👥 <button class="x" data-a="clo |
| ✕ | js/core.js:837 | data-a="closemodal" aria-label="إغلاق">✕ |
| 🔇 | js/core.js:874 | ' 🔇 المحادثة مقفلة ' |
| ✋ | js/core.js:879 | 'شوي شوي على الرسائل ✋' |
| ✋ | js/core.js:1008 | 'شوي شوي على الردود ✋' |
| 💬 | js/core.js:1009 | 'المحادثة انفتحت 💬' |
| 🔇 | js/core.js:1009 | 'المحادثة انقفلت للكل 🔇' |

هذي بنبدلها مع شاشات التطبيق (هي أزرار وعناوين، مو محتوى).

## 5. ملاحظات

- **«فوازير الإيموجي» (`z_emoji`)**: اللعبة كلها مبنية على سطر إيموجي تحزره (348 مرة). ما تنفع بدون إيموجي. صاحب المشروع يقرر: نشيلها، أو نرسم لها صور، أو تبقى استثناء.
- **رموز الورق ♠ ♥ ♦ ♣**: على وجه الورقة هي نص بخط اللعبة، وبعض الجوالات تحوّل ♥ و♦ لإيموجي ملوّن. الأضمن نرسمها SVG (موجودة في العينة: `ICON.suit`).
- **✓ و✗ و✕**: أكثر شي مستخدم. ✕ في أزرار «إغلاق» برّا الألعاب كمان، ويتبدل بنفس أيقونة `cross`.
- **السطور اللي فيها `*n-guess.js` أو `*party.js`**: كود مشترك بين كذا لعبة في نفس الملف.
- **الحروف اللي مو إيموجي** (← ↑ ⟳ وغيرها) ما انحسبت.
