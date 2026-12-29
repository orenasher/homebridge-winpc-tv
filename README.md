# Homebridge WinPC TV

Your Windows PC as a **HomeKit Television**: Wake-on-LAN to turn it on, and a small **Windows helper** that reports whether the PC is **awake, asleep or off** and lets you control it from Apple Home.


[English](#english) · [עברית](#עברית)

---

<!-- community-links:start -->
<div align="center">

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><img alt="Follow the WhatsApp channel" src="https://img.shields.io/badge/Follow%20the%20WhatsApp%20channel-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" height="64"></a>

<h3>Apple Home Israel · בית חכם</h3>

<b>New plugins, updates and smart-home tips – first on the WhatsApp channel</b><br>
<b>פלאגינים חדשים, עדכונים וטיפים לבית החכם – קודם כל בערוץ הוואטסאפ</b>

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><b>👈 לחצו כאן ועקבו אחרי הערוץ בוואטסאפ 👉</b></a>

<a href="https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5"><img alt="WhatsApp community" src="https://img.shields.io/badge/WhatsApp%20community-128C7E?style=for-the-badge&logo=whatsapp&logoColor=white"></a>
<a href="https://www.facebook.com/share/g/1DbzBW7MWB/"><img alt="Facebook group" src="https://img.shields.io/badge/Facebook%20group-1877F2?style=for-the-badge&logo=facebook&logoColor=white"></a>
<a href="https://www.facebook.com/share/18DkzAx47R/"><img alt="Facebook page" src="https://img.shields.io/badge/Facebook%20page-0866FF?style=for-the-badge&logo=facebook&logoColor=white"></a>
<a href="https://t.me/homekitisrael"><img alt="Telegram" src="https://img.shields.io/badge/Telegram-229ED9?style=for-the-badge&logo=telegram&logoColor=white"></a>
<a href="https://www.instagram.com/homekitisrael"><img alt="Instagram" src="https://img.shields.io/badge/Instagram-E4405F?style=for-the-badge&logo=instagram&logoColor=white"></a>
<a href="https://www.tiktok.com/@homekitisrael"><img alt="TikTok" src="https://img.shields.io/badge/TikTok-000000?style=for-the-badge&logo=tiktok&logoColor=white"></a>

</div>
<!-- community-links:end -->

## English

### What you get
| State of the PC | What Apple Home shows |
|---|---|
| Fully off (shut down / hibernated) | TV **off** |
| Awake | TV **on**, input **Windows** |
| Screen off (Windows still running) | TV **on**, input **Screen off** |
| Asleep (Windows sleep) | TV **on**, input **Sleep** |

Inputs are also buttons: **Screen off** (turns off only the monitor), **Sleep**, **Restart**, **Hibernate**, **Lock**, and your own **apps**. The iPhone volume buttons control volume and mute. The Remote in Control Center sends play/pause, next/previous, arrows, select and back to the PC.

### Step by step
1. **Install the plugin** in Homebridge UI (search `homebridge-winpc-tv`), or run `sudo npm install -g homebridge-winpc-tv --unsafe-perm`.
2. **Configure it** (Plugins > Homebridge WinPC TV > Settings): name, the PC's **MAC address** and a **fixed IP address**. Save and restart Homebridge.
3. **Add the TV** in the Home app: Add Accessory > More options, choose the TV and use the Homebridge pairing code. (Existing users upgrading from 1.x keep the same accessory.)
4. **Install the Windows helper.** In Homebridge UI open **Plugins > Homebridge WinPC TV > Settings** and press **Show the command** in the *Windows helper install command* box, then **Copy**. It looks like:
   `irm "http://192.168.1.5:8766/install.ps1?key=..." | iex`
   The command holds your secret key, so it is shown only there and never in the Homebridge log. Do not share it.
   On the PC, right-click Start, choose **Terminal (Admin)** or **Windows PowerShell (Admin)**, paste that line and press Enter. It downloads the helper, opens the firewall for the local network only, and starts it at every sign-in.
5. **Check:** the TV in Home should show the real state. Put the PC to sleep from the Sleep input and watch it change.

📢 **Stay updated:** follow the [WhatsApp channel](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M) for new plugins and updates. Also on [Instagram](https://www.instagram.com/homekitisrael) and [TikTok](https://www.tiktok.com/@homekitisrael).

### Windows settings that matter
- **Wake-on-LAN:** enable it in the BIOS and in the network adapter (Power Management: "Allow this device to wake the computer" and "Only allow a magic packet").
- **Waking from sleep needs the network to stay alive.** If waking fails, in the adapter's Advanced tab enable *Wake on Magic Packet*.
- **Turning on from fully off** needs Windows to sign in by itself, because the helper starts at sign-in (use automatic sign-in, or accept that the helper starts after you sign in).
- A PC that is **asleep cannot answer**, so Home keeps "Sleep" until the PC reports it woke up or shut down. If you hibernate by hand and Home still says Sleep, set **Treat long sleep as OFF** in Advanced.

### Updating from 2.0
After updating the plugin to 2.1, **run the install command from step 4 again** on the PC, so the helper learns the new Screen off command. Until then the Homebridge log shows a reminder.

### Apps as inputs
In settings add apps (name + program path or a link like `steam://open/bigpicture`). Run the install command again after changing apps.

### Old Airytec mode
Configs from 1.x that have a username keep working in the old mode (two states only). To move to the helper, set **Mode** to *Windows helper*, restart, run the install command, and you can uninstall Airytec.

### Remove the helper
In the settings screen open **Remove the helper** under the install command, copy that line and run it in an Administrator PowerShell.

### Security
The helper only accepts requests with the secret key and only from your local network. Do not expose ports 8765/8766 to the internet.

### Support
Free and made with love. If it helps you, [PayPal](https://paypal.me/orenasher) is appreciated. Questions? Join the WhatsApp channel and community above.

---

## עברית

### מה מקבלים
| מצב המחשב | מה מוצג ב-Apple Home |
|---|---|
| כבוי לגמרי (כיבוי / תרדמת) | טלוויזיה **כבויה** |
| ער | טלוויזיה **דולקת**, כניסה **Windows** |
| מסך כבוי (Windows ממשיך לעבוד) | טלוויזיה **דולקת**, כניסה **Screen off** |
| ישן (שינה של Windows) | טלוויזיה **דולקת**, כניסה **Sleep** |

גם הכניסות הן כפתורים: **Screen off** (מכבה רק את המסך), **Sleep**, **Restart**, **Hibernate**, **Lock** ו**אפליקציות** משלכם. כפתורי עוצמת הקול באייפון שולטים בעוצמה ובהשתקה. השלט במרכז הבקרה שולח למחשב ניגון/השהיה, הבא/קודם, חיצים, אישור וחזרה.

### שלב אחרי שלב
1. **התקינו את הפלאגין** ב-Homebridge UI (חפשו `homebridge-winpc-tv`), או הריצו `sudo npm install -g homebridge-winpc-tv --unsafe-perm`.
2. **הגדירו** (Plugins > Homebridge WinPC TV > Settings): שם, **כתובת MAC** של המחשב ו**כתובת IP קבועה**. שמרו והפעילו מחדש את Homebridge.
3. **הוסיפו את הטלוויזיה** באפליקציית Home: הוספת אביזר > אפשרויות נוספות, בחרו את הטלוויזיה והזינו את קוד ההתאמה של Homebridge. (מי שמשדרג מגרסה 1.x נשאר עם אותו אביזר.)
4. **התקינו את סקריפט ה-Windows.** ב-Homebridge UI פתחו **Plugins > Homebridge WinPC TV > Settings**, ובתיבה *פקודת ההתקנה של סקריפט ה-Windows* לחצו **הצג את הפקודה** ואז **העתק**. היא נראית כך:
   `irm "http://192.168.1.5:8766/install.ps1?key=..." | iex`
   הפקודה כוללת את המפתח הסודי שלכם, ולכן היא מוצגת רק שם ולא ביומן של Homebridge. אל תשתפו אותה.
   במחשב: קליק ימני על כפתור ההתחלה, **Terminal (Admin)** או **Windows PowerShell (Admin)**, הדביקו את השורה ולחצו Enter. הסקריפט יורד, פותח את חומת האש לרשת הביתית בלבד, ומתחיל לרוץ בכל כניסה למחשב.
5. **בדיקה:** הטלוויזיה ב-Home אמורה להראות את המצב האמיתי. שלחו את המחשב לשינה מהכניסה Sleep וראו שהסטטוס מתעדכן.

📢 **רוצים להתעדכן?** עקבו אחרי [ערוץ הוואטסאפ](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M) לפלאגינים חדשים ועדכונים. עקבו גם ב[אינסטגרם](https://www.instagram.com/homekitisrael) וב[טיקטוק](https://www.tiktok.com/@homekitisrael).

### הגדרות Windows שחשובות
- **Wake-on-LAN:** להפעיל ב-BIOS ובכרטיס הרשת (ניהול צריכת חשמל: "Allow this device to wake the computer" ו-"Only allow a magic packet").
- **התעוררות משינה דורשת שהרשת תישאר חיה.** אם ההתעוררות לא עובדת, בלשונית Advanced של כרטיס הרשת הפעילו *Wake on Magic Packet*.
- **הדלקה ממצב כבוי לגמרי** דורשת ש-Windows תיכנס לחשבון לבד, כי הסקריפט מתחיל בכניסה (הפעילו כניסה אוטומטית, או שהסקריפט יתחיל רק אחרי שתיכנסו).
- מחשב **ישן לא יכול לענות**, ולכן Home נשאר ב-Sleep עד שהמחשב מדווח שהתעורר או כבה. אם עשיתם תרדמת ידנית ו-Home עדיין אומר Sleep, הגדירו ב-Advanced **שינה ארוכה נחשבת כבוי**.

### עדכון מגרסה 2.0
אחרי שמעדכנים את הפלאגין ל-2.1, **מריצים שוב במחשב את פקודת ההתקנה משלב 4**, כדי שהסקריפט יכיר את פקודת Screen off החדשה. עד אז מופיעה תזכורת ביומן של Homebridge.

### אפליקציות ככניסות
בהגדרות מוסיפים אפליקציות (שם + נתיב לתוכנה או קישור כמו `steam://open/bigpicture`). אחרי שינוי אפליקציות מריצים שוב את פקודת ההתקנה.

### מצב Airytec הישן
הגדרות מגרסה 1.x עם שם משתמש ממשיכות לעבוד במצב הישן (שני מצבים בלבד). למעבר לסקריפט: בחרו ב-**Mode** את *Windows helper*, הפעילו מחדש, הריצו את פקודת ההתקנה, ואז אפשר להסיר את Airytec.

### הסרת הסקריפט
במסך ההגדרות, מתחת לפקודת ההתקנה, פתחו **הסרת הסקריפט**, העתיקו את השורה והריצו אותה ב-PowerShell כמנהל.

### אבטחה
הסקריפט מקבל רק בקשות עם המפתח הסודי ורק מהרשת הביתית. אל תפתחו את פורטים 8765/8766 לאינטרנט.

### תמיכה
חינמי ונעשה באהבה. אם זה עוזר לכם, תרומה ב-[PayPal](https://paypal.me/orenasher) תתקבל בשמחה. שאלות? הצטרפו לערוץ ולקהילה בוואטסאפ למעלה.

<!-- community-links-footer:start -->
## 📢 Community · קהילה

<div align="center">

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><img alt="Follow the WhatsApp channel" src="https://img.shields.io/badge/Follow%20the%20WhatsApp%20channel-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" height="64"></a>

</div>

**English** – Join **Apple Home Israel**, Israel's Apple Home community. The best way to stay in the loop is the **WhatsApp channel**: new plugins, updates and smart-home tips are posted there first.

| | Where | |
|:--:|---|---|
| ![](https://img.shields.io/badge/WhatsApp-25D366?style=flat-square&logo=whatsapp&logoColor=white) | **WhatsApp channel** – news first ⭐ | **[Follow](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)** |
| ![](https://img.shields.io/badge/WhatsApp-128C7E?style=flat-square&logo=whatsapp&logoColor=white) | WhatsApp community – questions and help | [Join](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5) |
| ![](https://img.shields.io/badge/Facebook-1877F2?style=flat-square&logo=facebook&logoColor=white) | Facebook group – Apple HomeKit Israel | [Join](https://www.facebook.com/share/g/1DbzBW7MWB/) |
| ![](https://img.shields.io/badge/Facebook-0866FF?style=flat-square&logo=facebook&logoColor=white) | Facebook page | [Like](https://www.facebook.com/share/18DkzAx47R/) |
| ![](https://img.shields.io/badge/Telegram-229ED9?style=flat-square&logo=telegram&logoColor=white) | Telegram channel | [Join](https://t.me/homekitisrael) |
| ![](https://img.shields.io/badge/Instagram-E4405F?style=flat-square&logo=instagram&logoColor=white) | Instagram | [Follow](https://www.instagram.com/homekitisrael) |
| ![](https://img.shields.io/badge/TikTok-000000?style=flat-square&logo=tiktok&logoColor=white) | TikTok | [Follow](https://www.tiktok.com/@homekitisrael) |

**עברית** – הצטרפו ל‑**בית חכם – Apple Home Israel**, קהילת הבית החכם של אפל בישראל. הדרך הכי טובה להתעדכן היא **ערוץ הוואטסאפ**: פלאגינים חדשים, עדכונים וטיפים מתפרסמים שם קודם.

| | איפה | |
|:--:|---|---|
| ![](https://img.shields.io/badge/WhatsApp-25D366?style=flat-square&logo=whatsapp&logoColor=white) | **ערוץ הוואטסאפ** – החדשות קודם כל ⭐ | **[עקבו](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)** |
| ![](https://img.shields.io/badge/WhatsApp-128C7E?style=flat-square&logo=whatsapp&logoColor=white) | הקהילה בוואטסאפ – שאלות ועזרה | [הצטרפו](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5) |
| ![](https://img.shields.io/badge/Facebook-1877F2?style=flat-square&logo=facebook&logoColor=white) | הקבוצה בפייסבוק – Apple HomeKit ישראל | [הצטרפו](https://www.facebook.com/share/g/1DbzBW7MWB/) |
| ![](https://img.shields.io/badge/Facebook-0866FF?style=flat-square&logo=facebook&logoColor=white) | הדף בפייסבוק | [לייק](https://www.facebook.com/share/18DkzAx47R/) |
| ![](https://img.shields.io/badge/Telegram-229ED9?style=flat-square&logo=telegram&logoColor=white) | ערוץ הטלגרם | [הצטרפו](https://t.me/homekitisrael) |
| ![](https://img.shields.io/badge/Instagram-E4405F?style=flat-square&logo=instagram&logoColor=white) | אינסטגרם | [עקבו](https://www.instagram.com/homekitisrael) |
| ![](https://img.shields.io/badge/TikTok-000000?style=flat-square&logo=tiktok&logoColor=white) | טיקטוק | [עקבו](https://www.tiktok.com/@homekitisrael) |
<!-- community-links-footer:end -->
