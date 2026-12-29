# Changelog · מה חדש

## 2.1.6

- 📢 **A bigger WhatsApp channel banner** – the **Apple Home Israel WhatsApp channel** is now big at the very top of the settings screen and the guide, and every link has its network's own logo: WhatsApp, Facebook, Telegram, Instagram and TikTok. Nothing changes in how the plugin works.
- 📢 **באנר גדול לערוץ הוואטסאפ** – **ערוץ הוואטסאפ של בית חכם – Apple Home Israel** מופיע עכשיו בגדול בראש מסך ההגדרות והמדריך, וליד כל קישור יש את הסמל של הרשת: וואטסאפ, פייסבוק, טלגרם, אינסטגרם וטיקטוק. בפעולת הפלאגין לא השתנה כלום.

## 2.1.5

- 🎨 **A new icon:** a glowing monitor with a power button and a sleep moon, in deep blue and purple. Nothing changes in how the plugin works.
- 🎨 **אייקון חדש:** מסך זוהר עם כפתור הפעלה וירח שינה, בגווני כחול וסגול. בפעולת הפלאגין לא השתנה כלום.

## 2.1.4

- ⏻ **Turned the PC on by mistake? Turn it off right away.** "Turn off" in Home now works while the PC is still waking up: the plugin remembers it and shuts the PC down as soon as it is awake.
- 🌙 **Hibernate shows as off.** Right after a hibernate command, the "sleep" signal Windows sends on its way down is ignored, so the TV in Home stays off instead of switching to "asleep".
- ⏻ **הדלקתם את המחשב בטעות? אפשר לכבות מיד.** "כיבוי" ב-Home עובד עכשיו גם בזמן שהמחשב עדיין מתעורר: הפלאגין זוכר את הבקשה ומכבה את המחשב ברגע שהוא ער.
- 🌙 **תרדמת מוצגת ככבוי.** מיד אחרי פקודת תרדמת, הפלאגין מתעלם מאות ה"שינה" ש-Windows שולח בדרך לכיבוי, כך שהטלוויזיה ב-Home נשארת כבויה ולא עוברת ל"ישן".

## 2.1.3

- 🛡️ **A wrong Wake-on-LAN port can no longer stop Homebridge.** A port outside 1–65535 is ignored with a warning in the log, and the default (9) is used.
- 🔧 **No surprise shutdowns.** When you turn off a sleeping PC, the plugin wakes it first and then shuts it down. If that wake fails, the request is now cancelled, so the next time the PC wakes up it stays on. Turning the TV on in Home also cancels a waiting shutdown.
- 🛡️ **פורט Wake-on-LAN שגוי כבר לא עוצר את Homebridge.** פורט מחוץ לטווח 1–65535 לא נלקח בחשבון: מופיעה אזהרה ביומן, ונעשה שימוש בברירת המחדל (9).
- 🔧 **בלי כיבויים מפתיעים.** כשמכבים מחשב ישן, הפלאגין מעיר אותו קודם ואז מכבה. אם ההערה נכשלת, הבקשה מבוטלת עכשיו, כך שבפעם הבאה שהמחשב מתעורר הוא נשאר דלוק. גם הדלקה של הטלוויזיה ב-Home מבטלת כיבוי שממתין.

## 2.1.2

- 🔒 **The secret key no longer appears in the Homebridge log.** The Windows helper install command, which holds the key, now lives in the settings screen: open the plugin settings, press **Show the command**, then **Copy**. Logs you share for help stay safe.
- 🗑️ The command that removes the helper is in the same box, under **Remove the helper**.
- 🌐 The new box is in English with a switch to Hebrew. Nothing changes for a helper that is already installed.
- 🔧 The "helper is outdated" reminder now appears only when the helper itself really changed, so a helper from 2.1.0 does not need reinstalling.
- 🔒 **המפתח הסודי כבר לא מופיע ביומן של Homebridge.** פקודת ההתקנה של סקריפט ה-Windows, שכוללת את המפתח, נמצאת עכשיו במסך ההגדרות: פותחים את הגדרות הפלאגין, לוחצים **הצג את הפקודה** ואז **העתק**. יומנים שאתם משתפים כשאתם מבקשים עזרה נשארים בטוחים.
- 🗑️ גם הפקודה שמסירה את הסקריפט נמצאת באותה תיבה, תחת **הסרת הסקריפט**.
- 🌐 התיבה החדשה באנגלית, עם מעבר לעברית. סקריפט שכבר מותקן במחשב ממשיך לעבוד בלי שינוי.
- 🔧 התזכורת "הסקריפט לא מעודכן" מופיעה עכשיו רק כשהסקריפט עצמו באמת השתנה, כך שסקריפט מגרסה 2.1.0 לא צריך התקנה מחדש.

