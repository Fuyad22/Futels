// Builds the list of places Futels Climate can give a forecast for, below the 64 districts: every union, paurashava
// and city area of Bangladesh, with its Bangla name and a point inside it.
//
//   node --experimental-strip-types --disable-warning=ExperimentalWarning scripts/build-unions.mjs
//   (needs the internet: it reads the open list from GitHub)
//
// From two open sources:
//  - Names: nuhil/bangladesh-geocode (MIT licence, public/data/bd-unions-license.txt must stay with the data), the 4,541 unions with Bangla names and official BBS codes.
//  - Where they are: src/data/bd-places.json, the BBS boundaries from geoBoundaries (CC BY 3.0 IGO), which also have
//    the paurashavas and the city wards. Wards are grouped into their thana: the forecast can't tell wards apart.
//
// Writes:
//  - src/data/bd-unions.json     for the server: every place with its point, and which place each boundary is.
//  - public/data/bd-unions.json  for the pickers (website, Chrome extension) and the Android app: ids and names.
//
// A place's id is permanent: it is in people's saved choices, in links and in the weather boxes on other sites. Unions
// keep the id of the open list (u2433); the others are numbered once, and later runs read the numbers back from the
// file written before.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const LIST = "https://raw.githubusercontent.com/nuhil/bangladesh-geocode/708b2db722bef3d79776f43551e01ac03d999fd3";
const OUT = "src/data/bd-unions.json";
const OUT_PUBLIC = "public/data/bd-unions.json";

