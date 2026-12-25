# تشغيل ألعابنا كموقع خاص على Cloudflare

## الفكرة
1. Cloudflare يستضيف الموقع مجانًا ويربطه بهذا المستودع، وكل تعديل يُرفع للمستودع ينشر لحاله
2. كل غرفة لها رمز خاص من 6 خانات، وما يدخلها إلا اللي معه الرمز
3. ما فيه تسجيل دخول

## الملفات المهمة
1. `public/` ملفات الموقع والألعاب
2. `worker/index.js` خادم الغرف: يمرر حالة اللعب بين اللاعبين في نفس الغرفة
3. `wrangler.jsonc` إعدادات النشر على Cloudflare
4. `app/` تطبيق أندرويد، و`.github/workflows/android.yml` يبنيه وينشره
5. `tools/bump.sh` يحدّث رقم النسخة، ويشتغل قبل كل رفع

## خطوات الربط
1. إنشاء حساب في Cloudflare
2. من لوحة التحكم: إنشاء Worker عن طريق ربط مستودع GitHub
3. اختيار هذا المستودع والنشر
4. فتح الرابط اللي يعطيك إياه، وإنشاء غرفة
5. بعدها قبل كل رفع للمستودع شغّل `sh tools/bump.sh`، عشان الجوالات والمتصفحات تحمّل الملفات الجديدة بدل المحفوظة، والتطبيق يعرف إن فيه تحديث

## ربط دومين خاص
الغرف الأونلاين تشتغل لحالها على رابط `workers.dev` اللي يعطيك إياه Cloudflare. إذا ربطت دومين خاص (مثلًا `games.example.com`) الموقع يفتح عادي، بس «أنشئ غرفة» يرفض ويطلع «اللعب أونلاين يشتغل من رابط الموقع على Cloudflare…»، لأن `WSROOM.available` في `public/js/transport-ws.js` ما يقبل إلا `workers.dev` و`localhost` و`127.0.0.1`.
الحل: أضف الدومين للتعبير في نفس السطر، مثلًا:
```
available:()=>WSROOM.app()||/(\.workers\.dev|^games\.example\.com|^localhost|^127\.0\.0\.1)$/.test(location.hostname),
```
بعدها شغّل `sh tools/bump.sh` وارفع التعديل.

## نسختك الخاصة من المستودع وتطبيق أندرويد
الموقع يشتغل على عنوانك بدون تعديل، لأن الغرف تروح لنفس العنوان اللي انفتحت منه الصفحة. لكن التطبيق مكتوب فيه عنوان الخادم الأصلي ورابط تحديثه، فلو بنيته بدون تعديل بيدخل لاعبينك غرف خادم ثاني، ويجيهم تنبيه تحديث لتطبيق ثاني. قبل ما تبني التطبيق غيّر:
1. `SERVERS` في `public/js/core.js`: عنوان موقعك. منه يقرأ التطبيق `version.json`، ومنه ينبني عنوان الغرف (`wss://…/ws/`) في `public/js/transport-ws.js`، فما تحتاج تغيّر شي هناك
2. فحص رابط الإصدار في `findServer` (تحت `SERVERS` في نفس الملف): التطبيق ما يعتمد `version.json` إلا إذا رابط `apk` فيه يشير لصفحة إصدارات المستودع الأصلي (`github.com/alqadi1423-sketch/gamesx`). غيّره لمستودعك، وإلا ما يطلع تنبيه التحديث في تطبيقك
3. رابط التطبيق في `tools/bump.sh`: `https://github.com/<حسابك>/<المستودع>/releases/tag/app-latest`، وبعدين شغّله عشان يتحدّث `public/version.json`
4. `applicationId` في `app/android/app/build.gradle` و`appId` في `app/capacitor.config.json`: اسم خاص فيك (مثلًا `com.yourname.games`)، عشان تطبيقك ما يتعارض مع التطبيق الأصلي على نفس الجوال
5. مفتاح توقيع خاص فيك وأسراره: الخطوات في القسم اللي تحت
6. `connect-src` في `public/_headers`: فيه عنوان الموقع الأصلي مكتوب مرة ثانية عشان المتصفحات القديمة تسمح باتصال الغرف. حط عنوان موقعك بداله، ونفس الشي في قائمتي `CSP_ALLOWED` و`CSP_EXPECTED` و`OUTSIDE_OK` في `tools/guards/check-repo.js`

بعدها فعّل Actions في مستودعك، وأي رفع لـ `main` يغيّر `public/` أو `app/` يبني التطبيق وينشره في إصدار `app-latest` عندك (أو شغّله بنفسك على فرع `main`: Actions ← Android app ← Run workflow).

# مفتاح توقيع تطبيق أندرويد

كل نسخة من التطبيق لازم تنوقّع بنفس المفتاح عشان تنثبّت فوق اللي قبلها. المفتاح القديم كان داخل المستودع، والمستودع عام، يعني أي أحد يقدر يوقّع فيه تطبيق مزيّف ينثبّت فوق تطبيقنا. عشان كذا انشال، وصار المفتاح سرّ في GitHub بس. بدون الأسرار بناء التطبيق يوقف برسالة واضحة (البناء العادي debug ما يحتاجها).