## 2.1.1

- 🛡️ **Safer port settings.** `listenPort` and `agentPort` now accept only whole numbers from 1024 to 65535, both in the settings screen and in the code. An invalid value (for example 70000) no longer stops Homebridge: the plugin logs a warning and uses the default port instead.
- 🛡️ **הגדרות פורט בטוחות יותר.** `listenPort` ו-`agentPort` מקבלים עכשיו רק מספרים שלמים בין 1024 ל-65535, גם במסך ההגדרות וגם בקוד. ערך לא תקין (למשל 70000) כבר לא עוצר את Homebridge: הפלאגין כותב אזהרה ביומן ומשתמש בפורט ברירת המחדל.

## 2.1.0

- 🖥️ **New "Screen off" input:** turns off only the monitor while Windows keeps running (downloads, music and remote access go on). Pick **Windows** again, or move the mouse, to turn the screen back on.
- 🔎 **Four states in Apple Home:** off, awake (**Windows**), screen off (**Screen off**) and real Windows sleep (**Sleep**), so you can see the difference between a dark screen and a sleeping PC.
- 🔔 **Reminder in the log** when the helper on the PC is older than the plugin. After updating, run the install command on the PC once more.
- ⚙️ New setting **Show Screen off input** (on by default).
- 🖥️ **כניסה חדשה "Screen off":** מכבה רק את המסך, ו-Windows ממשיך לעבוד (הורדות, מוזיקה וגישה מרחוק ממשיכות). בוחרים שוב **Windows**, או מזיזים את העכבר, כדי להדליק את המסך.
- 🔎 **ארבעה מצבים ב-Apple Home:** כבוי, ער (**Windows**), מסך כבוי (**Screen off**) ושינה אמיתית של Windows (**Sleep**), כך שרואים את ההבדל בין מסך כבוי למחשב ישן.
- 🔔 **תזכורת ביומן** כשהסקריפט במחשב ישן יותר מהפלאגין. אחרי העדכון מריצים במחשב את פקודת ההתקנה פעם נוספת.
- ⚙️ הגדרה חדשה **Show Screen off input** (פעילה כברירת מחדל).

## 2.0.0

- ✨ **Three real states in Apple Home:** fully off = TV off; awake = TV on with input **Windows**; asleep (screen off or Windows sleep) = TV on with input **Sleep**.
- 🖥️ **Windows helper** (one PowerShell file) replaces Airytec Switch Off. Install it with a single command that the plugin prints in the Homebridge log.
- 🎛️ **Controls as TV inputs:** Sleep, Restart, Hibernate, Lock, plus your own **apps** (Steam, Chrome, any program or link).
- 🔊 **Volume and mute** with the iPhone volume buttons, and a **media remote** (play/pause, next/previous, arrows, select, back).
- ⏻ Turning the TV off in Home shuts down or hibernates the PC (your choice). Turning off a sleeping PC wakes it first, then shuts it down.
- ♻️ The old Airytec mode still works: existing configs keep running with no changes, and the accessory stays the same one in Home (no re-pairing).
- ✨ **שלושה מצבים אמיתיים ב-Apple Home:** כבוי לגמרי = הטלוויזיה כבויה; ער = טלוויזיה דולקת בכניסה **Windows**; ישן (מסך כבוי או שינה של Windows) = טלוויזיה דולקת בכניסה **Sleep**.
- 🖥️ **סקריפט Windows** (קובץ PowerShell אחד) מחליף את Airytec Switch Off. מתקינים אותו בפקודה אחת שהפלאגין מדפיס ביומן של Homebridge.
- 🎛️ **שליטה ככניסות בטלוויזיה:** שינה, הפעלה מחדש, תרדמת, נעילה, ובנוסף **אפליקציות** משלכם (Steam, Chrome, כל תוכנה או קישור).
- 🔊 **עוצמת קול והשתקה** מכפתורי העוצמה באייפון, ו**שלט מדיה** (ניגון והשהיה, הבא וקודם, חיצים, אישור וחזרה).
- ⏻ כיבוי הטלוויזיה ב-Home מכבה את המחשב או שולח אותו לתרדמת (לבחירתכם). כיבוי של מחשב ישן מעיר אותו קודם ואז מכבה.
- ♻️ מצב Airytec הישן עדיין עובד: הגדרות קיימות ממשיכות לעבוד בלי שינוי, והאביזר נשאר אותו אביזר ב-Home (בלי התאמה מחדש).