async function table(name) {
  const res = await fetch(`${LIST}/${name}/${name}.json`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return (await res.json()).find((x) => x.type === "table").data;
}
const [allUnions, upazilas, listDistricts] = await Promise.all([table("unions"), table("upazilas"), table("districts")]);
const boundaries = JSON.parse(readFileSync("src/data/bd-places.json", "utf8"));
const { units, scale } = boundaries;
const { DISTRICTS } = await import("../src/lib/climate/districts.ts");

// ---------- corrections to the open list ----------

// Unions listed twice (under the old and the new upazila, or by mistake), and one that doesn't exist.
const DROP = new Set(["159", "160", "161", "162", "163", "164", "165", "166", "665", "666", "670", "673", "676", "2353", "2546", "2780", "3686"]);
const SAME = { 185: "159", 187: "161", 188: "162", 189: "163", 191: "165", 192: "166", 810: "665", 811: "666", 812: "670", 813: "673", 814: "676" };
// Upazilas made since 2014 whose unions the list still has under the old one.
const MOVE = {
  Naldanga: ["1285", "1286", "1287", "1288", "1289"],
  Eidgaon: ["815", "816", "817", "818", "819"],
  Madhyanagar: ["2744", "2745", "2746", "2747"],
  Dasar: ["3478", "3481", "3483", "3485", "3487"],
  Shayestaganj: ["2670", "2671"],
  Guimara: ["911", "918"],
};
// Unions without a position in the list: the boundary they are, by its name and upazila there.
const LINK = {
  6: "Isab Pur/Debidwar", 11: ["Dakshin Dhamti/Debidwar", "Uttar Dhamti/Debidwar"], 29: "Uttar Payalgachha/Barura", 41: "Joyag (dakshin Bara Karai)/Chandina",
  49: "Atbar Pur (Paschim Chandina)/Chandina", 65: "Uttar Daudkandi/Daudkandi", 93: "Laksam/Laksam", 129: ["Kalir Bazar (Dakshin)/Comilla Adarsha Sadar", "Kalir Bazar (Uttar)/Comilla Adarsha Sadar"],
  151: "Uttar Hawla/Manoharganj", 156: "Purba Jorekaran/Comilla Sadar Dakshin", 186: "Baghmara/Comilla Sadar Dakshin", 190: "Belghar/Comilla Sadar Dakshin", 227: "Baksh Mohammad/Parshuram",
  241: "Purba Talsahar/Brahmanbaria Sadar", 242: "Dakshin Natai/Brahmanbaria Sadar", 244: "Dakshin Shuhilpur/Brahmanbaria Sadar", 274: "Uttar Panisar/Sarail", 283: "Paschim Talsahar/Ashuganj",
  290: "Uttar Akhaura/Akhaura", 291: "Dakshin Akhaura/Akhaura", 318: ["Paschim Saifullakandi/Banchharampur", "Purba Saifullakandi/Banchharampur"], 328: "Uttar Ichhapur/Bijoynagar",
  332: "Dakshin Singerbil/Bijoynagar", 476: "Dakshin Algi Durgapur/Haim Char", 496: "Uttar Suchi Para/Shahrasti", 497: "Dakshin Suchi Para/Shahrasti", 510: "Sakhua/Chandpur Sadar", 604: "Char Alexandar/Ramgati",
  621: "Rangunia/Rangunia", 628: "Chandraghona Kadamtali/Rangunia", 822: "Patali Machhuakhali/Cox's Bazar Sadar", 882: "St.Martin Dwip/Teknaf", 918: "Beimar/Matiranga", 928: "Ghandung/Naikhongchhari",
  1049: "Lakshmikundi/Ishwardi", 1107: "Kalai Majh Para/Kahaloo", 1224: "Dharmapur (Pananagar)/Durgapur", 1322: "Ishwardi/Lalpur", 1329: "Arjunpur Boromhati/Lalpur", 1349: "Khetlal/Khetlal", 1466: "Kusumba/Manda",
  1481: "Raninagar/Raninagar", 1592: "Diara/Kotwali", 1730: "Chanchari/Kalia", 1764: "Howli/Damurhuda", 1895: "Jugipole/Khan Jahan Ali", 1900: "T. S. Bahirdia/Rupsa", 1934: "Laudubi/Dacope",
  1973: "Dakshin Khali Union/Sarankhola", 2075: "S.k.b.(sundarpur)/Maheshpur", 2164: "Khaprabhanga/Kala Para", 2185: "Kalyankalas/Galachipa", 2200: "Purba Deulbaridobra/Nazirpur", 2210: "Chira Para Parsaturia/Kawkhali",
  2242: "Nesarabad (Swarupkati)/Nesarabad (Swarupkati)", 2267: "Agarpur/Babuganj", 2280: "Shikarpur/Wazirpur", 2437: "Omarpur/Balaganj", 2440: "Boaljur Bazar/Balaganj", 2441: "Burunga/Balaganj", 2444: "Osmanpur/Balaganj",
  2488: "Amura/Golabganj", 2506: "Paschim Lakshmip Rasad/Kanaighat", 2508: "Paschim Dighirpar/Kanaighat", 2607: "Purba Juri/Juri", 2609: "Purba Bara Bakhair/Nabiganj", 2707: "Dakshin Islampur/Chhatak",
  2711: "Saidergaon/Chhatak", 2723: "Haldipur/Jagannathpur", 2725: "Syed Pur/Jagannathpur", 2730: "Dakshin Dowarabazar/Dowarabazar", 2741: "Uttar Badaghat/Tahirpur", 2753: "Dakshin  Sukhairrajapur/Dharampasha",
  2918: "Bara Krishnagar/Zanjira", 2933: "Digar Mahishkhali/Bhedarganj", 2937: "Tarabunia/Bhedarganj", 3053: "Bekra/Nagarpur", 3071: "Danya/Tangail Sadar", 3099: "Elongjuri/Itna", 3215: "Lesraganj/Harirampur",
  3279: "Banagram/Savar", 3392: "Arial/Tongibari", 3592: "Parameshwardi/Boalmari", 3670: "Benghari Banagram/Boda", 3688: "Bhojanpur Debnagar/Tentulia", 3745: "Eluary/Fulbari", 3909: "Khurda Kamarpur/Sadullapur", 4055: "Kursha/Taraganj",
  4065: "Badarganj/Badarganj", 4103: "Kaunia Bala Para/Kaunia", 4111: "Chhaola/Pirgachha", 4197: "Rauha Betmari/Sherpur Sadar", 4229: "Baneshwardi/Nakla", 4239: "Hatibandha Malijhikanda/Jhenaigati",
  4296: "Char Ishwardia/Mymensingh Sadar", 4479: "Roailbari/Kendua", 4538: "Rauha/Netrokona Sadar", 492: "Tamta Paschim/Shahrasti", 493: "Tamta Purba/Shahrasti",
};
// Boundaries that are in no list: older unions, and the Sundarbans' forest ranges.
const EXTRA = {
  "Araihazar/Araihazar": "আড়াইহাজার", "Bagha/Golabganj": "বাঘা", "Beani Bazar/Beani Bazar": "বিয়ানীবাজার", "Birhati/Bhuapur": "বীরহাটি", "Chamta/Naria": "চামটা", "Chandnandi/Hatiya": "চানন্দী",
  "Chandpai Range/Mongla": "সুন্দরবন, চাঁদপাই রেঞ্জ", "Chauddagram/Chauddagram": "চৌদ্দগ্রাম", "Dakshin Banchharampur/Banchharampur": "দক্ষিণ বাঞ্ছারামপুর", "Debidwar/Debidwar": "দেবিদ্বার", "Deora/Barura": "দেওড়া",
  "Dhanbari/Dhanbari": "ধনবাড়ী", "Dharmapur/Satkania": "ধর্মপুর", "Dhurung/Fatikchhari": "ধুরুং", "Digghapar/Sandwip": "দীর্ঘাপাড়", "Elenga/Kalihati": "এলেঙ্গা", "Fatullah (part)/Narayanganj Sadar": "ফতুল্লা",
  "Gangapur/Burhanuddin": "গঙ্গাপুর", "Gariber Char/Gosairhat": "গরীবের চর", "Harni/Hatiya": "হরণী", "Hassan Nagar/Burhanuddin": "হাসাননগর", "Homna Union/Homna": "হোমনা", "Jagati/Kushtia Sadar": "জগতি",
  "Kaliganj/Kaliganj": "কালীগঞ্জ", "Katiadi/Katiadi": "কটিয়াদী", "Khiram/Fatikchhari": "খিরাম", "Khulna Range/Dacope": "সুন্দরবন, খুলনা রেঞ্জ", "Lakhyarchar/Chakaria": "লক্ষ্যারচর", "Mandari/Lakshmipur Sadar": "মান্দারী",
  "Mirzapur/Roypura": "মির্জাপুর", "Munotosh/Bhangura": "মন্ডতোষ", "Nalian Range/Koyra": "সুন্দরবন, নলিয়ান রেঞ্জ", "Nangalkot/Nangalkot": "নাঙ্গলকোট", "Padua/Rangunia": "পদুয়া", "Paschim Ujan Char/Banchharampur": "পশ্চিম উজানচর",
  "Purba Barabheola/Chakaria": "পূর্ব বড় ভেওলা", "Purba Rupasdi/Banchharampur": "পূর্ব রূপসদী", "Radhanagar/Roypura": "রাধানগর", "Rangamatia/Fatikchhari": "রাঙ্গামাটিয়া", "Sachra/Burhanuddin": "সাচড়া", "Sadasardi/Araihazar": "সাদাসদী",
  "Satkhira Range/Shyamnagar": "সুন্দরবন, সাতক্ষীরা রেঞ্জ", "Sharankhola Range/Sarankhola": "সুন্দরবন, শরণখোলা রেঞ্জ", "Sindukchari/Mahalchhari": "সিন্দুকছড়ি", "Suagram/Kotali Para": "শুয়াগ্রাম", "Sujanagar/Sujanagar": "সুজানগর",
  "Sultanganj (Part)/Shajahanpur": "সুলতানগঞ্জ", "Tabgi/Burhanuddin": "টবগী", "Ujirpur/Chauddagram": "উজিরপুর", "Ulta Chari/Panchhari": "উল্টাছড়ি",
};
// Paurashavas not named after their upazila. "/Upazila" alone is one whose boundary has no name of its own.
const TOWNS = {
  "Arani/Bagha": "আড়ানী", "Banpara/Baraigram": "বনপাড়া", "Baroiar Hat/Mirsharai": "বারইয়ারহাট", "Basurhat/Companiganj": "বসুরহাট", "Benapole/Sharsha": "বেনাপোল", "Bhabanigonj/Baghmara": "ভবানীগঞ্জ", "Chalna/Dacope": "চালনা",
  "Chapai Nababganj/Nawabganj Sadar": "চাঁপাইনবাবগঞ্জ", "Chaumohani/Begumganj": "চৌমুহনী", "Comilla/Comilla Adarsha Sadar": "কুমিল্লা", "Darshana/Damurhuda": "দর্শনা", "Ghorashal/Palash": "ঘোড়াশাল", "Gopalpur/Lalpur": "গোপালপুর",
  "Jessore/Kotwali": "যশোর", "Kadam Rasul/Bandar": "কদমরসুল", "Kakanhat/Godagari": "কাঁকনহাট", "Kanchan/Rupganj": "কাঞ্চন", "Katakhali/Paba": "কাটাখালী", "Kesharhat/Mohanpur": "কেশরহাট", "Madhabdi/Narsingdi Sadar": "মাধবদী",
  "Matlab/Matlab Dakshin": "মতলব", "Mirkadim/Munshiganj Sadar": "মীরকাদিম", "Mongla Port/Mongla": "মোংলা", "Mundumala/Tanore": "মুন্ডুমালা", "Naldanga/Natore Sadar": "নলডাঙ্গা", "Noahata/Paba": "নওহাটা", "Noakhali/Noakhali Sadar (Sudharam)": "নোয়াখালী",
  "Noapara/Abhaynagar": "নওয়াপাড়া", "Nozipur/Patnitala": "নজিপুর", "Rahanpur/Gomastapur": "রহনপুর", "Santahar/Adamdighi": "সান্তাহার", "Sengarchar/Matlab Uttar": "ছেংগারচর", "Setabganj/Bochaganj": "সেতাবগঞ্জ",
  "Shayestagang/Habiganj Sadar": "শায়েস্তাগঞ্জ", "Siddirganj/Narayanganj Sadar": "সিদ্ধিরগঞ্জ", "Tahirpur/Baghmara": "তাহেরপুর", "Tarabo/Rupganj": "তারাব", "Tongi/Gazipur Sadar": "টঙ্গী",
  "/Kaunia": ["হারাগাছ", "Haragachh"], "/Nesarabad (Swarupkati)": ["স্বরূপকাঠি", "Swarupkathi"],
};
// Paurashavas that are city corporations now.
const CITIES = new Set(["Gazipur/Gazipur Sadar", "Tongi/Gazipur Sadar", "Narayanganj/Narayanganj Sadar", "Siddirganj/Narayanganj Sadar", "Kadam Rasul/Bandar", "Comilla/Comilla Adarsha Sadar", "Comilla Dakshin/Comilla Sadar Dakshin", "/Rangpur Sadar", "Mymensingh/Mymensingh Sadar"]);
// The metropolitan thanas, whose wards become one place each.
const THANAS = {
  Dhaka: { Adabor: "আদাবর", Badda: "বাড্ডা", Bangshal: "বংশাল", "Biman Bandar": "বিমানবন্দর", Cantonment: "ক্যান্টনমেন্ট", "Chak Bazar": "চকবাজার", Dakshinkhan: "দক্ষিণখান", "Darus Salam": "দারুস সালাম", Demra: "ডেমরা", Dhanmondi: "ধানমন্ডি",
    Gendaria: "গেন্ডারিয়া", Gulshan: "গুলশান", Hazaribagh: "হাজারীবাগ", Jatrabari: "যাত্রাবাড়ী", Kadamtali: "কদমতলী", Kafrul: "কাফরুল", Kalabagan: "কলাবাগান", "Kamrangir Char": "কামরাঙ্গীরচর", Khilgaon: "খিলগাঁও", Khilkhet: "খিলক্ষেত",
    Kotwali: "কোতোয়ালী", Lalbagh: "লালবাগ", Mirpur: "মিরপুর", Mohammadpur: "মোহাম্মদপুর", Motijheel: "মতিঝিল", "New Market": "নিউ মার্কেট", Pallabi: "পল্লবী", Paltan: "পল্টন", Ramna: "রমনা", Rampura: "রামপুরা", Sabujbagh: "সবুজবাগ",
    "Shah Ali": "শাহ আলী", Shahbagh: "শাহবাগ", "Sher-e-bangla Nagar": "শেরেবাংলা নগর", Shyampur: "শ্যামপুর", Sutrapur: "সূত্রাপুর", Tejgaon: "তেজগাঁও", "Tejgaon Ind. Area": ["তেজগাঁও শিল্পাঞ্চল", "Tejgaon Industrial Area"], Turag: "তুরাগ",
    "Uttar Khan": "উত্তরখান", Uttara: "উত্তরা" },
  Chattogram: { Bakalia: "বাকলিয়া", "Bayejid Bostami": "বায়েজিদ বোস্তামী", Chandgaon: "চান্দগাঁও", "Chittagong Port": ["চট্টগ্রাম বন্দর", "Chattogram Port"], "Double Mooring": "ডবলমুরিং", Halishahar: "হালিশহর", Khulshi: "খুলশী", Kotwali: "কোতোয়ালী",
    Pahartali: "পাহাড়তলী", Panchlaish: "পাঁচলাইশ", Patenga: "পতেঙ্গা" },
  Khulna: { Daulatpur: "দৌলতপুর", Khalishpur: "খালিশপুর", "Khan Jahan Ali": "খানজাহান আলী", "Khulna Sadar": "খুলনা সদর", Sonadanga: "সোনাডাঙ্গা" },
  Rajshahi: { Boalia: "বোয়ালিয়া", Matihar: "মতিহার", Rajpara: "রাজপাড়া", "Shah Makhdum": "শাহ মখদুম" },
};
const METROS = { Dhaka: ["ঢাকা মহানগর", "Dhaka city"], Chattogram: ["চট্টগ্রাম মহানগর", "Chattogram city"], Khulna: ["খুলনা মহানগর", "Khulna city"], Rajshahi: ["রাজশাহী মহানগর", "Rajshahi city"] };
// Wards of two cities lie in an ordinary upazila; they become one place there.
const WARD_CITIES = { "Barisal Sadar (Kotwali)": ["বরিশাল সিটি", "Barishal city"], "Sylhet Sadar": ["সিলেট সিটি", "Sylhet city"] };

// ---------- names ----------

/** Everyday spellings, without the list's brackets, abbreviations and stray characters. */
function bangla(raw) {
  return raw.normalize("NFC").replace(/[\u200b-\u200f]/g, "")
    .replace(/[()]/g, " ").replace(/উঃ/g, "উত্তর").replace(/দঃ/g, "দক্ষিণ").replace(/পঃ/g, "পশ্চিম")
    .replace(/দক্ষিন/g, "দক্ষিণ").replace(/পুর্ব/g, "পূর্ব").replace(/লক্ষী/g, "লক্ষ্মী").replace(/নারায়ন/g, "নারায়ণ").replace(/ব্রাহ্মন/g, "ব্রাহ্মণ").replace(/সুনদর/g, "সুন্দর").replace(/গংগা/g, "গঙ্গা")
    .replace(/^[০-৯]+/, "").replace(/\s+[০-৯]+$/, "").replace(/\s*,\s*/g, ", ").replace(/\s+/g, " ").trim();
}
const english = (raw) => raw.replace(/\s*\((part|Part)\)\s*$/, "").replace(/\s+(Union|U\/C|Paurashava?)$/i, "").replace(/\s+/g, " ").trim();

// ---------- geometry ----------

const insideRing = (x, y, r) => {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
};
const inUnit = (u, x, y) => x >= u.b[0] && x <= u.b[2] && y >= u.b[1] && y <= u.b[3] && u.p.some(([outer, ...holes]) => insideRing(x, y, outer) && !holes.some((h) => insideRing(x, y, h)));
const unitAt = (lat, lon) => units.findIndex((u) => inUnit(u, lon * scale, lat * scale));
function ringCentre(r) {
  let a = 0, x = 0, y = 0;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const f = r[j] * r[i + 1] - r[i] * r[j + 1];
    a += f; x += (r[j] + r[i]) * f; y += (r[j + 1] + r[i + 1]) * f;
  }
  return { area: Math.abs(a / 2), x: x / (3 * a), y: y / (3 * a) };
}
/** A point inside a boundary: its centre, or if the shape bends around it, the inside point nearest to the centre. */
function pointIn(u) {
  const c = u.p.map(([outer]) => ringCentre(outer)).sort((a, b) => b.area - a.area)[0];
  if (inUnit(u, c.x, c.y)) return { ...c };
  let best = null;
  for (let i = 1; i < 60; i++) for (let j = 1; j < 60; j++) {
    const x = u.b[0] + ((u.b[2] - u.b[0]) * i) / 60, y = u.b[1] + ((u.b[3] - u.b[1]) * j) / 60;
    const far = (x - c.x) ** 2 + (y - c.y) ** 2;
    if ((!best || far < best.far) && inUnit(u, x, y)) best = { area: c.area, x, y, far };
  }
  return best ?? c;
}
/** Several boundaries as one place: the point of the one nearest their middle. */
function middleOf(list) {
  const points = list.map((i) => pointIn(units[i]));
  const total = points.reduce((s, p) => s + p.area, 0);
  const x = points.reduce((s, p) => s + p.x * p.area, 0) / total, y = points.reduce((s, p) => s + p.y * p.area, 0) / total;
  const near = points.sort((a, b) => (a.x - x) ** 2 + (a.y - y) ** 2 - ((b.x - x) ** 2 + (b.y - y) ** 2))[0];
  return [near.y / scale, near.x / scale];
}