## 1. سوّ مفتاح جديد (مرة وحدة، على جهازك)
```
keytool -genkeypair -v -keystore alaabna-release.jks -alias alaabna -keyalg EC -groupname secp256r1 -sigalg SHA256withECDSA -validity 10000
```
1. يسألك عن كلمة سر: اختر وحدة قوية. keytool يستخدم نفسها للملف وللمفتاح
2. احفظ الملف وكلمة السر برّا المستودع (مثلًا في مدير كلمات السر). لو ضاع المفتاح ما تقدر تحدّث التطبيق فوق النسخ المثبّتة أبد
3. لا ترفعه للمستودع: ملفات `*.jks` و`*.keystore` و`key.txt` متجاهلة في `.gitignore`، والحارس يرفضها لو انرفعت

## 2. حوّل الملف لنص base64
1. لينكس: `base64 -w0 alaabna-release.jks > key.txt`
2. ماك: `base64 -i alaabna-release.jks -o key.txt`
3. ويندوز (PowerShell): `[Convert]::ToBase64String([IO.File]::ReadAllBytes("alaabna-release.jks")) | Out-File key.txt -Encoding ascii`

## 3. أضف 4 أسرار في GitHub
الأفضل تحطها في **بيئة** مقصورة على فرع `main`، عشان ما يقراها إلا بناء `main`:
1. من صفحة المستودع: Settings ← Environments ← New environment، وسمّها `release` (نفس الاسم المكتوب في `.github/workflows/android.yml`)
2. في **Deployment branches and tags** اختر **Selected branches and tags** وأضف `main`
3. في **Environment secrets** أضف الأربعة:
   1. `ANDROID_KEYSTORE_B64`: كل محتوى `key.txt`
   2. `ANDROID_KEYSTORE_PASSWORD`: كلمة السر
   3. `ANDROID_KEY_ALIAS`: `alaabna` (الاسم اللي بعد `-alias`)
   4. `ANDROID_KEY_PASSWORD`: كلمة السر نفسها
4. إذا كانت الأربعة موجودة من قبل في أسرار المستودع (Settings ← Secrets and variables ← Actions)، احذفها من هناك بعد ما ينجح بناء `main` من البيئة

**ليش البيئة:** سر المستودع يقدر يقراه أي تشغيل من أي فرع، يكفي إن أحد يعدّل ملف الـ workflow في فرعه. سر البيئة المقصورة على `main` ما يوصله إلا اللي اندمج في `main`. والبناء يشتغل في الحالتين.

بعدها احذف `key.txt`، وشغّل البناء من جديد على فرع `main`: Actions ← Android app ← Run workflow.

**نسخة التجربة ما تستخدم مفتاحك:** طلب الدمج اللي يغيّر التطبيق ينبني له «ألعابنا تجربة» بمفتاح مؤقت ينسوى وقت البناء، وما يوصله ولا سر. يعني كل نسخة تجربة لها توقيع جديد: احذف نسخة التجربة القديمة من الجوال قبل ما تثبّت الجديدة. التطبيق الأصلي ما يتأثر.

## 4. كل جوال عليه التطبيق: احذفه وثبّته من جديد (مرة وحدة بس)
التوقيع تغيّر، فأندرويد يرفض يثبّت النسخة الجديدة فوق القديمة. احذف التطبيق القديم، وبعدين نزّل `alaabna.apk` من إصدار `app-latest` وثبّته. الحذف يمسح المحفوظ في التطبيق (الاسم وآخر غرفة). بعدها التحديثات ترجع تنثبّت فوق بعض عادي.

## 5. (اختياري) امسح المفتاح القديم من تاريخ المستودع
المفتاح القديم انكشف خلاص، والحل الحقيقي هو المفتاح الجديد. لكن لو تبي تشيله من التاريخ، سوّها في نسخة جديدة من المستودع:
```
pip install git-filter-repo
git clone https://github.com/alqadi1423-sketch/Gamesx.git && cd Gamesx
git filter-repo --invert-paths --path app/android/app/alaabna.keystore
git remote add origin https://github.com/alqadi1423-sketch/Gamesx.git
git push --force --all
git push --force --tags
```
`filter-repo` يشيل ربط `origin`، عشان كذا نرجّعه قبل الدفع. أي نسخة أو fork قديم بيظل فيه المفتاح، فاللي عنده نسخة من المستودع يسحبه من جديد.

## بناء نسخة release على جهازك (اختياري)
عرّف هذي المتغيرات قبل `./gradlew assembleRelease` داخل `app/android`:
`ANDROID_KEYSTORE_FILE` (مسار ملف `.jks`) و`ANDROID_KEYSTORE_PASSWORD` و`ANDROID_KEY_ALIAS` و`ANDROID_KEY_PASSWORD`.