## 1.1.12

- 🎨 **A nicer community banner in the settings screen** – the links at the top of the settings are now colorful buttons instead of plain text, led by a big **Follow the WhatsApp channel** button, with the WhatsApp community, Facebook group and page, and Telegram below it. Nothing changes in how the plugin works.
- 🎨 **באנר קהילה יפה יותר במסך ההגדרות** – הקישורים בראש ההגדרות הם עכשיו כפתורים צבעוניים במקום טקסט רגיל, ובראשם כפתור גדול **עקבו אחרי ערוץ הוואטסאפ**, ומתחתיו הקהילה בוואטסאפ, הקבוצה והדף בפייסבוק והטלגרם. בפעולת הפלאגין לא השתנה כלום.

## 1.1.11

- 📢 **A new look for the community links** – a fresh banner at the top of the settings screen and in the guide, led by the **Apple Home Israel WhatsApp channel** (new plugins and updates are posted there first), plus the WhatsApp community, the Facebook group and page, and Telegram. Nothing changes in how the plugin works.
- 📢 **עיצוב חדש לקישורי הקהילה** – באנר חדש בראש מסך ההגדרות ובמדריך, ובמרכזו **ערוץ הוואטסאפ של בית חכם – Apple Home Israel** (פלאגינים חדשים ועדכונים מתפרסמים שם קודם), ולצידו הקהילה בוואטסאפ, הקבוצה והדף בפייסבוק והטלגרם. בפעולת הפלאגין לא השתנה כלום.

## 1.1.10

- 📰 **What's new, right in the settings screen** – after every update, the settings screen shows a "What's new" section at the bottom with the latest changes in English and Hebrew. The release notes in Homebridge UI now also carry the links to the Apple Home Israel WhatsApp community and channel. Nothing changes in how the plugin works.
- 📰 **מה חדש – ישר במסך ההגדרות** – אחרי כל עדכון מופיע בתחתית מסך ההגדרות קטע "מה חדש" עם השינויים האחרונים, באנגלית ובעברית. גם הערות העדכון ב‑Homebridge UI כוללות עכשיו את הקישורים לקהילה ולערוץ של בית חכם – Apple Home Israel בוואטסאפ. בפעולת הפלאגין לא השתנה כלום.

## 1.1.9

- 💬 **Join the Apple Home Israel community on WhatsApp** – links to the WhatsApp community and channel now appear at the top of the settings screen and in the guide. Get help with setup, ask questions and be the first to hear about new plugins and updates. Nothing changes in how the plugin works.
- 💬 **הצטרפו לקהילת בית חכם – Apple Home Israel בוואטסאפ** – קישורים לקהילה ולערוץ בוואטסאפ מופיעים עכשיו בראש מסך ההגדרות ובמדריך. מקבלים עזרה בהתקנה, שואלים שאלות ושומעים ראשונים על פלאגינים חדשים ועדכונים. בפעולת הפלאגין לא השתנה כלום.

## 1.1.8

- ✅ **Node.js 26 support** – the plugin is now marked compatible with Node 26 in Homebridge UI. No code changes.
- ✅ **תמיכה ב‑Node.js 26** – הפלאגין מסומן עכשיו כתואם ל‑Node 26 ב‑Homebridge UI. אין שינוי בקוד, והעדכון בטוח לחלוטין.

## 1.1.7

- New versions are published to npm straight from GitHub (verified, with provenance). Nothing changes in the plugin itself.
- גרסאות חדשות מתפרסמות ל‑npm ישירות מ‑GitHub (מאומת, עם מקור מוצהר). בפלאגין עצמו לא השתנה כלום.

