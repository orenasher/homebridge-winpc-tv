<p align="center"><img src="icon-512.png" width="120" alt=""></p>

# homebridge-winpc-tv

[![Donate](https://img.shields.io/badge/Donate-PayPal-blue?logo=paypal)](https://paypal.me/orenasher)

Windows PC as a single HomeKit Television accessory. Wake-on-LAN to turn on, Airytec Switch Off for shutdown/status. No external npm dependencies, no separate helper script.

<!-- community-links:start -->
<div align="center">

<h3>📢 Apple Home Israel · בית חכם</h3>

<b>New plugins, updates and smart-home tips – first on the WhatsApp channel</b><br>
<b>פלאגינים חדשים, עדכונים וטיפים לבית החכם – קודם כל בערוץ הוואטסאפ</b>

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><img alt="Follow the WhatsApp channel" src="https://img.shields.io/badge/Follow%20the%20WhatsApp%20channel-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" height="46"></a>

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><b>👈 לחצו כאן ועקבו אחרי הערוץ בוואטסאפ 👉</b></a>

<a href="https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5"><img alt="WhatsApp community" src="https://img.shields.io/badge/WhatsApp%20community-128C7E?style=for-the-badge&logo=whatsapp&logoColor=white"></a>
<a href="https://www.facebook.com/share/g/1DbzBW7MWB/"><img alt="Facebook group" src="https://img.shields.io/badge/Facebook%20group-1877F2?style=for-the-badge&logo=facebook&logoColor=white"></a>
<a href="https://www.facebook.com/share/18DkzAx47R/"><img alt="Facebook page" src="https://img.shields.io/badge/Facebook%20page-0866FF?style=for-the-badge&logo=facebook&logoColor=white"></a>
<a href="https://t.me/homekitisrael"><img alt="Telegram" src="https://img.shields.io/badge/Telegram-229ED9?style=for-the-badge&logo=telegram&logoColor=white"></a>

<sub>👥 קהילה בוואטסאפ · 👍 קבוצה בפייסבוק · 📘 דף בפייסבוק · ✈️ טלגרם</sub>

</div>
<!-- community-links:end -->

## Install

sudo npm install -g homebridge-winpc-tv --unsafe-perm
sudo systemctl restart homebridge


> 📢 **Stay updated:** [follow the WhatsApp channel](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M) for new plugins and updates first. Need help? Ask in the [WhatsApp community](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5), the [Facebook group](https://www.facebook.com/share/g/1DbzBW7MWB/) or on [Telegram](https://t.me/homekitisrael).

## Config example (platforms array in config.json)

platform: WinPCTV, devices: [{name, mac, ip, httpPort, username, password, pollInterval}]

See config.schema.json for all fields and their defaults.

## Support

If this plugin saves you time, you can buy me a coffee: [paypal.me/orenasher](https://paypal.me/orenasher). Thank you!

<!-- community-links-footer:start -->
## 📢 Community · קהילה

<div align="center">

<a href="https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M"><img alt="Follow the WhatsApp channel" src="https://img.shields.io/badge/Follow%20the%20WhatsApp%20channel-25D366?style=for-the-badge&logo=whatsapp&logoColor=white" height="46"></a>

</div>

**English** – Join **Apple Home Israel**, Israel's Apple Home community. The best way to stay in the loop is the **WhatsApp channel**: new plugins, updates and smart-home tips are posted there first.

| | Where | |
|:--:|---|---|
| 📢 | **WhatsApp channel** – news first ⭐ | **[Follow](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)** |
| 👥 | WhatsApp community – questions and help | [Join](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5) |
| 👍 | Facebook group – Apple HomeKit Israel | [Join](https://www.facebook.com/share/g/1DbzBW7MWB/) |
| 📘 | Facebook page | [Like](https://www.facebook.com/share/18DkzAx47R/) |
| ✈️ | Telegram channel | [Join](https://t.me/homekitisrael) |

**עברית** – הצטרפו ל‑**בית חכם – Apple Home Israel**, קהילת הבית החכם של אפל בישראל. הדרך הכי טובה להתעדכן היא **ערוץ הוואטסאפ**: פלאגינים חדשים, עדכונים וטיפים מתפרסמים שם קודם.

| | איפה | |
|:--:|---|---|
| 📢 | **ערוץ הוואטסאפ** – החדשות קודם כל ⭐ | **[עקבו](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)** |
| 👥 | הקהילה בוואטסאפ – שאלות ועזרה | [הצטרפו](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5) |
| 👍 | הקבוצה בפייסבוק – Apple HomeKit ישראל | [הצטרפו](https://www.facebook.com/share/g/1DbzBW7MWB/) |
| 📘 | הדף בפייסבוק | [לייק](https://www.facebook.com/share/18DkzAx47R/) |
| ✈️ | ערוץ הטלגרם | [הצטרפו](https://t.me/homekitisrael) |
<!-- community-links-footer:end -->