// ---------- putting it together ----------

const SPELLING = { Chapainababganj: "chapainawabganj", Jhalokati: "jhalokathi", Netrakona: "netrokona" };
const districtKey = (name) => {
  const d = DISTRICTS.find((x) => x.en === name || x.key === SPELLING[name]);
  if (!d) throw new Error(`No district ${name}`);
  return d.key;
};
const districtOf = new Map(listDistricts.map((d) => [d.id, districtKey(d.name)]));
const unitByName = new Map(units.map((u, i) => [`${u.n}/${u.u}`, i]));
const link = (key) => {
  const i = unitByName.get(key);
  if (i === undefined) throw new Error(`No boundary "${key}"`);
  return i;
};

const unions = allUnions.filter((u) => !DROP.has(u.id));
const listed = new Map(allUnions.map((u) => [u.id, u]));
const unionUnits = new Map(); // union id -> its boundaries
for (const u of unions) {
  const at = listed.get(SAME[u.id] ?? u.id);
  if (LINK[u.id]) unionUnits.set(u.id, [LINK[u.id]].flat().map(link));
  else if (at.lat) unionUnits.set(u.id, [unitAt(+at.lat, +at.lon)]);
}
// Which upazila of the list a boundary upazila is: the one most of its unions belong to.
const votes = new Map();
for (const u of allUnions) if (u.lat) {
  const b = units[unitAt(+u.lat, +u.lon)], key = `${b.d}|${b.u}`;
  const m = votes.get(key) ?? new Map();
  m.set(u.upazilla_id, (m.get(u.upazilla_id) ?? 0) + 1);
  votes.set(key, m);
}
const upazilaOf = (unit) => {
  const m = votes.get(`${unit.d}|${unit.u}`);
  if (!m) throw new Error(`No listed upazila for ${unit.u}, ${unit.d}`);
  return [...m].sort((a, b) => b[1] - a[1])[0][0];
};
const RENAMED = new Set(["Zianagar", "Dakshin Sunamganj"]); // the map's old names of Indurkani and Shantiganj
const boundaryName = new Map(); // listed upazila -> its name in the boundaries, spelled more regularly
for (const key of votes.keys()) {
  const [d, u] = key.split("|");
  const id = upazilaOf({ d, u });
  // Not the name of its neighbour: most of old Balaganj is Osmaninagar now, but the map from before still says Balaganj.
  if (RENAMED.has(u) || upazilas.some((x) => x.id !== id && x.name === u && districtOf.get(x.district_id) === districtKey(d))) continue;
  if (!boundaryName.has(id) || votes.get(key).get(id) > votes.get(`${d}|${boundaryName.get(id)}`)?.get(id)) boundaryName.set(id, u);
}
const moved = new Map(Object.entries(MOVE).flatMap(([name, ids]) => {
  const to = upazilas.find((x) => x.name === name);
  if (!to) throw new Error(`No upazila ${name}`);
  return ids.map((id) => [id, to.id]);
}));

