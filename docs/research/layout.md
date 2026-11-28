# تنظيم مساحة شاشة اللعبة على الجوال (بحث 2026-11-28)

طلب صاحب المشروع: «ابحث واتخذ القرار الصحيح». هذا ملخص اللي لقيناه وكيف طلع منه القرار.

## اللي لقيناه
- **ألعاب الورق الاحترافية بالطول** تقسم الشاشة ثلاث مناطق:
  - **فوق:** الخصوم.
  - **النص:** الطاولة.
  - **تحت:** أوراقك وأزرارك.
  - المصادر: MTG Arena للجوال، ومشروع Phase المفتوح (شريط علوي للخصم، وساحة في النص، وشريط سفلي لك).
- **منطقة الإبهام:** الأزرار المهمة مكانها الثلث الأسفل من الشاشة، لأنه المكان اللي يوصله الإبهام وأنت ماسك الجوال بيد وحدة. المصادر: Unity، وSmashing Magazine (عمل Steven Hoober)، وGame Developer.
- **أكثر شكوى في ألعاب الطاولة على الجوال (Board Game Arena):**
  - اللوح يطلع صغير، وتضطر تكبّر بأصابعك.
  - أو تنحط الأجزاء جنب بعض فتصغر كلها.
  - الحل إن اللوح ياخذ المساحة اللي تناسب شكله، والباقي تحته.
- **أزرار الإجابة الصغيرة** تخلي اللاعب يضغط غلط. ألعاب الأسئلة تحط السؤال فوق والإجابات صفوف تحت.

## القرار
1. **فوق:** اسم اللعبة وشريط اللاعبين (ثابت لكل الألعاب).
2. **النص:** سطح اللعب المشترك ياخذ المساحة الباقية حسب شكله.
3. **تحت:** أشياءك أنت، عند الإبهام.
4. **الخط ما يكبر.** تجربة «تكبير كل شي» انرفضت: صاحب المشروع قال «انا ماقلت لك كبر الخط»، وهي أصلاً صغّرت لوحة المنقلة.
5. **ما فيه حشو:** بطاقة ممدودة فاضية أسوأ من الفراغ.

## كيف ينطبق
- **العام:** `#app.gframe>.board` عمود (`flex`). جرّبناه على الـ211 لعبة ومكان كل عنصر ما تغيّر.
- **الخاص لكل لعبة:** سطحها ياخذ `flex:1` و`container-type:size`، وقطعها تاخذ مقاسها من `cqw`/`cqh`. أشياء اللاعب تنحط تحت بـ`margin`.
- **الفحص:**
  - `tools/test/fitcheck.js`: ما يطلع شي من الشاشة.
  - قياس الفراغ تحت اللوحة.
  - صور قبل/بعد لصاحب المشروع.

## المصادر
- Unity – Mobile UI design best practices: https://blog.unity.com/en/games/mobile-ui-design-best-practices-part-1
- Smashing Magazine – The Thumb Zone: https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users
- Game Developer – Designing for thumbs: https://gamedeveloper.com/design/how-to-design-for-thumbs-in-the-era-of-huge-screens
- Board Game Arena – Your game mobile version: https://fi.boardgamearena.com/doc/Your_game_mobile_version
- BGA forum (portrait boards too small): https://forum.boardgamearena.com/viewtopic.php?p=188201
- MTG Arena mobile (TechRadar): https://www.techradar.com/news/mtg-arena-mobile-hands-on-with-phone-sized-fantasy-card-battles
- Phase – board and card rendering: https://deepwiki.com/phase-rs/phase/7.1-game-board-and-card-rendering
- Anki forum (small answer targets): https://forums.ankiweb.net/t/adjust-multiple-choice-behaviour-to-be-the-same-as-desktop/60290
