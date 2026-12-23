=== Futels ===
Contributors: futels
Tags: weather, bangladesh, scam, bangla
Requires at least: 5.8
Tested up to: 6.7
Requires PHP: 7.4
Stable tag: 0.2.0
License: GPLv2 or later

Bangladesh weather for any union or district, and a scam check box for your readers, from Futels.

== Description ==

* `[futels_climate place="u2433" lang="bn"]`: weather now and the coming days for a union, paurashava or city area, in Bangla or English. Choose yours at https://www.futels.com/developers#weather-box to get its id. `[futels_climate district="sylhet"]` shows a district's town. The box keeps itself up to date. Free. Also a sidebar widget.
* `[futels_scam_check lang="bn"]`: readers paste an SMS or link and Futels Shield says whether it looks like a bKash/Nagad, OTP or prize scam. Needs a Futels API key (paid plan), saved in Settings > Futels.

The weather comes from MET Norway (CC BY 4.0) through Futels Climate. The scam check sends the pasted text from your server to www.futels.com to be checked; Futels does not store it.

== Installation ==

1. Plugins > Add New > Upload Plugin, choose futels-wordpress.zip, then Activate.
2. Choose your union or district in Settings > Futels.
3. Put `[futels_climate]` on any page, or add the "Futels Climate weather" widget.
4. For the scam check, save your API key in Settings > Futels.

== Changelog ==

= 0.2.0 =
* Weather for every union, paurashava and city area (`place`), not only the districts.
* The weather box keeps itself up to date.

= 0.1.0 =
* First version.