const groups = new Map(); // "upazila id" or "city:Dhaka" -> { district, bn, en }
function group(id) {
  if (!groups.has(id)) {
    if (id.startsWith("city:")) {
      const name = id.slice(5);
      groups.set(id, { district: districtKey(name), bn: METROS[name][0], en: METROS[name][1] });
    } else {
      const u = upazilas.find((x) => x.id === id);
      const en = (boundaryName.get(id) ?? u.name).replace(/\s*\((Kotwali|Sudharam|Swarupkati)\)/, "").replace("Comilla", "Cumilla").replace("Barisal", "Barishal").replace("Jhalokati", "Jhalokathi");
      groups.set(id, { district: districtOf.get(u.district_id), bn: bangla(u.bn_name), en: en === "Kotwali" ? u.name : en });
    }
  }
  return id;
}

const places = []; // { key, id?, kind, group, bn, en, at: [lat, lon], units }
const taken = new Set();
const add = (p) => {
  for (const i of p.units) {
    if (taken.has(i)) throw new Error(`${units[i].n}/${units[i].u} is used twice (${p.en})`);
    taken.add(i);
  }
  places.push(p);
};

for (const u of unions) {
  const own = unionUnits.get(u.id) ?? [];
  const to = group(moved.get(u.id) ?? u.upazilla_id);
  const at = listed.get(SAME[u.id] ?? u.id);
  const upazila = upazilas.find((x) => x.id === u.upazilla_id);
  add({
    id: `u${u.id}`, kind: "union", group: to, bn: bangla(u.bn_name),
    en: own.length === 1 && !LINK[u.id] ? english(units[own[0]].n) : u.name.replace(/\s*\((\w+)\)$/, " $1"),
    // Without a boundary of its own (a union newer than the map): the middle of its upazila.
    at: at.lat ? [+at.lat, +at.lon] : own.length ? middleOf(own) : [+upazila.lat, +upazila.lon],
    units: own,
  });
}
const thanaUnits = new Map(), cityWards = new Map(), unnamed = [];
units.forEach((u, i) => {
  if (taken.has(i)) return;
  const thana = THANAS[u.d]?.[u.u];
  if (thana) return void thanaUnits.set(`${u.d}|${u.u}`, [...(thanaUnits.get(`${u.d}|${u.u}`) ?? []), i]);
  if (/^Ward No/i.test(u.n)) {
    if (!WARD_CITIES[u.u]) throw new Error(`Wards in ${u.u}, ${u.d}`);
    return void cityWards.set(u.u, [...(cityWards.get(u.u) ?? []), i]);
  }
  const town = /Paurashav/i.test(u.n);
  const own = town ? u.n.replace(/\s*Paurashava?.*$/i, "").replace(/\(.*?\)/g, "").trim() : u.n;
  const to = u.n === "Shayestagang Paurashava" ? upazilas.find((x) => x.name === "Shayestaganj").id : u.n === "Naldanga Paurashava" ? upazilas.find((x) => x.name === "Naldanga").id
    : u.n === "Sindukchari" ? upazilas.find((x) => x.name === "Guimara").id : upazilaOf(u);
  const g = groups.get(group(to));
  const key = `${own}/${u.u}`;
  let bn, en = english(own);
  if (town) {
    const named = TOWNS[key];
    bn = Array.isArray(named) ? named[0] : named ?? g.bn.replace(/\s*সদর$/, "").replace(/^আদর্শ\s*/, "");
    if (Array.isArray(named)) en = named[1];
    en ||= g.en.replace(/\s*Sadar$/, "");
  } else {
    bn = EXTRA[key];
    if (!bn) return void unnamed.push(`${key}, ${u.d}`);
  }
  add({ kind: town ? (CITIES.has(key) ? "city" : "paurashava") : "union", group: to, bn: bn.normalize("NFC"), en, at: middleOf([i]), units: [i] });
});
for (const [key, own] of thanaUnits) {
  const [d, u] = key.split("|");
  const name = [THANAS[d][u]].flat();
  add({ kind: "city", group: group(`city:${d}`), bn: name[0].normalize("NFC"), en: name[1] ?? u, at: middleOf(own), units: own });
}
for (const [u, own] of cityWards) add({ kind: "city", group: group(upazilaOf(units[own[0]])), bn: WARD_CITIES[u][0].normalize("NFC"), en: WARD_CITIES[u][1], at: middleOf(own), units: own });

