/* Full HU itinerary rewrite for flagged tours. DRY RUN by default, --apply to execute.
   Self-checks each rewrite against the refined German-word audit (see AGENTS.md:
   'mit' is a native Hungarian word and was dropped from the HU word list). */
require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '..', '.env.local') });
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const IS_DRY_RUN = !process.argv.includes('--apply');

// Refined German word list for HU: base list minus 'mit' (native Hungarian word).
const DE_WORDS = new Set([
  'und','der','die','das','dem','den','des','von','im','am','zu','auf','ist','sind',
  'für','fuer','aus','bei','nach','über','uber','eine','einem','einer','einen','nicht','auch',
  'als','wie','sie','wir','ihr','zur','vom','zum','aber','dann','dort','hier','sehr','viel',
  'noch','schon','immer','geniessen','genießen','zurück','zurueck','fahren','sehen','besuchen',
  'einige','wichtigsten','entspannten','erwarten','schlendern','Grosse','Große','Aussenstelle',
  'Außenstelle','Ihr','Sie','Die','Der','Von','Ein','Einer','Nach','Ihres','Ihnen','ihrer',
  'ihrem','ihren','sein','sich','ohne','kein','keine','Ihre','ein','Stunde','Stunden','Tag',
  'Tage','Abend','Abends','Morgen','Nacht','Uhr','Hotelabholung','Bootsfahrt','Schnorcheln',
  'Rückfahrt','Rueckfahrt','Ankunft','Abholung','Besuch','Fahrt','Tour','Insel','Bord','Hotel',
  'privat','Privaten','Speedboot','Sandstrand','Sonnen','Riffen','Riffe','Meeres','Korallen',
  'erleben','Hafen','Start','Beginn','Ende','durch','gegen','bis','ca','zzgl','inkl','max',
]);

