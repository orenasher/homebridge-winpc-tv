<p align="center"><img src="icon-512.png" width="120" alt=""></p>

# homebridge-winpc-tv

[![Donate](https://img.shields.io/badge/Donate-PayPal-blue?logo=paypal)](https://paypal.me/orenasher)

Windows PC as a single HomeKit Television accessory. Wake-on-LAN to turn on, Airytec Switch Off for shutdown/status. No external npm dependencies, no separate helper script.

<!-- community-links:start -->
> [!TIP]
> **💬 Apple Home Israel · בית חכם – the smart-home community on WhatsApp**
> Get help with setup, ask questions, share ideas, and be the first to hear about new plugins and updates.
>
> [![Join the WhatsApp community](https://img.shields.io/badge/WhatsApp-Join%20the%20community-25D366?logo=whatsapp&logoColor=white&style=for-the-badge)](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5) [![Follow the WhatsApp channel](https://img.shields.io/badge/WhatsApp-Follow%20the%20channel-128C7E?logo=whatsapp&logoColor=white&style=for-the-badge)](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)
>
> **💬 קהילת בית חכם – Apple Home Israel בוואטסאפ**
> עזרה בהתקנה, שאלות, רעיונות לאוטומציות – והכי חשוב: שומעים ראשונים על פלאגינים חדשים ועדכונים.
> 👥 **[הצטרפו לקהילה](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5)** · 📢 **[עקבו אחרי הערוץ](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)**
<!-- community-links:end -->

## Install

sudo npm install -g homebridge-winpc-tv --unsafe-perm
sudo systemctl restart homebridge


> 💬 **Need help?** Ask in the [WhatsApp community](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5) · 📢 [Follow the channel](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M) for new plugins and updates.

## Config example (platforms array in config.json)

platform: WinPCTV, devices: [{name, mac, ip, httpPort, username, password, pollInterval}]

See config.schema.json for all fields and their defaults.

## Support

If this plugin saves you time, you can buy me a coffee: [paypal.me/orenasher](https://paypal.me/orenasher). Thank you!

<!-- community-links-footer:start -->
## 💬 Community · קהילה

**English** – Join **Apple Home Israel**, the smart-home community on WhatsApp: help with setup, questions, automation ideas, and news about new plugins and updates first.

- 👥 [Join the WhatsApp community](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5)
- 📢 [Follow the WhatsApp channel](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)

**עברית** – הצטרפו לקהילת **בית חכם – Apple Home Israel** בוואטסאפ: עזרה בהתקנה, שאלות, רעיונות לאוטומציות, ושומעים ראשונים על פלאגינים חדשים ועדכונים.

- 👥 [הצטרפו לקהילה בוואטסאפ](https://chat.whatsapp.com/CeHGsakbDbu6c12ygPSpp5)
- 📢 [עקבו אחרי הערוץ בוואטסאפ](https://whatsapp.com/channel/0029VaLzt1m77qVO7DFHaY2M)
<!-- community-links-footer:end -->