if (unnamed.length) throw new Error(`No Bangla name for: ${unnamed.join("; ")}`);
const missing = units.filter((_, i) => !taken.has(i));
if (missing.length) throw new Error(`Boundaries left out: ${missing.map((u) => `${u.n}/${u.u}`).join("; ")}`);

// ---------- permanent numbers for the places that aren't in the open list ----------

const before = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : null;
const LETTER = { union: "x", paurashava: "p", city: "c" };
const keyOf = (p, g) => `${p.kind}|${g.district}|${p.en}|${g.en}`;
const known = new Map(before?.places.filter((p) => !p[0].startsWith("u")).map(([id, kind, g, , en]) => [keyOf({ kind: { u: "union", p: "paurashava", c: "city" }[kind], en }, { district: before.groups[g][0], en: before.groups[g][2] }), id]) ?? []);
const next = { x: 1, p: 1, c: 1 };
for (const id of known.values()) next[id[0]] = Math.max(next[id[0]], Number(id.slice(1)) + 1);
const order = new Map(DISTRICTS.map((d, i) => [d.key, i]));
const byEnglish = (a, b) => a.localeCompare(b, "en");
const others = places.filter((p) => !p.id).sort((a, b) => {
  const x = groups.get(a.group), y = groups.get(b.group);
  return order.get(x.district) - order.get(y.district) || byEnglish(x.en, y.en) || byEnglish(a.en, b.en);
});
for (const p of others) p.id = known.get(keyOf(p, groups.get(p.group))) ?? `${LETTER[p.kind]}${next[LETTER[p.kind]]++}`;
if (new Set(places.map((p) => p.id)).size !== places.length) throw new Error("Two places have the same id");

