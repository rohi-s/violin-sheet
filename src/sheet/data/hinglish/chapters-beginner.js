// Hinglish for Read-music chapters — Beginner stage. See lib/hinglish.js for the format.
export default {
  "rm-staff": {
    why: "Jo bhi piece tum kabhi padhoge, sab yahin se shuru hota hai: paanch lines pe ek dot (note) dekho aur pata chale ki woh kaunsa note hai. Lines aur spaces samajh aa gaye, to kaagaz pe apne open strings aur apna Sa dhoondh paoge. Iske bina sheet music bas dots hai — aur tum sirf wahi dhunein baja paoge jo pehle sun chuke ho.",
    intro: "Sheet music **paanch lines** pe likha jaata hai (in paanch lines ko **staff** kehte hain). Note in lines pe kahan baitha hai, usse pata chalta hai ki **kaunsa note** bajana hai. Is chapter mein bas itni si baat hai.",
    blocks: [
      {
        annotated: {
          marks: [
            { label: "Treble clef (isko G clef bhi kehte hain)", text: "yeh bada sign music ki har line ki shuruaat mein hamesha hota hai. Iska ghumaav (curl) **neeche se 2nd line** ke chaaron taraf lipta hai — woh line note **G** hai." },
            { label: "Line pe baitha note", text: "line note ke theek beech se guzarti hai. Yeh **E** hai, sabse neeche wali line." },
            { text: "usi line pe jiske chaaron taraf clef ghoomta hai." },
            { text: "music ko chhote, barabar tukdon mein kaatti hai, jinhe **bars** (ya measures) kehte hain. Iske baare mein aur chapter 4 mein." },
            { text: "beech wali (middle) line pe." },
          ],
        },
        caption: "Kisi number pe (ya uske neeche wali line pe) tap karo — dikhega woh kis cheez ki taraf ishaara kar raha hai, aur note sunai dega.",
      },
      { p: "**Lines aur spaces.** Staff mein **5 lines** hoti hain, aur unke beech **4 spaces** (khaali jagah). Note ya to **line pe** baithta hai (line uske beech se jaati hai), ya **space mein** (do lines ke beech mein)." },
      null,
      { key: "Lines, neeche se upar: **E G B D F** — yaad rakhne ke liye “**E**very **G**ood **B**oy **D**eserves **F**ruit”. Spaces, neeche se upar: **F A C E** — milake **FACE** (English mein chehra) ban jaata hai." },
      { p: "**Staff pe jitna upar, aawaz utni oonchi.** Har ek kadam upar — jaise line se uske theek upar wala space — **agla letter** hota hai: E F G A B C D E F. G ke baad letters phir se A se shuru hote hain." },
      { p: "Jo notes staff ke liye bahut neeche ya bahut upar hain, unke liye alag se chhoti lines banti hain, jinhe **ledger lines** kehte hain. Tumhare violin ka sabse neecha note, open G string, staff ke neeche latakta hai — do ledger lines ke neeche." },
      {
        annotated: {
          marks: [
            { text: "staff ke neeche, do chhoti **ledger lines** ke neeche." },
            { text: "sabse neeche wali line ke theek neeche." },
            { text: "neeche se **2nd space** mein." },
            { text: "sabse upar wale space (**top space**) mein." },
          ],
        },
        caption: "Tumhare chaaron open strings, staff pe.",
      },
      { heading: "Staff aur sargam" },
      { p: "Sargam note ko uski **scale mein jagah** se naam deta hai (S R G…). Staff note ko uske **exact pitch** se naam deta hai (pitch = aawaz kitni oonchi ya neechi hai: D E F♯…). Jaise hi pata chale ki tumhara Sa kahan hai, dono mil jaate hain. **Sa = D** ho, to staff ke theek neeche wala D hi S hai." },
      {
        compare: [
          { note: "staff ke theek neeche" },
          { note: "sabse neeche wali line" },
          { note: "neeche se 1st space" },
          { note: "neeche se 2nd line" },
          { note: "neeche se 2nd space" },
        ],
        head: ["Sargam (Sa = D)", "Staff pe", "Letter naam"],
      },
      { p: "Clef ke theek baad do chhote **♯** sign dikhe? Yeh har **F** aur har **C** ko thoda ooncha kar dete hain — **F♯** (bolo “F sharp”) aur C♯. Isiliye yahan Ga F♯ hai. Chapter 7 aur 8 in signs ko samjhaate hain." },
    ],
    checks: [
      { q: "Second line pe kaunsa note baitha hai — woh line jiske chaaron taraf treble clef ghoomta hai?", why: "G clef second line ko G bata deta hai." },
      { q: "Is note ka naam batao.", why: "Teesra space: F A C E → C." },
      { q: "Sabse upar wali line hai…", why: "Every Good Boy Deserves Fruit — paanchvi line F hai." },
    ],
  },

  "rm-violin-notes": {
    why: "Note padh lena aadha kaam hai — usse bajane ke liye finger kahan rakhni hai, yeh bhi pata hona chahiye. Yeh chapter har line aur space ko 1st position mein ek string aur ek finger se jodta hai, taaki note dekhte hi baja sako, dhoondhna na pade. Yeh wahi Sa Re Ga Ma Pa hai jo tum D string pe pehle se bajate ho — bas ab kaagaz pe likha hua.",
    intro: "Staff ka har note tumhare violin pe ek jagah hai. Yeh chapter dikhata hai ki tumhare **chaar open strings** staff pe kahan likhe jaate hain, aur unke aas-paas ke har note ko **kaunsi finger** bajati hai.",
    blocks: [
      { p: "Tumhare strings, sabse mote se sabse patle tak, hain **G D A E**. **Open string** ka matlab: string pe **koi finger nahi**, bas bow chalao. String jitna mota, aawaz utni neechi — aur staff pe woh utna hi neeche baithta hai." },
      {
        annotated: {
          marks: [
            { text: "staff ke **neeche** latakta hai, do chhoti **ledger lines** (staff ke bahar ki extra lines) ke neeche. Note ke upar chhota sa **0** ek **finger number** hai: 0 matlab open string, koi finger nahi." },
            { text: "sabse neeche wali line ke **theek neeche** latakta hai." },
            { text: "neeche se **2nd space** mein." },
            { text: "sabse upar wale space (**top space**) mein." },
          ],
        },
        caption: "Tumhare chaar open strings. Kisi note pe tap karo, woh sunai dega.",
      },
      { heading: "D string pe fingers" },
      { p: "**1st position** tumhare haath ki basic jagah hai — fingerboard ke upar wale sire ke paas (scroll ki taraf, yaani violin ka ghumaavdaar sira). Har finger jo tum neeche rakhte ho, **agla ooncha note** bajati hai — aur staff pe woh hai **agli line ya space, upar ki taraf**." },
      {
        annotated: {
          marks: [
            { text: "koi finger nahi. **Sa = D** ho, to yeh **Sa** hai." },
            { text: "tumhari pehli ungli (index finger). **Re**." },
            { text: "note ke theek pehle laga **♯** (ek **sharp**, # jaisa sign) F ko thoda ooncha kar deta hai. Tumhari 2nd finger **high** baithti hai, 3rd ke bilkul paas. **Ga**." },
            { text: "2nd finger ko **chhoo kar**. **Ma**." },
            { text: "tumhari chhoti ungli (little finger). Yeh **open A string jaisa hi note** bajati hai — dono bajao aur check karo ki match karte hain. **Pa**." },
          ],
        },
        caption: "Har note ke neeche: uska letter naam, aur Sa = D ke hisaab se uska swar.",
      },
      { key: "**Fingers ek doosre ko chhoo rahi hain = half step**, sabse chhota kadam (jaise Ga → Ma). **Fingers ke beech gap = whole step** (jaise Sa → Re).", title: "Half step aur whole step" },
      { p: "**A string** bhi bilkul aise hi kaam karta hai, bas ek string upar: 0 1 2 3 4 = A B C♯ D E. Sa = D ho, to yeh hain **Pa Dha Ni Sa' Re'**." },
      {
        compare: [
          { note: "open string, koi finger nahi" },
          { note: "1st finger" },
          { note: "2nd finger, high" },
          { note: "3rd finger" },
          { note: "4th finger = open E jaisa" },
        ],
        head: ["Sargam (Sa = D)", "Staff pe", "Note · finger"],
      },
      { heading: "Chaaron strings" },
      { caption: "Har string ka ek bar — G, D, A, E: pehle open, phir fingers 1 2 3. Yeh saare milke **D major** ke notes hain." },
      { p: "Har string pe fingers ka faasla (spacing) thoda badalta hai. **G string** pe C♯ ke liye **3rd finger high** jaati hai (wahan ke paas jahan 4th aati). **E string** pe saada (plain) G ke liye **2nd finger low** jaati hai (1st ko chhoo kar). ♯ signs tumhari fingers ko batate hain ki kahan jaana hai." },
      { p: "Yahi cheez ab **fingerboard ki tasveer** mein — jaise tum upar se apne violin ko dekh rahe ho. Har gola (circle) woh jagah hai jahan finger jaati hai; rang bhare (shaded) jode woh fingers hain jo ek doosre ko **chhooti** hain." },
      null,
      { heading: "Ledger lines" },
      { p: "Staff ke upar ya neeche wale notes ki apni chhoti lines hoti hain, jinhe **ledger lines** kehte hain. Inhe staff ki extra lines ki tarah padho: lines aur spaces ginte raho, upar ya neeche." },
      {
        annotated: {
          marks: [
            { label: "A3: neeche ki 2nd ledger line pe", text: "G string, **1st finger**." },
            { label: "C4: neeche ki 1 ledger line pe", text: "G string, **3rd finger**, low rakhi hui taaki 2nd ko chhoo le. Isse aksar **middle C** kehte hain." },
            { label: "A5: upar ki 1 ledger line pe", text: "E string, **3rd finger**." },
            { label: "C6: upar ki 2nd ledger line pe", text: "1st position ke liye bahut ooncha — yahan tum baad mein **3rd position** mein pahunchoge." },
          ],
        },
        caption: "Ledger lines staff ko aur neeche aur aur upar tak le jaati hain.",
      },
      {
        steps: [
          "D string ke notes dheere bajao, aur saath mein **letter** zor se bolo: “D, E, F sharp, G, A”.",
          "Phir se bajao, is baar **swar** bolo: “Sa, Re, Ga, Ma, Pa”.",
          "Ab sirf note ko **dekho**, finger dhoondho, phir bajao.",
        ],
      },
    ],
    checks: [
      { q: "Kaunsa open string second space mein likha jaata hai?", why: "A4 second space mein baitha hai; D4 staff ke theek neeche latakta hai aur E5 top space mein hai." },
      { q: "Yeh note kahan bajaoge?", why: "First space = F, aur ♯ usse F♯ bana deta hai: D string ki 2nd finger. Sa = D ho to yeh Ga hai." },
      { q: "D string pe 4th finger wahi note bajati hai jo…", options: ["open G string", "open A string", "open E string"], why: "D–E–F♯–G–A: 4th finger A tak pahunchti hai, isliye tum use open A string se milake check kar sakte ho." },
    ],
  },

  "rm-rhythm": {
    why: "Note ki shape (shakal) batati hai ki use kitni der tak bajana hai — isse tum naya tune bina pehle sune sahi time mein baja paoge. Yeh wahi kaam hai jo taal mein matra karti hai: is note ko ek beat, us ko do, is ko aadhi. Iske bina note sahi honge par timing galat, aur dhun bikhar jaayegi.",
    intro: "Note **kahan** baitha hai, usse pata chalta hai **kaunsa** note. Uski **shape** (shakal) batati hai ki use **kitni der** tak bajana hai.",
    blocks: [
      { p: "Music **beats** mein gina jaata hai — woh steady dhadkan (pulse) jis pe tum pair thapthapate ho, jaise taal ki matrayein. Har note kuch beats tak chalta hai." },
      null,
      { key: "**Bhara hua** (filled, kaala) head = chhota (1 beat ya kam). **Khokhla** (hollow, beech se khaali) head = lamba (2 beat ya zyada). (Head = note ka gol hissa.) Har **flag** (stem pe jhande jaisi poonch) ya **beam** (notes ko jodne wali moti line) length ko aadha kar deta hai. Ek **dot** usme uska aadha aur jod deta hai." },
      { heading: "Note ki paanch lengths" },
      null,
      { p: "**Har length apne upar wali ki aadhi hai**: 1 whole = 2 half = 4 quarter = 8 eighth = 16 sixteenth. Yeh taal ke dugun aur chaugun jaisa hai — beat wahi rehti hai, bas usme zyada notes fit karte ho." },
      {
        compare: [
          { note: "ek note, 4 beat tak hold (pakda hua)" },
          { note: "2 beat tak hold" },
          { note: "ek beat" },
          { note: "ek beat mein 2 notes" },
          { note: "ek beat mein 4 notes" },
        ],
        head: ["Sargam mein", "Staff pe", "Ginti (count)"],
      },
      { heading: "Rests: gini hui khaamoshi" },
      { p: "**Rest** ka matlab: bajao mat, par **ginti chalti rahe**. Har note length ka apna, utna hi lamba rest hota hai. Rests woh jagah hain jahan tum bow uthate ho ya agle note ki taiyaari karte ho." },
      {
        annotated: {
          marks: [
            { text: "har bar (music ka ek chhota dabba) mein **4 beats** (chapter 4 ise samjhaata hai)." },
            { text: "1 beat tak bajao." },
            { text: "**1 beat** tak chup. Chhote se bijli ke zig-zag jaisa dikhta hai." },
            { text: "2 beat tak bajao." },
            { text: "**2 beat** tak chup. Ek chhota block jo middle line ke **upar baitha** hai — topi (hat) jaisa." },
            { text: "poore **ek bar** ki khaamoshi. Ek block jo 4th line se **neeche latakta** hai — gaddhe (hole) jaisa." },
          ],
        },
        caption: "Har bar mein “1 2 3 4” gino — rests ke beech bhi.",
      },
      { key: "Topi ya gaddha? **Half rest** apni line pe **baithta** hai (topi, hat). **Whole rest** apni line se **neeche latakta** hai (gaddha, hole) — yeh bhaari rest hai, isliye latakta hai.", title: "Inme aasaani se confusion hota hai" },
      { p: "**Stems** (note se nikalti seedhi dandi) upar ya neeche, dono taraf ho sakte hain. Yeh sirf is baat pe depend karta hai ki note kahan baitha hai — neeche wale notes ka stem upar jaata hai, upar wale notes ka neeche. Isse length kabhi nahi badalti." },
    ],
    checks: [
      { q: "Kitne eighth notes milke ek half note jitne lambe hote hain?", why: "Half note 2 beat ka hai; har eighth ½ beat ka → 4." },
      { q: "Yeh kaunsa rest hai?", why: "Yeh middle line pe topi ki tarah baitha hai — half rest. Whole rest upar wali line (4th line) se neeche latakta hai." },
      { q: "[S R G m] chaar swaron ko ek matra mein fit kar deta hai. Staff pe yeh chaar…", why: "Ek beat ke chaar hisse = sixteenths (chaugun)." },
    ],
  },

  "rm-time": {
    why: "Time signature batata hai ki beats kaise group hoti hain — taaki pata ho ki har bar ki pehli, zordaar beat (uska chhota sa sam) kahan aati hai. Isse tum kisi bhi piece ko pehle note se gin sakte ho, bars ko taal ke cycle se mila sakte ho, aur jab dhun beat 1 se pehle shuru ho to sahi waqt pe shuru kar sakte ho. Iske bina har note sahi bajakar bhi tum beat se bahar gir sakte ho.",
    intro: "Music chhote, barabar dabbon (boxes) mein kata hota hai jinhe **bars** kehte hain. Shuru mein ek ke upar ek rakhe do number — **time signature** — batate hain ki har dabbe mein kitni beats aati hain.",
    blocks: [
      {
        annotated: {
          marks: [
            { text: "clef ke baad ek ke upar ek do number. **Upar wala 4** = har bar mein **4 beats**. **Neeche wala 4** = ek beat ek **quarter note** ke barabar hai." },
            { text: "har bar ki pehli beat sabse **zordaar** hoti hai — ek chhota sa **sam**. Uspe thoda zor do." },
            { text: "staff pe upar se neeche ek patli line. Yeh ek bar ko band karti hai, aur ginti phir se **1** se shuru hoti hai." },
            { text: "ek hi note poore bar ko bhar deta hai: **4 beats**. Har bar ka jod 4 hota hai." },
            { text: "ek patli line aur ek moti line: **khatam**." },
          ],
        },
        caption: "Notes ke neeche chhote number beats hain — inhe zor se gino.",
      },
      { p: "**Bar** (isse **measure** bhi kehte hain) beats ka ek dabba hai. Ek piece mein har bar mein **utni hi beats** hoti hain, isliye tum hamesha gin sakte ho “1 2 3 4, 1 2 3 4…”." },
      { key: "**Upar wala number** = ek bar mein kitni beats. **Neeche wala number** = kaunsa note ek beat ka hai: **4** = quarter note. (Aage chalke **2** = half note aur **8** = eighth note bhi dekhoge.)" },
      { heading: "Bars aur taal" },
      { p: "Bar taal ke **vibhag** jaisa kaam karta hai: ek zordaar beat se shuru hota hai aur phir dohraata hai. Taal ka ek poora cycle aam taur pe kuch bars mein poora hota hai." },
      {
        symbols: [
          { meaning: "har bar mein 4 beats. 2 bars = ek Keherwa cycle (8 matra); 4 bars = ek Teentaal cycle (16)." },
          { meaning: "4/4 likhne ka bas ek aur tareeka." },
          { meaning: "har bar mein 3 beats: waltz, minuet (naach wali dhunein). 2 bars = ek Dadra cycle (6 matra)." },
          { meaning: "har bar mein 2 beats: march, polka, aur kai lok-dhunein (folk tunes)." },
        ],
        title: "Sabse pehle milne wale time signatures",
      },
      { caption: "3/4 — gino **1 2 3**. Do bars = ek **Dadra** cycle: dha dhi na | dha ti na." },
      { heading: "Pick-up notes" },
      { p: "Bahut si dhunein beat 1 se **pehle** shuru hoti hain, ek chhote pehle bar ke saath jise **pick-up** (ya upbeat) kehte hain — jaise koi gaana jo sam se pehle wali aakhri matra pe shuru hota hai." },
      {
        annotated: {
          marks: [
            { text: "is pehle bar mein sirf **1 beat** hai. Mann mein **“1 2 3”** gino, aur A ko **4** pe bajao." },
            { label: "Pehle poore bar ki beat 1", text: "zordaar beat — dhun ka **sam**." },
            { label: "Chhota aakhri bar", text: "sirf **3 beats**. 1 beat wale pick-up ke saath milke yeh ek poora 4 ka bar banata hai." },
          ],
        },
        caption: "Ek beat ka pick-up — aur aakhri bar, jo match karne ke liye ek beat chhota hai.",
      },
      {
        steps: [
          "Bajane se pehle **ek khaali bar zor se gino**: “1 2 3 4”.",
          "Bajate waqt bhi ginti chalu rakho — beat ke number bolo, ya mann mein socho.",
          "Agar dhun mein pick-up hai, to uski beat tak gino (“1 2 3…”) aur wahin se shuru karo.",
        ],
      },
    ],
    checks: [
      { q: "3/4 ka matlab kya hai?", options: ["Har bar mein 3 beats, har beat ek quarter note", "Har bar mein 4 beats, har beat ek third", "4 beats wale 3 bars"], why: "Upar wala number = bar mein beats (3). Neeche wala number = woh note jise ek beat milti hai (4 = quarter note)." },
      { q: "4/4 ke kitne bars milke Teentaal ka ek cycle banate hain?", why: "16 matra ÷ har bar mein 4 beat = 4 bars." },
      { q: "4/4 ka ek piece aise bar se shuru hota hai jisme sirf ek quarter note hai. Use kab bajaoge?", options: ["Beat 1 pe", "Beat 4 pe — pehle mann mein 1 2 3 gino", "Jab tum ready ho"], why: "Yeh pick-up hai: gayab beats pehle aati hain, isliye 1 2 3 gino aur 4 pe bajao." },
    ],
  },

  "rm-counting": {
    why: "Beats ko zor se bolna — “1 e & a” — kaale notes se bhare page ko aisi rhythm bana deta hai jo tum bajane se pehle hi dimaag mein sun sako. Har shabd batata hai ki beat ke andar note kahan girta hai, kuch waise hi jaise theke ke bol bolna. Iske bina eighths aur sixteenths aapas mein ghul-mil jaate hain, aur tum jaldi ya der se bajane lagte ho.",
    intro: "Rhythm sahi bajane ke liye **beats zor se bolo**. Har note length ke apne shabd hote hain.",
    blocks: [
      { p: "Har bar zor se gino: **“1 2 3 4”**. Har number ek beat hai — ek quarter note. Jab ek beat chhote notes mein bant jaati hai, to tum numbers ke beech chhote-chhote shabd jod dete ho." },
      {
        compare: [
          { note: "beat pe ek note" },
          { note: "bolo “one-and”" },
          { note: "bolo “one-ee-and-uh”" },
          { note: "ek eighth, phir do sixteenths" },
          { note: "do sixteenths, phir ek eighth" },
        ],
        head: ["Sargam mein", "Staff pe", "Tum bolte ho"],
      },
      { key: "**“1 e & a”** ko aise bolo: **“one-ee-and-uh”**. Number hamesha beat ki **shuruaat** pe aata hai, aur **&** theek **beech mein** (aadhe raste pe)." },
      {
        annotated: {
          marks: [
            { text: "ek note, ek beat — bolo **“1”**." },
            { label: "Do eighth notes", text: "**ek beam** (jodne wali moti line) se jude hue: beat 2 mein do notes — bolo **“2 &”**." },
            { label: "Chaar sixteenth notes", text: "**do beams** se jude hue: beat 3 mein chaar notes — bolo **“3 e & a”**." },
            { text: "bolo **“4”**." },
          ],
        },
        caption: "Notes ke neeche likhe chhote shabd wahi hain jo tumhe bolne hain.",
      },
      { p: "**Beams ek beat ke notes ko group karte hain.** Jo notes ek beam se jude hain, woh sab ek hi beat ke andar fit hote hain. **Beam-beam karke** padho, note-note karke nahi — bahut aasaan ho jaata hai." },
      { caption: "Play dabao aur saath mein zor se gino." },
      {
        steps: [
          "Pair se ek steady beat thapthapao.",
          "Jab yeh baj raha ho, ginti ke shabd rhythm mein bolo.",
          "Bolte-bolte rhythm pe taali bajao.",
          "Phir ise ek open string pe bajao, ginti chalu rakhte hue.",
        ],
      },
    ],
    checks: [
      { q: "Beat 3 ke doosre sixteenth pe kya bolte ho?", why: "“3 e & a” — doosra sixteenth “e” hai." },
      { q: "Is beat ko gino.", why: "Ek eighth (1), phir do sixteenths (& a)." },
      { q: "Kaunsi sargam line ki rhythm “1 & 2 &” hai?", why: "Har beat mein do swar (dugun) = eighths." },
    ],
  },

  "rm-dotted": {
    why: "Kuch notes ko 3 beat ya 1½ beat tak chalna hota hai — kisi bhi akeli note shape se zyada. Dot aur tie se page yahi batata hai. Inhe sahi padh liya, to har note ko theek utni der hold karoge, beech mein kaatoge nahi. Yeh sargam ke S [- R] wala hi idea hai, aur is stage ke aakhir mein Ode to Joy ke liye yeh chahiye.",
    intro: "Kabhi-kabhi note ko **apni shape se zyada** der tak chalna hota hai — 3 beat, ya 1½ beat. Do sign yeh kaam karte hain: **dot** (chhota bindu) aur **tie** (do notes ko jodne wali curve).",
    blocks: [
      { heading: "Dot" },
      { p: "**Dot** ek chhota gol bindu hai jo note head (note ka gol hissa) ke theek **daayein** (right) taraf hota hai. Yeh note mein **uski apni length ka aadha aur** jod deta hai." },
      {
        annotated: {
          marks: [
            { text: "ek half note (2 beat) + uska dot (1 aur) = **3 beats**. “1 2 3” bolo aur bow chalta rahe." },
            { text: "beat **4**." },
            { text: "1 beat + ½ = **1½ beats**. **1** pe shuru karo aur beat 2 mein bhi pakde raho…" },
            { text: "…yeh chhota note beat 2 ke **&** pe aata hai aur use poora karta hai." },
            { text: "beats **3 4**." },
          ],
        },
        caption: "Dotted quarter pe, “2” ginte waqt bhi aawaz chalti rahe.",
      },
      { key: "Dot note ki **apni length ka aadha** jodta hai: half note 2 + 1 = **3 beats** · quarter 1 + ½ = **1½ beats** · eighth ½ + ¼ = **¾ beat**." },
      {
        compare: [
          { note: "3 beat" },
          { note: "1½ + ½ beat" },
          { note: "¾ + ¼ beat" },
        ],
        head: ["Sargam mein", "Staff pe", "Ginti"],
      },
      { p: "Sargam mein **dash (-)** swar ko hold karta hai. **S [- R]** Sa ko Re se pehle aadhi beat aur pakde rakhta hai — bilkul dotted quarter + eighth jaisa. Ginti mein gol bracket wale shabd, jaise (2), **mann mein** gine jaate hain, jab tak note baj raha hai." },
      { heading: "Tie" },
      { p: "**Tie** ek curve (mudi hui line) hai jo **ek hi pitch ke do notes** ko jodti hai. Pehla note bajao aur doosre ke khatam hone tak **pakde raho** — doosra note dobara mat bajao." },
      {
        annotated: {
          marks: [
            { text: "yahan se shuru hone wali curve is **A** ko agle **A** se jodti hai. A ko beat 4 pe bajao aur bar line ke paar **hold karo**." },
            { label: "Bar line ke paar", text: "tie hi woh tareeka hai jisse note **agle bar mein** bhi bajta rehta hai." },
            { label: "Tie wala note", text: "**ise dobara mat bajao** — yeh sirf apni length jodta hai. A chalta hai 1 + 1 = **2 beats**, ek hi bow mein." },
          ],
        },
        caption: "Tie do A ko jodke ek 2-beat ka note bana deta hai.",
      },
      { key: "**Tie** = **same note** ke beech curve: ek lambi aawaz. **Alag-alag** notes ke upar curve **slur** hai — woh chapter 10 mein.", title: "Tie ya slur?" },
      { p: "Dot asal mein **tie likhne ka chhota tareeka** hai: dotted quarter bilkul waisa hi sunai deta hai jaisa ek quarter jo tie se ek eighth ke saath juda ho." },
      { caption: "Bar 1 mein dot hai, bar 2 mein tie. Play dabao: dono same sunai dete hain." },
      {
        steps: [
          "Eighths zor se gino, ek barabar speed mein: “**1 & 2 & 3 & 4 &**”.",
          "Dotted quarter in mein se **teen** shabd tak chalta hai: **1** pe shuru karo aur “**& 2**” tak hold karo.",
          "Agla note uske baad wale **&** pe bajao.",
          "Pehle taali bajake karo, phir open string pe bajao. Tie wale notes ek hi bow mein rehte hain.",
        ],
      },
    ],
    checks: [
      { q: "4/4 mein dotted half note kitni der chalta hai…", why: "Half note 2 beat ka hai; dot uska aadha (1) jodta hai → 3 beats." },
      { q: "Yeh do A ek tie se jude hain. Kya karoge?", options: ["A do baar bajao", "A ek baar bajao aur dono ki length tak hold karo", "Dono ke beech bow rok do"], why: "Tie ek lamba note banata hai: 2 + 2 = 4 beats, beech mein koi nayi shuruaat nahi." },
      { q: "Kaunsi sargam “dotted quarter + eighth, phir ek half note” se match karti hai?", why: "S dedh beat chalta hai ([- R] use aadhi beat aur pakadta hai), R aakhri aadhi beat leta hai, aur G - half note hai." },
    ],
  },

  "rm-accidentals": {
    why: "Sharp, flat aur natural se staff komal aur tivra swar likhta hai. Inhe padh paoge to pata chalega ki kab finger ko thoda khisakna hai — jaise komal Re ke liye 1st finger ko peeche kheenchna. Ek bhi chhoot gaya to tum half step galat bajaoge: galat swar, jahan music komal maangta hai wahan shuddh.",
    intro: "Teen chhote sign note ko music ke **sabse chhote kadam** jitna upar ya neeche karte hain. Yeh idea tum sargam se pehle hi jaante ho: **komal** aur **tivra** swar.",
    blocks: [
      {
        symbols: [
          { meaning: "# sign jaisa dikhta hai. Note ko half step (sabse chhota kadam) ooncha bajao." },
          { meaning: "chhote b jaisa dikhta hai. Note ko half step neecha bajao." },
          { meaning: "do poonch wala chhota dabba. ♯ ya ♭ ko cancel karta hai: wapas saada (plain) note." },
        ],
      },
      { p: "**Half step** music ka sabse chhota kadam hai — Ga se Ma, ya Ni se Sa'. Violin pe yeh do fingers hain jo ek doosre ko **chhoo** rahi hain." },
      {
        annotated: {
          marks: [
            { text: "note ke theek **pehle** (baayein taraf) likha jaata hai, usi line ya space pe. F ban jaata hai **F♯** — half step ooncha." },
            { text: "sharp ko **cancel** karta hai: wapas saada **F**." },
            { text: "B ban jaata hai **B♭** — half step neecha." },
            { text: "flat ko cancel karta hai: wapas saada **B**." },
          ],
        },
        caption: "Har sign apne note ke theek pehle baitha hai. Notes pe tap karke farak suno.",
      },
      { key: "**♯ sharp** = half step **ooncha** · **♭ flat** = half step **neecha** · **♮ natural** = cancel, wapas saada note." },
      { heading: "Staff pe komal aur tivra" },
      { p: "**Sa = D** ho, to har komal swar apne shuddh swar se half step **neeche** hota hai, aur tivra Ma shuddh Ma se half step **upar**. Staff pe iska matlab hai ek ♭, ek ♮ ya ek ♯." },
      {
        compare: [
          { note: "komal Re" },
          { note: "komal Ga" },
          { note: "tivra Ma" },
          { note: "komal Dha" },
          { note: "komal Ni" },
        ],
        head: ["Swar (Sa = D)", "Staff pe", "Notes"],
      },
      { p: "Sa = D ho, to komal Ga aur komal Ni bas **saade** (plain) notes F aur C hain. Table mein ♮ sirf us ♯ ko cancel karta hai jo unke theek pehle likha hai." },
      { p: "Violin pe yeh finger ki chhoti-chhoti harkatein hain. D string pe **E♭**: 1st finger ko scroll ki taraf **peeche** kheencho. **F** (komal Ga): 2nd finger ko peeche kheencho, jab tak woh 1st ko **chhoo** na le." },
      { heading: "Sign kitni der tak chalta hai?" },
      {
        annotated: {
          marks: [
            { label: "Yahan ka ♯…", text: "is F ko **F♯** banata hai." },
            { label: "…abhi bhi F♯", text: "koi sign nahi, phir bhi yeh **sharp hi hai**: sign apne bar ke aakhir tak chalta hai." },
            { label: "Bar line = reset", text: "bar line ke baad sign bhula diya jaata hai." },
            { label: "Saada F", text: "is bar mein koi sign nahi, isliye yeh phir se **F natural** hai." },
          ],
        },
        caption: "Notes ke neeche wale letters batate hain ki tum asal mein kya bajate ho.",
      },
      { key: "♯, ♭ ya ♮ **agli bar line tak** chalta hai — aur sirf **usi line ya space** wale notes pe.", title: "Niyam (rule)" },
      { p: "**Ek finger, do naam.** Violin pe F♯ aur G♭ ek hi finger hain. Music naam swar ke **apne letter** se chunta hai: Sa = D ho to Re hamesha kisi na kisi tarah ka **E** hai. Isliye komal Re ko **E♭** likhte hain, D♯ kabhi nahi." },
      { caption: "D pe **Bhairavi thaat**: S r g m P d n S'. Har komal swar ya to flat hai ya saada note." },
    ],
    checks: [
      { q: "Note ke aage laga ♯, ♭ ya ♮ kitni der chalta hai?", options: ["Ek note tak", "Bar ke aakhir tak", "Poore piece mein"], why: "Agli bar line tak, aur sirf usi line ya space wale notes ke liye." },
      { q: "Sa = D ho, to tivra Ma hai…", why: "Shuddh Ma G hai; tivra use half step upar le jaata hai → G♯." },
      { q: "Teesre note ka naam batao.", why: "Uske aage laga ♮ bar mein pehle aaye sharp ko cancel kar deta hai." },
    ],
  },

  "rm-keys": {
    why: "Key signature har line ki shuruaat mein ek hi baar bata deta hai ki poore piece mein kaunse notes sharp ya flat hain — aur yeh bhi ki Sa kahan hai. Ise pehle padh liya, to pehle note se pehle hi fingers set ho jaati hain; bajate-bajate galat note pakadne nahi padte. Ise chhod diya, to poore piece mein jahan F♯ chahiye wahan F bajaoge.",
    intro: "Har F ke aage ♯ likhna thaka deta hai. Isliye piece ko jo sharps ya flats chahiye, woh har line ki shuruaat mein **ek baar** likh diye jaate hain. Signs ke us group ko **key signature** kehte hain.",
    blocks: [
      {
        annotated: {
          marks: [
            { text: "clef ke theek baad. **Top line** wala ♯ matlab **F♯**; **3rd space** wala ♯ matlab **C♯**." },
            { label: "F♯, bina sign ke", text: "key signature ne pehle hi har F ko sharp bana diya — is neeche wale ko bhi, jo 1st space mein hai." },
            { label: "C♯, bina sign ke", text: "har C bhi sharp hai: A string, **high** 2nd finger." },
          ],
        },
        caption: "D major. Neeche likhe letters batate hain ki tum asal mein kya bajate ho.",
      },
      { key: "Key signature **poore piece** ke liye aur **har octave** (saptak) mein lagta hai: top line ke F pe laga ek ♯ **saare** F ko sharp kar deta hai. Yeh har line ki shuruaat mein dohraya jaata hai." },
      { p: "Yeh **key** bhi batata hai — ghar ka note, yaani tumhara **Sa**. Do sharps (F♯ C♯) = **D major**, to Sa = D." },
      { heading: "Key ka naam batao" },
      {
        steps: [
          "**Sharps:** **aakhri** sharp (sabse daayein wala) us key ka **Ni** hota hai. Sa usse **ek half step** upar hai. F♯ C♯ → C♯ Ni hai, to Sa = **D**: D major.",
          "**Flats:** **aakhri** flat us key ka **Ma** hota hai. Wahan se chaar note neeche gino — m, G, R, **S** — aur Sa mil jaayega. B♭ E♭ → E♭ (m), D (G), C (R), **B♭** (S): B♭ major. Tum hamesha aakhri se pehle wale flat pe hi pahunchoge.",
          "**Ek flat** (B♭): isi tarah neeche gino — B♭ (m), A (G), G (R), **F** (S): **F major**. **Koi sign nahi** = **C major**.",
        ],
      },
      { key: "Ye rules ratne ki zaroorat nahi hai. **Neeche ki chhe keys** se violin pe lagbhag sab kuch baj jaata hai — unhe ek nazar mein pehchaanna seekho. Rules sirf tab kaam aate hain jab koi naya signature dikhe.", title: "Kya ye seekhna zaroori hai?" },
      { p: "Sharps hamesha isi order mein jude hote hain: **F C G D A E B**. Flats ulte order mein aate hain: **B E A D G C F**." },
      {
        symbols: [
          { meaning: "F♯. Sa = G (open G string)." },
          { meaning: "F♯ C♯. Sa = D (open D string)." },
          { meaning: "F♯ C♯ G♯. Sa = A (open A string)." },
          { name: "C major · koi sign nahi", meaning: "saare saade (plain) notes. Sa = C." },
          { meaning: "B♭. Sa = F." },
          { meaning: "B♭ E♭. Sa = B♭." },
        ],
        title: "Violin ke liye aasaan keys",
      },
      { heading: "Key tumhe Sa deti hai" },
      { p: "**Major** key mein signature tumhe Sa se shuru karke saare **shuddh** swar (Bilawal thaat) de deta hai — koi extra sign nahi chahiye. Sa badlo, to signature bhi uske saath badal jaata hai." },
      { caption: "**G major**, ek sharp: Sa = G, aur F♯ Ni hai." },
      { caption: "**F major**, ek flat: Sa = F, aur B♭ Ma hai." },
      { heading: "Key tumhari fingers ko khiskaati hai" },
      { p: "Har sharp ya flat badal deta hai ki **finger kahan jaati hai**. Neeche keys badal ke dekho ki kaunsi fingers ek doosre ko chhooti hain: **D major** mein D aur A strings pe 2nd aur 3rd finger chhooti hain; **G major** mein A string ki 2nd finger peeche aakar 1st ko chhooti hai (C natural); **F major** mein A string pe 1st finger B♭ ke liye peeche khisakti hai." },
      null,
      { key: "**Bar ke andar** likha ♯, ♭ ya ♮ key signature se jeet jaata hai — par sirf bar line tak. D major mein komal Ga **F♮** likha jaata hai.", title: "Bar ke andar wale sign phir bhi jeette hain" },
    ],
    checks: [
      { q: "Yeh signature kis major key ka hai?", why: "Teen sharps, F♯ C♯ G♯. Aakhri G♯ hai, aur G♯ se half step upar A hai." },
      { q: "B♭ major mein, middle line pe bina sign wala B kaise bajaoge…", why: "Key signature har B ko flat kar deta hai." },
      { q: "D major mein C♯ kaunsa swar hai?", why: "C♯ D se upar 7th step hai: shuddh Ni." },
    ],
  },

  "rm-sargam": {
    why: "Yahan tumhari dono bhashayein milti hain. Staff pe Sa dhoondhna aa gaya, to koi bhi likhi hui melody sargam ban jaati hai jise tum gaa sako — aur jo sargam tum jaante ho, use violin ke liye aaram wali key mein staff pe likh sakte ho. Iske bina staff aur sargam do alag duniya reh jaate hain, aur har dhun do baar seekhni padti hai.",
    intro: "Sargam note ko uski **Sa se doori** se naam deta hai. Staff use uske **exact pitch** (aawaz ki asli oonchai) se naam deta hai. Ek baar pata chal jaaye ki Sa kahan hai, to staff ki koi bhi melody sargam mein padh sakte ho — aur koi bhi sargam staff pe likh sakte ho.",
    blocks: [
      { p: "**Sargam khisakta hai; staff nahi.** S woh koi bhi note hai jise tum ghar chuno. Par staff ki ek line ka matlab hamesha same pitch hota hai — 2nd line **hamesha G** hai." },
      { heading: "Staff ki melody sargam mein padho" },
      {
        steps: [
          "**Sa dhoondho.** Key signature batata hai (chapter 8): 1 sharp → G major → **Sa = G**. Dhunein aksar **Sa pe khatam** hoti hain, isliye aakhri note bhi check karo.",
          "**Pehle note ka** swar naam batao (neeche wali table madad karegi).",
          "**Phir kadam-kadam chalo.** Line → uske bagal wala space (ya space → line) = **agla** swar. Line → agli line = ek swar **chhod do** (skip).",
        ],
      },
      {
        annotated: {
          marks: [
            { text: "to **Sa = G** — 2nd line, wahi jiske chaaron taraf clef ghoomta hai." },
            { text: "dhun ghar se shuru hoti hai, G pe." },
            { label: "Re: agla kadam", text: "line → theek upar wala space = **agla** swar." },
            { label: "Pa: ek chhalaang (skip)", text: "middle line → 4th line beech ka ek space phaand jaati hai, isliye ek swar chhoot jaata hai: Ga, (Ma), **Pa**." },
            { label: "Phir se Sa", text: "dhun ghar pe khatam hoti hai." },
          ],
        },
        caption: "Notes ke neeche swar, Sa = G ke saath.",
      },
      { heading: "Tumhare Sa ke liye har swar" },
      { p: "Yeh table har swar ko **tumhare** Sa ke hisaab se note ke naam mein badal deta hai. Settings mein Sa badlo, to yeh bhi update ho jaata hai." },
      null,
      { heading: "Same sargam, alag keys" },
      { caption: "S R G m | P G | S, **Sa = D** ke saath…" },
      { caption: "…aur wahi swar **Sa = G** ke saath: alag lines aur spaces, par same sargam." },
      { key: "Sa khiskao to **har swar uske saath khisakta hai**. Isiliye staff ko key signature chahiye aur sargam ko nahi." },
      { heading: "Sargam ko staff pe likho" },
      {
        steps: [
          "**Aisa Sa chuno** jo violin pe aaram se baje: **D**, **A** ya **G** (open strings) sabse aasaan hain.",
          "**Uska key signature lagao**: Sa = D → D major, do sharps. Ab shuddh swaron ko koi extra sign nahi chahiye.",
          "**Har swar table mein dekho**: Sa = D ho to S R G m P = D E F♯ G A.",
          "**Rhythm jodo**: ek matra = ek quarter note, [S R] = do eighths, S - = ek half note.",
        ],
      },
      { p: "App ke har notation wale song ka ek **Staff** view bhi hai — apna likha hua check karne ka achha tareeka." },
    ],
    checks: [
      { q: "Sa = A ho, to Pa kaunsa note hai?", why: "Pa Sa se paanch letter upar hai (perfect 5th): A B C D E." },
      { q: "Yeh phrase G major mein hai (Sa = G). Ise sargam mein bolo.", why: "B = Ga, A = Re, G = Sa, aur 4th line wala D = Pa." },
      { q: "Alag keys ke do songs staff pe alag dikhte hain, par sargam mein same padhe jaate hain, kyunki…", options: ["staff fixed hai, sargam Sa ke saath khisakta hai", "violin ko dobara tune kiya jaata hai", "sargam sharps ko ignore karta hai"], why: "Sa khiskao to har swar uske saath khisakta hai; staff ki lines kabhi nahi hilti." },
    ],
  },

  "rm-marks": {
    why: "Notes aur rhythm batate hain kya bajana hai; yeh marks batate hain kaise — zor se ya dheere, smooth ya chhota, aur bow kis taraf chalega. Inhi se sahi notes ki ek line music ban jaati hai. Slur chhoota to jahan phrase smooth rehna chahiye wahan bow badal doge; tie chhoota to ek note do baar baja doge.",
    intro: "Notes aur rhythm ke alawa music mein chhote **marks** hote hain jo batate hain **kaise** bajana hai: zor se ya dheere, smooth ya chhota, bow kis taraf chalana hai. Yeh sabse pehle milne wale marks hain.",
    blocks: [
      { heading: "Zor se aur dheere" },
      { p: "**Dynamics** staff ke neeche likhe letters hain jo batate hain kitna zor se bajana hai. Yeh Italian shabd hain: **p** = piano (dheere, soft), **f** = forte (zor se, loud), **m** = mezzo (beech ka, medium)." },
      {
        annotated: {
          marks: [
            { text: "**dheere** (soft). Letter staff ke **neeche** baitha hai." },
            { text: "do lines jo munh ki tarah **khulti** jaati hain: **dheere-dheere zor** badhao." },
            { text: "**zor se** (loud)." },
            { text: "do lines jo **band** hoti jaati hain: **dheere-dheere halka** karo." },
            { label: "Phir se p", text: "wapas dheere." },
          ],
        },
        caption: "Dheere, badhte-badhte zor se, phir wapas dheere.",
      },
      {
        symbols: [
          { meaning: "bahut dheere" },
          { meaning: "dheere" },
          { meaning: "thoda dheere (medium soft)" },
          { meaning: "thoda zor se (medium loud)" },
          { meaning: "zor se" },
          { meaning: "bahut zor se" },
        ],
        title: "Bahut dheere se bahut zor tak",
      },
      { p: "Violin pe **zyada zor** = bow pe zyada wazan aur speed, bridge ke thoda paas. **Kam zor** = halka bow, fingerboard ke thoda paas." },
      { heading: "Slurs aur ties" },
      { p: "**Slur** ek curve (mudi hui line) hai jo **alag-alag** notes ke upar ya neeche hoti hai. Un sabko **ek bow** mein bajao: bow ek hi disha mein chalta rahe, sirf fingers badlo." },
      {
        annotated: {
          marks: [
            { text: "yeh curve **D aur E** ko jodti hai — do alag notes. Dono ko **ek bow** mein bajao." },
            { text: "F♯ aur G saath mein, agle bow mein." },
            { label: "Tie (slur nahi)", text: "yeh curve do **A** ko jodti hai — **same** note. Ek baar bajao aur hold karo: **4 beats**." },
          ],
        },
        caption: "Slur wale do jode, phir ek tie.",
      },
      { key: "**Alag** notes pe curve = **slur**: ek bow. **Same** note ke beech curve = **tie**: ek lamba note.", title: "Slur ya tie?" },
      { p: "Sargam ki bhasha mein, slur aisa hai jaise kai swar **ek saans** mein gaana. Har note phir bhi saaf shuru hota hai — slur mein slide (ghaseetna) nahi hota. (Slide wali **meend** ka apna alag sign hai, jo course mein aage aayega.)" },
      { heading: "Bow ki disha" },
      {
        annotated: {
          marks: [
            { text: "chhoti si **table** (mez) jaisa dikhta hai. Bow ko **frog se** (bow ka woh sira jahan tumhara haath hai) tip ki taraf **kheencho**." },
            { text: "**V** jaisa dikhta hai. Bow ko **tip se** wapas frog ki taraf **dhakelo**." },
            { text: "saare **chaar** notes **ek** down-bow mein." },
          ],
        },
        caption: "Bow marks notes ke upar baithte hain.",
      },
      { key: "Bow marks nahi hain? Bas **baari-baari** chalao: down, up, down, up. Slur apne saare notes ke liye ek hi disha rakhta hai.", title: "Aam niyam" },
      { heading: "Chhota, zordaar, pakda hua" },
      {
        annotated: {
          marks: [
            { text: "note head (note ka gol hissa) ke **upar ya neeche** ek bindu — bagal mein nahi (bagal wala rhythm ka dot hota hai). **Chhota** bajao: note ke baad bow ko pal bhar rok do." },
            { text: "note ke paas chhota sa **>**: use **zor se** shuru karo, bow ke ek jaldi wale extra push ke saath." },
            { text: "ek chhoti sapaat (flat) line: note ko uski **poori length** tak pakdo, halka sa zor dete hue." },
            { text: "ek curve jiske andar dot hai, aankh jaisa. Note ko likhe hue se zyada der **hold** karo — jitna sahi lage — phir aage badho." },
          ],
        },
        caption: "Chhota, chhota, zordaar, poora — phir ek lamba hold.",
      },
      {
        symbols: [
          { meaning: "alag notes, ek bow" },
          { meaning: "same note jude hue: ek lambi aawaz" },
          { meaning: "frog se kheencho" },
          { meaning: "tip se dhakelo" },
          { meaning: "chhota, bow rukta hai" },
          { meaning: "zordaar shuruaat" },
          { meaning: "poori length, halka zor" },
          { meaning: "zyada der hold karo" },
        ],
        title: "Saare marks ek nazar mein",
      },
    ],
    checks: [
      { q: "Ek curve C♯ ko D se jodti hai. Yeh kya hai?", options: ["tie", "slur"], why: "Alag notes → slur: dono ek bow mein bajao. Tie sirf same note ko jodta hai." },
      { q: "Is note ke upar wale mark ka kya matlab hai?", why: "Chhoti table jaisa shape ⊓ down-bow hai: frog se shuru karo aur kheencho." },
      { q: "Kaunsa zyada zor se hai?", why: "mp = mezzo-piano, thoda dheere. mf = mezzo-forte, thoda zor se." },
    ],
  },

  "rm-practice": {
    why: "Yahan is stage ki saari cheezein ek asli dhun pe milti hain: key, time, rhythm aur notes. Bajane se pehle 30 second ka scan (jaldi se poori nazar daalna) woh aadat hai jisse tum naya piece har bar pe ruke bina padh paoge. Scan chhoda, to sharps aur dotted rhythm beech mein achaanak pakad lete hain.",
    intro: "Ab sab kuch ek asli dhun pe jodne ka waqt hai: Beethoven ki **Ode to Joy** (public domain — kisi ka copyright nahi, sabke liye free). Pehle ise scan karo, phir sargam mein padho, phir bajao.",
    blocks: [
      { heading: "1 · 30 second ka scan" },
      { p: "Ek bhi note bajane se pehle, chaar cheezein dhoondho. Aadha minute lagta hai aur baar-baar rukne se bacha leta hai." },
      {
        steps: [
          "**Key signature:** 2 sharps → **D major**, to **Sa = D**. Har F, F♯ hai aur har C, C♯.",
          "**Time signature:** 4/4 → gino **1 2 3 4**.",
          "**Range** (sabse neeche se sabse upar tak ke notes): sabse neecha note D hai (open D string), sabse ooncha A. Yeh 8 bars **D string** + open A pe hain: S R G m P.",
          "**Mushkil rhythm:** ek **dotted quarter + eighth**, bar 4 aur bar 8 mein.",
        ],
      },
      {
        annotated: {
          marks: [
            { text: "Sa = D. Har F aur C sharp hai." },
            { text: "har bar mein 4 beats." },
            { text: "**1½ beats**: **1** pe shuru karo, **2** mein bhi pakde raho…" },
            { text: "…aur 2 ke **&** pe note badlo." },
            { text: "**2 beats** hold karo: 3 4." },
          ],
        },
        caption: "Bar 3 aur 4 — mushkil rhythm, neeche ginti ke saath.",
      },
      { heading: "2 · Sargam mein padho" },
      { p: "Pehle ise sargam mein bolo ya gao: **G G m P | P m G R | S S R G | G [- R] R -**. [- R] Ga ko aadhi beat aur pakadta hai, phir Re aata hai — yahi dotted rhythm hai." },
      { caption: "Phrase 1 Re (E) pe khatam hota hai — yeh ek **sawaal** jaisa sunai deta hai." },
      { caption: "Phrase 2 **jawaab** hai: yeh ghar, yaani Sa (D), pe lautta hai." },
      { heading: "3 · Bajao" },
      {
        steps: [
          "Play dabao aur saath-saath **padho** — aankhein aawaz se thoda **aage** rakho.",
          "Ab apne violin pe saath mein bajao, padhte rehte hue.",
          "Phir aawaz band karo (**Songs → Ode to Joy → Play along**) aur khud bajao, **bina ruke**.",
        ],
      },
      { key: "Galat note pe **ruko mat**. Beat chalti rahe aur agla bar pakdo — padhna isi ko kehte hain.", title: "Padhne ka tip" },
    ],
    checks: [
      { q: "Bar 4 mein F♯ kitna lamba hai?", why: "Yeh dotted quarter hai: 1 + ½ = 1½ beats." },
      { q: "Sargam mein (Sa = D), bar 1 hai…", why: "F♯ F♯ G A = Ga Ga Ma Pa." },
      { q: "In 8 bars mein se lagbhag saare kaunsa string bajata hai?", why: "D E F♯ G = open D aur fingers 1 2 3. A ya to 4th finger se bajta hai ya open A string se." },
    ],
  },

  "rm-quiz": {
    why: "Note ka naam batana turant hona chahiye — jaise tum bina soche Sa aur Re ka farak jaante ho. Yeh quiz roz kuch minute mein wahi speed banata hai, aur har note sunai bhi deta hai, taaki aankhon ke saath kaan bhi seekhe. Jab tak yeh apne aap na hone lage, har naya piece dheema lagega, kyunki har note ek-ek karke sochna padega.",
    intro: "Ek chhota sa game: staff pe ek note aata hai, aur tum uska **naam batate** ho. Roz kuch minute — isi tarah notes padhna apne aap hone lagta hai.",
    blocks: [
      { p: "Jawaab **letter** se de sakte ho (D, E, F♯…), **swar** se, ya **fingerboard** pe jagah dikhake. Quiz ke upar wala settings bar (jisme ✎ pencil hai) tap karo, aur chuno ki kaunse **Notes** practice karne hain aur **Answer with** mein kaise jawaab dena hai. Har jawaab ke baad note sunai deta hai, taaki tumhara kaan bhi seekhe." },
      {
        steps: [
          "**Open strings** se shuru karo, phir **On the staff** (chapter 1 wali lines aur spaces).",
          "Uske baad: **D & A strings**, phir **Ledger lines**, phir poora **1st position**.",
          "Chapter 7 aur 8 ke baad **Sharps & flats** aur **In a key** bhi jodo.",
          "Jab koi set aasaan lagne lage, **⚡ 60-s sprint** dabao aur apna best score todne ki koshish karo.",
        ],
      },
      { key: "**Roz kuch minute** hafte mein ek baar ke ek ghante se behtar hai. Speed baar-baar karne se aati hai. Course mein aage, **3rd position** aur **High notes** sets bhi try karna.", title: "Tez kaise bano" },
    ],
  },
};