function germanWords(text) {
  return String(text || '').split(/[^A-Za-z\u00C0-\u017F\-']+/)
    .filter(w => w.length > 0 && DE_WORDS.has(w));
}
function parseItin(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') { try { const p = JSON.parse(val); if (Array.isArray(p)) return p; } catch {} }
  return null;
}

const REWRITES = {
  'dendera-halbtagesausflug-ab-hurghada-der-authentische-besuch-im-hathor-tempel': [
    { title: "Átvétel és utazás Dendera felé", content: "Átvétel kb. 06:00-kor közvetlenül a hurghadai szállodájából. Utazás Denderába (kb. 230 km, klimatizált járművel)." },
    { title: "Érkezés a templomhoz", content: "Érkezés a templomhoz, majd vezetett túra egyiptológussal." },
    { title: "Hathor oszlopcsarnoka és a mennyezet", content: "A híres Hathor-oszlopcsarnok és a csillagászati mennyezet megtekintése." },
    { title: "További területek", content: "Válogatott területek megtekintése, például a mamisszi, a szent tó és a templomkomplexum." },
    { title: "Egyéni megtekintés", content: "Idő egyéni felfedezésre és fotózásra." },
    { title: "Visszaút", content: "Visszatérés kora délután." },
  ],
  'eden-island-schnorchelausflug-hurghada': [
    { title: "Átvétel a szállodából", content: "A nap 7:30 és 8:00 között kezdődik a kényelmes szállodai transzferrel a hurghadai kikötőig." },
    { title: "Hajóút a legjobb sznorkelezőhelyekhez", content: "A sznorkelfelszerelés kiosztása után indul a 40 perces hajóút az Eden Island körüli leglenyűgözőbb zátonyokhoz. Itt színes korallzátonyok és trópusi halak várják – paradicsom a sznorkelezőknek." },
    { title: "Sznorkelezés és strandolás", content: "Töltsön több órát az Eden Island strandon, ússzon a türkizkék vízben vagy pihenjen a homokon." },
    { title: "Ebéd a kirándulás alatt", content: "Gazdag svédasztal várja helyi és nemzetközi ételekkel a kirándulás során." },
    { title: "Pihenés és visszaút", content: "Használja a hátralévő időt úszásra, sznorkelezésre vagy a strandi pihenésre, mielőtt délután hajóval visszatér a kikötőbe, majd szállodájába." },
  ],
  'eintrittskarte-zum-hurghada-grand-aquarium': [
    { title: "Érkezés a hurghadai Grand Aquariumba", content: "Érkezés után belép Egyiptom egyik legnagyobb és legmodernebb akváriumába. Online jegyének köszönhetően gyors és egyszerű belépést élvez, hosszú várakozás nélkül." },
    { title: "A víz alatti világ felfedezése", content: "Kezdje el túráját több mint 24 lenyűgöző tematikus területen, egzotikus tengeri élőlényekkel, színes korallzátonyokkal és a Vörös-tenger lenyűgöző nagyakváriumaival." },
    { title: "Víz alatti alagút és panoráma területek", content: "Élje át a látványos, 24 méter hosszú víz alatti alagutat, és figyelje meg cápákat, rájákat és számos halfajt közelről – felejthetetlen élmény az egész családnak." },
    { title: "Esőerdő és állatrészlegek", content: "Látogassa meg a trópusi esőerdő zónát és a kis állatkertet egzotikus madarakkal, hüllőkkel és a világ különböző régióiból származó lenyűgöző állatokkal." },
    { title: "Interaktív élmények", content: "Gyerekek és felnőttek felfedezhetik az interaktív simogatómedencét, és részt vehetnek az állatetetéseken és izgalmas élő bemutatókon." },
    { title: "Szabadidő és fotózás", content: "Használja ki a szabadidőt fotózásra, ajándéktárgy-vásárlásra vagy az akvárium nyugodt hangulatának élvezetére." },
    { title: "A látogatás vége", content: "Az élményekben gazdag séta után a hurghadai Grand Aquarium látogatása felejthetetlen benyomásokkal zárul a Vörös-tenger lenyűgöző víz alatti világából." },
  ],
  'el-gouna-private-stadtrundfahrt-mit-lagunenfahrt-aussichtsturm': [
    { title: "Átvétel a szállodából", content: "Idegenvezetője 09:00 és 10:00 között veszi fel Önt privát, klimatizált járművel. Hurghadából körülbelül 30 perc alatt érünk El Gounába." },
    { title: "Lagúna-hajókázás El Gounában", content: "A túra egy kellemes hajókázással kezdődik a híres lagúnákon keresztül. Luxusszállodákat, villákat és exkluzív lakónegyedeket, szigeteket és vízi utakat, a jachtkikötőt és építészeti különlegességeket lát. Idegenvezetője elmeséli a város történetét és izgalmas részleteket a Sawiris alapítócsaládról." },
    { title: "El Gouna belvárosa", content: "A belvárosban kávézók, butikok, kézműves termékek és kis terek várják. Kényelmesen sétál és élvezi a város modern hangulatát." },
    { title: "Kultúra és építészet", content: "Együtt meglátogatjuk a legfontosabb látnivalókat: a kopt templomot, a Nagy Mecsetet és az Alexandrina Könyvtár kihelyezett részlegét. Ideális keveréke a kultúrának és a modern várostervezésnek." },
    { title: "A kilátótorony", content: "A túra egyik fénypontja. Felülről látja a tengert, a lagúnákat, a sivatagi hegyeket és a marinát. Tökéletes hely lenyűgöző fotókhoz." },
    { title: "Abu Tig Marina", content: "Sétál a gondozott sétányon, luxusjachtokat lát, és élvezi a mediterrán hangulatot. Aki szeretné, teát vagy kávét is ihat a csónakokra néző kilátással (opcionális)." },
    { title: "Vissza a szállodához", content: "Sok szép benyomás után visszautazunk Hurghadába." },
  ],
  'family-abendsafari-hurghada': [
    { title: "1. Átvétel a szállodából", content: "Kényelmes transzfer a szállodából a hurghadai szafariállomásra." },
    { title: "2. Tájékoztatás és felkészülés", content: "A kezdés előtt biztonsági tájékoztatót és fontos információkat kap a járművek kezeléséről." },
    { title: "3. Quad-túra a sivatagban", content: "Élvezzen körülbelül 30–40 perc quadvezetést a Hurghada körüli lenyűgöző sivatagi tájban." },
    { title: "4. Spider Car túra", content: "Ezt követően egy 10–15 perces Spider Car túra várja, ami a szafari második vezetési élménye." },
    { title: "5. Vacsora", content: "A vezetési programok után közös vacsorát élvezhet, és feltöltődhet a sivatagi kalandból." },
    { title: "6. Szórakoztató show", content: "Készüljön egy show-ra, amely szórakoztató lezárást biztosít Family Safarijának." },
    { title: "7. Visszatérés a szállodához", content: "A program után kényelmesen visszaszállítják a szállodájába." },
  ],
  'glasbodenboot-hurghada-mit-schnorcheln': [
    { title: "Átvétel a szállodából", content: "Átvétel a hurghadai szállodájától klimatizált járművel." },
    { title: "Transzfer a kikötőhöz és beszállás", content: "Üdvözlés, rövid tájékoztatás és a hajótúra kezdete." },
    { title: "Üvegfenekű hajóút", content: "Utazás a korallzátonyok felett, közvetlen rálátással a víz alatti világra." },
    { title: "Sznorkelezési megálló (30 perc)", content: "Vezetett sznorkelezés egy csendes zátonynál." },
    { title: "Pihenés a fedélzeten", content: "Italok élvezete és fotózás." },
    { title: "Visszaút és szállodai transzfer", content: "Visszatérés a kikötőbe és transzfer a szállodájához." },
  ],
  'hula-hula-insel-schnorchelausflug-hurghada': [
    { title: "Átvétel a szállodából", content: "Tapasztalt, németül beszélő idegenvezetője klimatizált járművel veszi fel, és biztonságosan a kikötőhöz viszi." },
    { title: "Hajóút a Hula Hula szigetre", content: "Élvezze a széles kilátást a csillogó Vörös-tengerre. Érezze a tengeri szellőt, és készüljön felejthetetlen pillanatokra." },
    { title: "Sznorkelezés és úszás", content: "Fedezze fel a színes víz alatti világot egzotikus halakkal és lenyűgöző korallzátonyokkal. Sznorkelfelszerelés biztosított." },
    { title: "Szigeti tartózkodás (90 perc)", content: "Pihenjen a fehér homokos strandokon, ússzon a kristálytiszta vízben vagy sznorkelezzen közvetlenül a partról. Napozóágyak és napernyők állnak rendelkezésére." },
    { title: "Visszaút a szállodához", content: "Eseménydús nap után visszaindul a kikötőbe, majd a szállodájába – sok új élménnyel és boldog emlékkel." },
  ],
  'hurghada-shopping-tour-basar-transfer': [
    { title: "Átvétel a szállodából", content: "Kényelmesen, klimatizált járművel vesszük fel közvetlenül a hurghadai szállodájától vagy annak környékéről." },
    { title: "Érkezés a bazárhoz", content: "Merüljön el a színes piaci forgatagban, és élje át egy egyiptomi bazár autentikus hangulatát." },
    { title: "Szabadidő vásárlásra", content: "Fedezze fel a hagyományos termékeket: kézzel készített bőrárukat, parfümolajokat, papirusztekercseket, fűszereket, ékszereket és még sok mást." },
    { title: "Visszaút a szállodához", content: "Az élményekben gazdag vásárlási kör után biztonságosan és kényelmesen visszavisszük a szállodájába." },
  ],
  'kairo-mit-flug-ab-hurghada-pyramiden-museum': [
    { title: "04:00", content: "Átvétel a hurghadai szállodából." },
    { title: "06:00", content: "Repülés Kairóba." },
    { title: "06:50", content: "Érkezés Kairóba és üdvözlés idegenvezetője által." },
    { title: "08:00–19:00", content: "Piramisok, Szfinx, múzeum, ebéd." },
    { title: "19:00", content: "Visszarepülés Hurghadába." },
    { title: "19:45", content: "Érkezés és transzfer a szállodához." },
  ],
  'kloester-st-antonius-st-paulus': [
    { title: "Átvétel (04:00)", content: "Átvétel közvetlenül a hurghadai szállodájából." },
    { title: "Utazás a Szent Antal kolostorhoz", content: "Utazás a keleti sivatagon át a Szent Antal kolostorhoz." },
    { title: "A Szent Antal kolostor megtekintése", content: "A történelmi templomok, freskók és kéziratok megtekintése." },
    { title: "Szent Antal barlangja", content: "Feljutás Szent Antal barlangjához (opcionális)." },
    { title: "Továbbutazás a Szent Pál kolostorhoz", content: "Továbbutazás a Szent Pál kolostorhoz." },
    { title: "A Szent Pál kolostor megtekintése", content: "A kolostor és a Szent Pál templom megtekintése." },
    { title: "Ebéd", content: "Ebéd egy helyi étteremben." },
    { title: "Visszaút Hurghadába", content: "Visszaút Hurghadába. Érkezés: kb. 17:00." },
  ],
  'luxor-tagesausflug-heissluftballon-hoteluebernachtung': [
    { title: "17:00 – Átvétel a szállodából", content: "Indulás Hurghadából, Marsa Alam vagy El Quseir felől klimatizált privát járművel. Körülbelül 3,5 óra alatt ér Luxorba." },
    { title: "Érkezés, vacsora és bejelentkezés", content: "Kellemes vacsorát élvez, és elfoglalja a kiválasztott szállodáját, mielőtt az éjszaka felkészül a reggeli kalandra." },
    { title: "Napfelkelte Luxor felett – hőlégballonos repülés", content: "Kb. 4:00-kor indul a hőlégballonos repülése. Amíg a nap lassan kiszínezi a Nílus völgyét, templomok, mezők és az ősi Thébai nyugati partja felett lebeg. Egy pillanat, amely fényt ad utazási albumának." },
    { title: "A Királyok völgye – három sírkamra", content: "Fedezze fel a fáraók sírjait, amelyek falfestményei évezredek óta ragyognak." },
    { title: "Hatsepszut temploma", content: "Templom, mintha sziklából faragták volna. Méltóság, történelem, tiszta vonalak." },
    { title: "Memnon kolosszusai – fotóstop", content: "III. Amenhotep monumentális őrfigurái már várják Önt." },
    { title: "Ebéd a Nílusnál", content: "Gazdag egyiptomi menü ad erőt a hátralévő napra." },
    { title: "Karnaki templom", content: "Kirándulása fináléjában fedezze fel Egyiptom legnagyobb templomkomplexumát. Templomok, hatalmas oszlopok, évezredes kultúra – méltó befejezés." },
    { title: "Visszaút Hurghadába", content: "Érkezés kb. 20:00-kor a szállodájába." },
  ],
  'mahmya-insel-ausflug-hurghada': [
    { title: "Átvétel és transzfer a kikötőhöz", content: "Kora reggel közvetlenül a szállodájából veszik fel, és a kikötőhöz viszik. Ott a barátságos személyzet köszönti Önt a kényelmes hajó fedélzetén." },
    { title: "Sznorkelező út", content: "A sznorkelfelszerelés kiosztása és egy rövid tájékoztató után kezdődik az út a mélykék Vörös-tengeren. Hamarosan eléri az első sznorkelezőhelyeket színes halakkal, korallformációkkal és szerencse esetén tengeri teknősökkel vagy delfinekkel." },
    { title: "Mahmya-sziget és ebéd", content: "A Mahmya-szigetre érkezés után élvezze az álomszép környezetet és a frissen készített ebédbuffetet egy közvetlenül a tenger melletti étteremben. A hátralévő nap teljesen az Öné: pihenés, úszás, a sziget felfedezése vagy a csend és a nap élvezete." },
    { title: "Visszaút a szállodához", content: "Délután kényelmesen visszatér a kikötőbe, majd a szállodájába szállítják." },
  ],
  'makadi-water-park-hurghada-mittagessen-transfer': [
    { title: "Átvétel a szállodából", content: "Átvétel közvetlenül a hurghadai vagy makadi-bay-i szállodából." },
    { title: "Transzfer", content: "Kényelmes transzfer klimatizált járművel." },
    { title: "Makadi Water Park", content: "Egész napos tartózkodás a Makadi Water Parkban. Elsőbbségi belépés szervezett hozzáféréssel. Minden kor és magasság szerint engedélyezett attrakció használata." },
    { title: "Ebéd és italok", content: "Ebéd és italok beleértve." },
    { title: "Visszaszállítás", content: "Visszaszállítás a szállodához délután." },
  ],
  'mini-egypt-park-hurghada': [
    { title: "Átvétel a szállodából", content: "Átvétel a hurghadai szállodából kényelmes, klimatizált minibusszal." },
    { title: "Érkezés a Mini Egypt Parkba", content: "Érkezés a Mini Egypt Parkba – személyes idegenvezetője üdvözli Önt." },
    { title: "Vezetett túra", content: "Vezetett túra Egyiptom miniatűr csodáin: a gízai piramisok és a Szfinx, Abu Szimbel temploma és az Asszuáni gát, Luxor lenyűgöző templomai a híres karnaki templommal, az egyiptomi múzeum Kairóban, Alexandria a Stanley híddal és a Montazah palotával." },
    { title: "Szabadidő a parkban", content: "Szabadidő a parkban – idő fotózásra, csodálkozásra és apró felfedezésekre." },
    { title: "Visszaszállítás a szállodához", content: "Visszaszállítás a szállodához – felejthetetlen benyomásokkal a poggyászban." },
  ],
  'naechtliche-stadtrundfahrt-durch-hurghada-private-tour': [
    { title: "19:00 Átvétel a szállodából", content: "Átvétel közvetlenül a szállodájából." },
    { title: "Séta a marinán", content: "Séta a marinán." },
    { title: "Halpiac és a Nagy Mecset", content: "A halpiac és a Nagy Mecset meglátogatása." },
    { title: "Gyümölcs- és zöldségpiac", content: "Továbbutazás a gyümölcs- és zöldségpiacra." },
    { title: "Szünet egy egyiptomi kávézóban", content: "Szünet egy egyiptomi kávézóban." },
    { title: "22:00 Visszatérés a szállodához", content: "Visszatérés a szállodához." },
  ],
  'private-delfin-tour-hurghada': [
    { title: "Átvétel a szállodából", content: "Pontos átvétel közvetlenül a szállodájából klimatizált járművel." },
    { title: "Indulás a marináról", content: "Személyes üdvözlés, felszerelés, rövid tájékoztató – ezután kezdődik a kalandja." },
    { title: "Delfintalálkozás", content: "Utazás a legjobb delfines helyekhez. Szerencse esetén vadon élő delfineket figyelhet meg, és – ha a körülmények megengedik – együtt is úszhat velük. Megjegyzés: a delfinek vadállatok. A megfigyelés nem garantálható, de a sikerességi arány nagyon magas." },
    { title: "Sznorkelezés a korallzátonyoknál", content: "Két megálló színes zátonyoknál, lenyűgöző víz alatti világgal." },
    { title: "Hajóroncs", content: "Fedezzen fel egy lenyűgöző hajóroncsot, lenyűgöző víz alatti világgal, tele halakkal és korallokkal." },
    { title: "Visszaút", content: "Kb. 12:00-kor visszatérés és transzfer a szállodába." },
  ],
  'private-speedboot-tour-orange-bay-hurghada': [
    { title: "Átvétel a szállodából", content: "Átvétel Hurghadában, El Gounában, Makadi Bay-ben, Soma Bay-ben vagy Safagában." },
    { title: "Üdvözlés és biztonsági tájékoztató", content: "Személyes üdvözlés és biztonsági tájékoztató a privát hajó fedélzetén." },
    { title: "Sznorkelezési alkalmak", content: "1–2 sznorkelezés a Vörös-tenger legszebb zátonyainál." },
    { title: "Orange Bay vagy a Magawish-sziget", content: "Utazás Orange Bay-be vagy a Magawish-szigetre szabadidővel, ebéddel és strandolással." },
    { title: "Pihenés", content: "Pihenés a strandon vagy a hajón." },
    { title: "Visszaút", content: "Visszaút a kikötőhöz és transzfer a szállodához." },
  ],
  'privater-speedboot-ausflug-in-hurghada-schnorcheln-an-korallenriffen-sonnenuntergang': [
    { title: "Sznorkelezés a Vörös-tengerben", content: "A Vörös-tenger a világ legszebb sznorkelezős területei közé tartozik. Fedezze fel a színes korallzátonyokat, trópusi zátonyhalakat, teknősöket, rájákat és nápóleonhalakat tiszta, meleg vízben, kiváló látótávolsággal." },
    { title: "Tartózkodás egy csendes szigeten", content: "Megállás egy félreeső szigeten, világos homokos stranddal. Itt bőséges ideje van úszásra, napozásra vagy pihenésre. A túra privát szervezésének köszönhetően elkerüli a tömeget, és nyugodt légkörben élvezi a természetet." },
    { title: "Naplemente a Vörös-tengeren", content: "A visszaúton megtapasztalja a naplementét a Vörös-tenger felett. A vízen játszó különleges fény ezt a pillanatot hangulatos lezárássá teszi a kirándulás számára." },
  ],
  'privater-tagesausflug-ab-hurghada-dendera-abydos-tempel': [
    { title: "Átvétel (04:00–04:30)", content: "Átvétel a hurghadai szállodából." },
    { title: "Utazás Denderába", content: "Utazás Denderába (kb. 250 km)." },
    { title: "A Hathor-templom megtekintése", content: "Kb. 2 óra a Hathor-templom megtekintésére." },
    { title: "Továbbutazás Abydosba", content: "Továbbutazás Abydosba (kb. 100 km)." },
    { title: "Ebéd Abydosban", content: "Ebéd Abydosban." },
    { title: "Az abydosi templom megtekintése", content: "Kb. 2 óra az abydosi templom megtekintésére." },
    { title: "Visszaút Hurghadába", content: "Visszaút Hurghadába. Összesen kb. 13 óra." },
  ],
  'privater-tagesausflug-von-hurghada-nach-kairo-pyramiden-grand-egyptian-museum': [
    { title: "Átvétel Hurghadában", content: "Kora reggel közvetlenül a hurghadai szállodájából veszik fel. A kairói út kényelmesen, modern, klimatizált privát járművel zajlik, ingyenes italokkal." },
    { title: "A gízai piramisok", content: "A Kairóba való érkezés után fedezze fel a világhírű Khufu, Khafré és Menkauré piramisokat, valamint a lenyűgöző Szfinxet és a völgytemplomot." },
    { title: "Grand Egyptian Museum", content: "Ezt követően látogassa meg a látványos Grand Egyptian Museumot – a világ legnagyobb régészeti múzeumát az ókori Egyiptom egyedülálló kincseivel." },
    { title: "Ebéd", content: "Élvezzen egy finom ebédet egy kiválasztott kairói étteremben. (Az ebédhez felszolgált italok nem tartoznak az árba)." },
    { title: "Visszaút Hurghadába", content: "Az élményekben gazdag nap után privát sofőrje biztonságosan és kényelmesen visszaviszi a hurghadai szállodájába." },
  ],
  'quad-tour-hurghada-kamelritt': [
    { title: "Átvétel a szállodából", content: "Kényelmes transzfer a hurghadai szállásáról." },
    { title: "Tájékoztató és indulás", content: "Rövid bemutatkozás – majd egyenesen a quadra." },
    { title: "Quad-szafari a sivatagban", content: "Haladjon a homokdűnéken, és éljen át igazi terepérzetet." },
    { title: "Beduin falu és tea", content: "Betekintés a sivatag kultúrájába, hagyományos teával." },
    { title: "Tevelovaglás", content: "Rövid, autentikus élmény fotókhoz és benyomásokhoz." },
    { title: "Visszaszállítás a szállodához", content: "Nyugodt visszaút a túra után." },
  ],
  'reiten-in-hurghada-strand-wueste-pferde-im-meer': [
    { title: "Átvétel a szállodából", content: "Kényelmes átvétel a hurghadai szállodájából vagy környékéről." },
    { title: "Tájékoztató és felkészülés", content: "A ló megismerése, rövid biztonsági tájékoztató és próbalovaglás." },
    { title: "Lovaglás (1–2 óra)", content: "Egyéni lovaglás a parton, a sivatagban vagy kombinálva." },
    { title: "Fotóstopok és élménypillanatok", content: "Idő fotókra és rövid szünetekre a táj élvezetéhez." },
    { title: "Visszaút", content: "Visszatérő transzfer a szállodájához." },
  ],
  'super-safari-hurghada': [
    { title: "Átvétel a szállodából", content: "Átvétel a szállodából Hurghadában vagy környékén." },
    { title: "Sivatagi állomás", content: "Utazás a sivatagi állomásra." },
    { title: "Quad-túra", content: "Tájékoztató és a quad-túra kezdete." },
    { title: "Spider-Buggy", content: "Spider-Buggy túra a sivatagban." },
    { title: "Jeep-szafari és beduin falu", content: "Jeep-szafari a beduin faluba. Tevelovaglás és falulátogatás." },
    { title: "Naplemente", content: "Naplemente a sivatagban." },
    { title: "BBQ-vacsora és folklór", content: "BBQ-vacsora és folklórshow." },
    { title: "Visszaút a szállodához", content: "Visszaút a szállodához." },
  ],
};

async function main() {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  const { data: tours } = await db.from('tours').select('id, slug, itinerary').in('slug', Object.keys(REWRITES));
  const bySlug = Object.fromEntries((tours || []).map(t => [t.slug, t]));

  let bad = 0;
  const proposal = [];
  for (const [slug, steps] of Object.entries(REWRITES)) {
    const tour = bySlug[slug];
    if (!tour) { console.log(`SKIP (no tour): ${slug}`); continue; }
    const deItin = parseItin(tour.itinerary) || [];
    if (deItin.length !== steps.length) {
      bad++; console.log(`STEP COUNT MISMATCH: ${slug} de=${deItin.length} hu=${steps.length}`);
    }
    const deWords = steps.flatMap(s => germanWords(s.title).concat(germanWords(s.content)));
    if (deWords.length > 0) {
      bad++;
      console.log(`GERMAN WORDS FOUND in rewrite: ${slug} -> ${deWords.join(', ')}`);
    }

    const { data: huRows } = await db.from('content_translations')
      .select('id')
      .eq('table_name', 'tours')
      .eq('row_id', tour.id)
      .eq('locale', 'hu');
    const huRow = huRows?.[0];
    if (!huRow) { console.log(`SKIP (no hu row): ${slug}`); continue; }

    proposal.push({ slug, id: huRow.id, deSteps: deItin.length, huSteps: steps.length, steps });
    if (IS_DRY_RUN) {
      console.log(`[DRY] ${slug} (id=${huRow.id}) deSteps=${deItin.length} huSteps=${steps.length}`);
      continue;
    }
    const { error } = await db.from('content_translations').update({ content: JSON.stringify(steps) }).eq('id', huRow.id);
    if (error) console.error(`ERROR ${slug}: ${error.message}`);
    else console.log(`OK ${slug} (id=${huRow.id}) steps=${steps.length}`);
  }

  if (IS_DRY_RUN) {
    fs.writeFileSync(path.join(__dirname, 'hu_itin_proposal.json'), JSON.stringify(proposal, null, 1), 'utf8');
    console.log(`\nWrote hu_itin_proposal.json (${proposal.length} tours)`);
    console.log(`Self-check issues: ${bad}`);
    console.log('Run with --apply to execute.');
  } else {
    console.log(`\nApplied ${Object.keys(REWRITES).length} tours. Self-check issues: ${bad}`);
  }
}
main().catch(e => { console.error(e); process.exit(1); });