// ---------- writing ----------

const kinds = { union: "u", paurashava: "p", city: "c" };
const usedGroups = [...groups].filter(([id]) => places.some((p) => p.group === id))
  .sort(([a, x], [b, y]) => order.get(x.district) - order.get(y.district) || Number(b.startsWith("city:")) - Number(a.startsWith("city:")) || x.bn.localeCompare(y.bn, "bn"));
const groupIndex = new Map(usedGroups.map(([id], i) => [id, i]));
const rank = { city: 0, paurashava: 1, union: 2 };
places.sort((a, b) => groupIndex.get(a.group) - groupIndex.get(b.group) || rank[a.kind] - rank[b.kind] || a.bn.localeCompare(b.bn, "bn"));
const source = "Names: nuhil/bangladesh-geocode (MIT, Copyright (c) 2014 Nuhil Mehdy, see bd-unions-license.txt). Boundaries: Bangladesh Bureau of Statistics, OCHA ROAP, 2020, via geoBoundaries (CC BY 3.0 IGO).";
const unitPlace = new Array(units.length);
places.forEach((p, i) => p.units.forEach((u) => (unitPlace[u] = i)));
const r4 = (n) => Math.round(n * 1e4) / 1e4;
const lines = (list) => list.map((x) => JSON.stringify(x)).join(",\n");
const server = `{"source":${JSON.stringify(source)},\n"groups":[\n${lines(usedGroups.map(([, g]) => [g.district, g.bn, g.en]))}],\n"places":[\n${lines(places.map((p) => [p.id, kinds[p.kind], groupIndex.get(p.group), p.bn, p.en, r4(p.at[0]), r4(p.at[1])]))}],\n"units":[${unitPlace.join(",")}]}\n`;
writeFileSync(OUT, server);
// For the pickers: district -> upazilas -> places, names and ids only.
const nested = {};
for (const [id, g] of usedGroups) (nested[g.district] ??= []).push([g.bn, g.en, places.filter((p) => p.group === id).map((p) => (p.kind === "union" ? [p.id, p.bn, p.en] : [p.id, p.bn, p.en, kinds[p.kind]]))]);
const forPickers = `{"source":${JSON.stringify(source)},"districts":{\n${Object.entries(nested).map(([d, list]) => `${JSON.stringify(d)}:${JSON.stringify(list)}`).join(",\n")}}}\n`;
writeFileSync(OUT_PUBLIC, forPickers);

const count = (k) => places.filter((p) => p.kind === k).length;
console.log(`${places.length} places: ${count("union")} unions, ${count("paurashava")} paurashavas, ${count("city")} city areas, in ${usedGroups.length} upazilas and cities of ${Object.keys(nested).length} districts`);
console.log(`${places.filter((p) => !p.units.length).length} unions without a boundary (placed at their upazila's middle)`);
console.log(`${OUT} ${(server.length / 1024).toFixed(0)}k characters, ${OUT_PUBLIC} ${(Buffer.byteLength(forPickers) / 1024).toFixed(0)} KB`);
