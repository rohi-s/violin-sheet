// Hinglish for Read-music chapters — Intermediate stage. See lib/hinglish.js for the format.
export default {
  "rm-minor": {
    why: "Is lesson ke scale bajane ke liye iski zaroorat nahi hai. Yeh padhte waqt kaam aata hai: koi piece dekhne mein G major jaisa lagta hai, par E pe khatam hota hai aur udaas sunai deta hai — yeh chapter batata hai ki woh E minor hai, taaki tumhe pata ho ki Sa kahan hai. Aur minor keys tumhare jaane-pehchaane raagon jaisi hain: natural minor = Asavari thaat, aur harmonic minor Kirwani jaisa sunai deta hai.",
    intro: "Har key signature ke **do** matlab ho sakte hain: ek khushnuma (bright) **major** key, aur ek thodi udaas (dark) **minor** key — dono mein same sharps ya flats. Yahan seekhoge ki tum kaunsi key mein ho, aur saari keys ek gol chakkar (circle) mein kaise fit hoti hain.",
    blocks: [
      { p: "**Minor key** aisi sunai deti hai jaise **komal ga** wala raag. Uska sabse simple roop, **natural minor** scale, hai S R g m P d n — yaani Asavari thaat." },
      { heading: "Ek signature, do keys" },
      { p: "Har major key ki ek **relative minor** hoti hai jo **same key signature** use karti hai. Uska ghar ka note (uska Sa) major key ke Sa se **3 half step neeche** hota hai. (Half step = sabse chhota kadam, jaise S se r.)" },
      {
        annotated: {
          marks: [
            { label: "Ek sharp (F♯)", text: "wahi signature jo **G major** ka hai — par yeh scale **E** se shuru hota hai, isliye yeh **E minor** hai." },
            { label: "E = Sa", text: "minor key ka ghar ka note." },
            { label: "G = komal ga", text: "E se sirf 3 half step upar. Isi ki wajah se yeh minor hai." },
            { label: "C aur D = komal dha aur ni", text: "Asavari ke baaki do komal swar." },
          ],
        },
        caption: "E natural minor: G major ke hi note, bas E ko Sa maan ke.",
      },
      { key: "Relative minor dhoondhne ke liye major key se **3 half step neeche** gino: G → F♯ → F → **E**. Ulta jaana ho to **3 upar** gino." },
      {
        symbols: [
          { meaning: "koi sharp ya flat nahi" },
          { meaning: "1 sharp: F♯" },
          { meaning: "2 sharp: F♯ C♯" },
          { meaning: "3 sharp: F♯ C♯ G♯" },
          { meaning: "1 flat: B♭" },
          { meaning: "2 flat: B♭ E♭" },
        ],
        title: "Violin pe sabse zyada milne wale signatures (major key ka note dikhaya hai)",
      },
      { heading: "Major hai ya minor? Teen clue" },
      {
        steps: [
          "**Aakhri note** dekho. Music lagbhag hamesha apne ghar ke note — apne Sa — pe khatam hota hai.",
          "Shuru ke kuch note bhi dekho.",
          "Koi **extra sharp ya natural** dhoondho jo baar-baar aata ho. Minor music aksar apna 7th note upar kar deta hai: E minor mein baar-baar **D♯** dikhega, A minor mein **G♯**.",
        ],
      },
      { heading: "Minor ke teen roop" },
      { p: "Minor scale ke teen version hote hain. Sirf **upar ke do note** (dha aur ni) badalte hain." },
      {
        compare: [
          { note: "Asavari thaat" },
          { note: "7th upar kiya hua — raag Kirwani jaisa" },
          { note: "upar jaate waqt aisa; neeche aate waqt natural" },
        ],
        head: ["Scale ka upar wala hissa", "Staff pe (Sa = A)", "Naam"],
      },
      { caption: "A harmonic minor: upar kiya hua 7th, G♯ (shuddh N), accidental ki tarah likha jaata hai — har bar mein dobara." },
      { caption: "D melodic minor: upar jaate waqt B♮ aur C♯ (D N), neeche aate waqt wapas C♮ aur B♭ (n d). Bracket wale sign sirf yaad dilaane ke liye hain." },
      { heading: "Circle of fifths — paanchve (5th) ka chakkar" },
      null,
      { p: "Keys ko aise line mein lagao ki har agli key pichli se **5th upar** shuru ho — jaise Sa se Pa. Ghadi ki sui ki disha mein (clockwise) **har kadam pe ek sharp badhta hai**: C, G, D, A, E, B, F♯, C♯." },
      { p: "Ulti disha mein jaao to **har kadam pe ek flat badhta hai**: C, F, B♭, E♭, A♭, D♭, G♭, C♭." },
      { key: "Circle pe padosi keys ke **saat mein se chhe note same** hote hain. Pa ko naya Sa bana do, to sirf ek swar badalta hai (Ma tivra ho jaata hai) — isiliye music padosi keys mein aasaani se chala jaata hai." },
      { p: "Is tarah **15** major key signatures bante hain (0–7 sharp, 0–7 flat). Teen jodi sunne mein same hain par alag tarah likhi jaati hain: B = C♭, F♯ = G♭, C♯ = D♭." },
    ],
    checks: [
      { q: "Ek sharp ka matlab G major ho sakta hai, ya…", why: "G se 3 half step neeche E hai." },
      { q: "Koi key signature nahi, par G♯ baar-baar aata hai aur piece A pe khatam hota hai. Shayad yeh hai…", why: "A minor ka signature C major jaisa khaali hota hai; G♯ uska upar kiya hua 7th hai." },
      { q: "Circle of fifths pe clockwise, D ke baad kaunsi key aati hai?", why: "D se 5th upar A hai (ek aur sharp: G♯)." },
    ],
  },

  "rm-sixteenths": {
    why: "Tez runs, taans aur jaldi-jaldi wali bowing zyaadatar sixteenth notes mein likhi hoti hai. Yeh chapter sikhata hai ki ek nazar mein dekh lo ki beat kaise bata hai — chaar barabar note, ya koi lamba–chhota shape — aur use gin sako, taaki tez music bhaage nahi, steady rahe. Sargam mein yeh bas chaugun hai: ek matra mein chaar swar.",
    intro: "**Sixteenth note** ek bahut chhota note hai: **ek beat mein aise chaar note** aate hain. Yeh chapter dikhata hai ki yeh kaisa dikhta hai, ise kaise ginte hain, aur ek beat ke andar yeh kaun-kaun se shapes banata hai.",
    blocks: [
      { heading: "Sixteenth hota kya hai" },
      { p: "Ek beat lo — ek matra. Use **do** hisson mein baanto to do **eighth note** milte hain. **Chaar** hisson mein baanto to chaar **sixteenth note** milte hain. Yeh chaugun hai: ek matra ke time mein chaar swar." },
      {
        compare: [
          { note: "beat mein 1 note (thah)" },
          { note: "2 eighth (dugun)" },
          { note: "4 sixteenth (chaugun)" },
        ],
        head: ["Sargam mein", "Staff pe", "Tum bolte ho"],
      },
      { p: "Naam whole note se aaya hai: **16 sixteenth** milke ek whole note jitne lambe hote hain (4 beat × 4)." },
      {
        annotated: {
          marks: [
            { label: "Eighth note, akela", text: "bhara hua (filled) note head, ek stem (khadi line) aur **ek flag** (chhoti jhandi): ½ beat." },
            { label: "Sixteenth note, akela", text: "bilkul wahi, par **do flag** ke saath: ¼ beat." },
            { label: "Sixteenth rest", text: "ek tirchhi line jisme **do chhote hook** hain: ¼ beat ki chuppi (silence)." },
            { label: "Eighths, beam se jude", text: "group mein flag ki jagah **ek beam** (moti seedhi line) aa jaati hai jo notes ko jodti hai." },
            { label: "Sixteenths, beam se jude", text: "**do beam**: chaar sixteenth milke beat 4 bhar dete hain — bolo “4 e & a”." },
          ],
        },
        caption: "Flag ya beam gino: ek = eighth, do = sixteenth.",
      },
      { key: "**Ek** flag ya beam = eighth (½ beat). **Do** flag ya beam = sixteenth (¼ beat). Sixteenth rest mein **do** hook hote hain." },
      { heading: "Ginna: 1 e & a" },
      { p: "Beat 1 ke chaar sixteenth ko **“1 e & a”** bol ke ginte hain — “one-ee-and-uh”. Beat 2 mein “2 e & a”, aur aise hi aage." },
      { p: "**Number** beat ki shuruaat hai, **&** beat ka theek beech (aadha raasta), aur **e** aur **a** unke beech mein aate hain. Tabla ka **ti-ra-ki-ṭa** bhi aise hi kaam karta hai: ek matra mein chaar barabar bol." },
      { heading: "Paanch shapes" },
      { p: "Ek beat ke andar sixteenth notes eighth notes ke saath bhi mil jaate hain. Sirf **paanch common shapes** hain. Inhe tasveer ki tarah yaad karo — jaise tum koi jaana-pehchaana word spelling padhe bina pehchaan lete ho." },
      {
        compare: [
          { note: "chaar barabar note" },
          { note: "lamba, phir chhota-chhota" },
          { note: "chhota-chhota, phir lamba" },
          { note: "lamba–chhota, uchhalta hua" },
          { note: "chhota-lamba-chhota" },
        ],
        head: ["Sargam mein", "Staff pe ek beat", "Tum bolte ho"],
      },
      {
        annotated: {
          marks: [
            { label: "Dotted eighth", text: "eighth ke baad ek **dot** ho to woh beat ka ¾ hissa chalta hai. Yeh “1 e &” tak rehta hai." },
            { label: "…+ sixteenth", text: "iska doosra beam bas ek chhota sa **tukda (stub)** hai: yeh note akela sixteenth hai. Yeh jhat se **“a”** pe aata hai." },
            { label: "Sixteenth–eighth–sixteenth", text: "chhota-lamba-chhota: “2 e … a”. Beech wala note & ke upar se pakda rehta hai." },
            { label: "Eighth + do sixteenth", text: "lamba, phir chhota-chhota: “3 & a”." },
            { label: "Do sixteenth + eighth", text: "chhota-chhota, phir lamba: “4 e &”." },
          ],
        },
        caption: "Ek bar mein chaar shapes. Har ek ko dekhne ke liye number pe tap karo.",
      },
      {
        key: "Dotted eighth + sixteenth = **lamba–chhota**, uchhalti hui, ghode ki chaal jaisi (galloping) feel. Bolo “**1** … **a**”: e aur & tak note pakde raho, phir chhota note der se, **a** pe aata hai.",
        title: "Thoda mushkil wala",
      },
      { heading: "Tune mein sixteenths" },
      { caption: "Beam-beam karke padho — beam se juda har group ek beat hai." },
      {
        steps: [
          "Pair se beat pe tap karo aur ginti ke shabd bolo: “1 e & a 2 e & a…”.",
          "**Chhota bow** use karo — bow ke beech mein bas kuch centimetre, haath dheela rakho.",
          "Alag-alag bow mein down-up-down-up badalte raho, taaki har beat down-bow se shuru ho.",
          "Dheere shuru karo (har beat pe metronome ki ek click), aur jab aasaan lagne lage tabhi 4–6 BPM badhao.",
        ],
      },
    ],
    checks: [
      { q: "Note ko sixteenth kya banata hai?", options: ["khokhla (hollow) note head", "do flag, ya do beam", "uske baad ek dot"], why: "Ek flag ya beam = eighth; do = sixteenth (¼ beat)." },
      { q: "Is beat ko gino.", why: "Dotted eighth beat ka ¾ hissa chalta hai (1 e &); sixteenth “a” pe aata hai." },
      { q: "Kaunsa sargam beat “eighth + do sixteenth” hai?", why: "S beat ke chaar hisson mein se do leta hai (S -), phir R aur G ek-ek hissa." },
    ],
  },

  "rm-rests": {
    why: "Yahan ki zyaadatar tunes ke liye “Note lengths & rests” wale rest kaafi hain. Yeh chapter tab kaam aata hai jab koi note chhote eighth ya sixteenth rest ke turant baad shuru ho, ya jab tum orchestra ya band ka part bajao jisme likha ho “8 bar tak rest karo”. Dumdār tihai ke peeche bhi yahi ginti hai: teen phrases ke beech ke gap gine hue rest hote hain, andaaze se nahi.",
    intro: "**Rest** ek chuppi (silence) hai jise tum **ginte** ho. Is chapter mein chhote rest hain, rest kaise dikhate hain ki beat kahan hai, aur group music mein aane wala “8 bar tak rest” ka sign.",
    blocks: [
      { p: "Har note length ka usi length ka ek rest hota hai. Lambe rest tum “Note lengths & rests” mein dekh chuke ho. Yahan paanchon ek saath hain." },
      {
        symbols: [
          { meaning: "Poore ek bar ki chuppi. Ek chhota block jo 4th line ke neeche latka hota hai." },
          { meaning: "2 beat. Ek block jo beech wali line ke upar baitha hota hai." },
          { meaning: "1 beat. Ek zig-zag." },
          { meaning: "½ beat. Ek tirchhi line jisme ek hook hai, 7 jaisi." },
          { meaning: "¼ beat. Eighth rest jaisa, par do hook ke saath." },
        ],
        title: "Paanch rest",
      },
      { key: "**Hook** gino, bilkul notes ke flags ki tarah: **ek** hook = eighth rest (½ beat), **do** hook = sixteenth rest (¼ beat)." },
      { heading: "Rest dikhate hain ki beat kahan hai" },
      { p: "Jo note **beat ke beech mein (off the beat)** shuru hota hai, uske aage aksar ek chhota rest hota hai. Rest beat ki shuruaat ko bhar deta hai, taaki tum phir bhi dekh sako ki har beat kahan se shuru ho raha hai." },
      {
        annotated: {
          marks: [
            { label: "“1” pe eighth rest", text: "beat 1 ka pehla aadha hissa chup hai. Bow ruk ke intezaar karta hai." },
            { label: "“&” pe note", text: "beat ke theek **aadhe raaste** pe bajao. “(1)” dheere se phusphusa ke bolo, “&” pe bajao." },
            { label: "“3” pe sixteenth rest", text: "beat ke ek chauthai (¼) hisse ki chuppi; uske baad ke teen note “e & a” pe aate hain." },
          ],
        },
        caption: "Bracket wali ginti chup wali hai — use phusphusa ke bolo.",
      },
      {
        compare: [
          { note: "rest, phir & pe note" },
          { note: "chhota note, phir chuppi" },
          { note: "rest, phir teen sixteenth" },
        ],
        head: ["Sargam mein", "Staff pe ek beat", "Tum bolte ho"],
      },
      {
        key: "Chuppi ke **dauran bhi** ginte raho — bracket wali ginti phusphusa ke bolo. Isi se agla note time pe aata hai.",
        title: "Rest bhi gine jaate hain",
      },
      { heading: "Kisi bhi metre mein whole rest" },
      { p: "**Whole rest** ka matlab hai “yeh poora bar chup hai” — **kisi bhi** time signature mein: 4/4 mein 4 beat, 3/4 mein 3 beat, 2/4 mein 2 beat." },
      { heading: "Group music mein lambe rest" },
      { p: "Orchestra aur band ke parts mein lambi chuppi ko **ek** chaude rest se likhte hain, jiske upar ek number hota hai. Bar gino aur baaki instruments ko suno." },
      {
        annotated: {
          marks: [
            { label: "Multi-bar rest (kai bar ka rest)", text: "ek **moti patti** jiske upar number hai: **4 poore bar** rest karo. Aise gino: “**1** 2 3 4, **2** 2 3 4, **3** 2 3 4, **4** 2 3 4” — “1” ki jagah bar ka number bolte ho." },
            { label: "Rehearsal letter B", text: "**box mein likha letter**: music mein ek signboard. Sab log yahin se wapas bajana shuru karte hain." },
          ],
        },
        caption: "Chaar bar rest, phir letter B pe wapas aao.",
      },
      { p: "Violin pe rest ka matlab khaali baithna nahi, rest mein bhi kaam hota hai: bow uthao ya theek se jamao, agli finger rakh do, saans lo. Dumdār tihai mein teen phrases ke beech ke chhote gap (dum) bilkul aise hi rest hain — gine jaate hain, andaaze se nahi." },
    ],
    checks: [
      { q: "Kitne beat ki chuppi hai?", why: "Ek quarter rest (1) + ek half rest (2)." },
      { q: "Is beat mein tum kab bajaoge?", options: ["1 pe", "& pe", "a pe"], why: "Eighth rest beat ka pehla aadha bhar deta hai; note aadhe raaste pe, “&” pe shuru hota hai." },
      { q: "Moti patti jiske upar “8” likha ho, uska matlab…", options: ["8 note bajao", "8 bar tak rest karo", "ek octave upar bajao"], why: "Yeh multi-bar rest hai: 8 chup bar gino." },
    ],
  },

  "rm-syncopation": {
    why: "Bahut si tunes ek note ko beat se thoda pehle dhakel deti hain aur use aage tak pakde rakhti hain — isi se unme uchhal aur jaan aati hai. Agar tum ise padh nahi paoge, to woh note beat pe hi baja doge aur tune ka roop bigad jaayega. Yeh chapter tie aur slur ka farq bhi saaf karta hai: dono curve ek jaise dikhte hain, par bilkul alag baat kehte hain.",
    intro: "**Syncopation** ka matlab hai ki note do beat ke **beech mein** shuru ho aur agle beat ke upar se pakda rahe, taaki zor (push) beat se hatke pade. Ise normal notes se hi likhte hain — aur aksar tie ke saath.",
    blocks: [
      { heading: "Pehle yeh: tie hai ya slur?" },
      { p: "Tie aur slur dono mudi hui lines (curve) hain, isliye inme gadbad aasaani se ho jaati hai. Curve ke neeche ke notes dekho." },
      {
        annotated: {
          marks: [
            { label: "Tie", text: "ek curve jo **same pitch** (bilkul same note) ke do notes ko jodta hai. Note **ek hi baar** bajao aur dono lengths tak pakde raho: 2 + 1 = 3 beat." },
            { label: "Slur", text: "**alag-alag** notes ke upar curve. Sab ek hi **bow** mein bajao, sirf fingers badlo." },
          ],
        },
        caption: "Curve ke neeche same note = tie. Alag notes = slur.",
      },
      {
        key: "Curve ke neeche **same** note → **tie**: ek lambi awaaz. **Alag** notes → **slur**: ek bow.",
        title: "Tie ya slur?",
      },
      { heading: "Syncopation kaisa dikhta hai" },
      { p: "Har beat ko aadha karke gino: “1 & 2 & 3 & 4 &”. Aam taur pe note numbers pe shuru hote hain. Syncopation mein note kisi **&** pe shuru hota hai aur agle number ke upar se bajta rehta hai — isliye us number pe **koi naya note nahi** aata." },
      {
        annotated: {
          marks: [
            { label: "“&” pe shuru", text: "yeh quarter note beat 1 ke beech se shuru hota hai aur **beat 2 ke upar se pakda rehta hai**. Beat 2 pe koi naya note nahi — yahi syncopation hai." },
            { label: "“2 &” pe eighth", text: "agla note bhi beat ke beech mein aata hai." },
            { label: "Wapas beat pe", text: "beat 3 — rhythm phir se beat pe aa jaata hai." },
          ],
        },
        caption: "Bolo “1 & (2) & 3 4” — 2 ko phusphusa ke bolo, kyunki wahan kuch shuru nahi hota.",
      },
      {
        compare: [
          { note: "R & pe shuru hota hai aur 2 ke upar se pakda rehta hai" },
          { note: "wahi rhythm, tie se likha hua" },
          { note: "sab kuch & pe" },
        ],
        head: ["Sargam mein", "Staff pe do beat", "Tum bolte ho"],
      },
      { heading: "Bar ke andar tie kyun aate hain" },
      { p: "Music aise likha jaata hai ki tum hamesha **beat 3** dekh sako — 4/4 bar ka beech. Jo note beat ke beech mein shuru ho aur beat 3 ko chhupa de, use do tukdon mein todke **tie** kar dete hain. Tum phir bhi ek hi awaaz bajate ho." },
      {
        annotated: {
          marks: [
            { label: "B “2 &” pe shuru…", text: "beat ke beech se shuruaat." },
            { label: "…beat 3 ke upar tie", text: "tie B ko bar ke beech tak le jaata hai. **Ek** hi B bajao jo 1 beat chale; tie bas dikhata hai ki beat 3 kahan hai." },
          ],
        },
        caption: "Tie na hota to B ek quarter note hota jo beat 3 ko chhupa deta.",
      },
      { p: "Yeh feeling tum Hindustani music se jaante ho: mukhda jo matra ke thoda baad shuru hota hai aur phir bhi sam pe aake girta hai. Zor beat se door khinchta hai, phir wapas beat pe aata hai." },
      { heading: "Ise kaise padhein" },
      {
        steps: [
          "Zor se gino: “1 & 2 & 3 & 4 &”.",
          "Dekho har note kis ginti pe **shuru** hota hai — zaroorat ho to pencil se likh lo.",
          "Ginte hue taali bajao. Jis ginti pe koi naya note shuru nahi hota, wahan taali mat bajao.",
          "Phir bajao — pakde hue aur tie wale notes ke dauran bow chalta rahe.",
        ],
      },
      { caption: "Syncopation, bar ke andar ek tie, bar line ke paar ek tie, phir ek slur — ek bow." },
    ],
    checks: [
      { q: "Ek curve same pitch ke do notes ko jodta hai. Tum…", options: ["note do baar bajaoge", "ek baar bajaoge aur dono ke liye pakde rakhoge", "dono ke beech bow badloge"], why: "Yeh tie hai: ek lamba note, koi nayi shuruaat nahi." },
      { q: "Doosra note kahan shuru hota hai?", options: ["2 pe", "1 & pe", "2 & pe"], why: "1 pe eighth ke baad, quarter “&” pe shuru hota hai aur 2 ke upar se pakda rehta hai." },
      { q: "Tum asal mein kitne note bajate ho?", options: ["4, ek bow mein", "3, ek bow mein", "3, tie pe bow badal ke"], why: "Tie wala E ek hi baar bajta hai; slur sab kuch ek bow mein rakhta hai." },
    ],
  },

  "rm-triplets": {
    why: "Kabhi-kabhi ek beat mein do ya chaar nahi, balki teen barabar note hote hain — sargam mein tigun. Notes ke upar likha chhota sa 3 hi iska ishaara hai; use miss kiya to tum do jaldi wale note aur ek lamba note baja doge, aur beat dagmagane lagega. Yeh chapter sikhata hai ki triplet — aur ek beat mein 5 ya 6 note — kaise padhein aur ginein, taaki woh barabar rahein aur time pe agle beat pe pahunchein.",
    intro: "**Triplet** mein **teen** barabar note wahan fit hote hain jahan aam taur pe do hote. Sargam mein yeh bas **[S R G]** hai — ek matra mein teen swar (tigun).",
    blocks: [
      { p: "Aam taur pe beat **do** (eighths) ya **chaar** (sixteenths) hisson mein bantta hai. Use **teen** hisson mein baantne ke liye music **triplet** use karta hai: teen eighth note, jinke beam ke upar ya neeche ek chhota **3** likha hota hai." },
      {
        annotated: {
          marks: [
            { label: "Do eighth", text: "beat 1 **do** hisson mein: “1 &”." },
            { label: "Triplet", text: "chhote **3** ke saath teen eighth: beat 2 **teen** barabar hisson mein. Bolo “2-trip-let”." },
            { label: "Quarter note", text: "beat 3 — beat ki apni speed kabhi nahi badalti." },
          ],
        },
        caption: "Pehle do-do, phir teen-teen — usi steady beat mein.",
      },
      {
        compare: [
          { note: "har beat mein 2 (dugun)" },
          { note: "har beat mein 3 (tigun)" },
          { note: "har beat mein 4 (chaugun)" },
        ],
        head: ["Sargam mein", "Staff pe ek beat", "Tum bolte ho"],
      },
      { key: "Triplet ke teeno note **barabar** hote hain — do jaldi aur ek lamba nahi. Bolo “**1**-trip-let **2**-trip-let”, ya bol “**ta-ki-ṭa**”, har note pe ek syllable." },
      { p: "Alag-alag bow mein, har triplet pichhle wale se **ulte** bow pe shuru hota hai: down-up-down, phir up-down-up. (Teen ek odd number hai, isliye agla group apne aap ulte bow se shuru hota hai.)" },
      { caption: "Eighth-note triplets: ek beat mein teen." },
      { heading: "Quarter-note triplets" },
      { p: "**Quarter-note triplet** teen quarter notes ko **do** beat mein daal deta hai. Har note lamba hota hai, aur beech wala note beats ke **beech mein** padta hai — isliye lagta hai ki note pulse ke upar tair rahe hain." },
      {
        annotated: {
          marks: [
            { label: "Quarter-note triplet", text: "**3** wale bracket ke neeche teen quarter notes, jo **2 beat** aapas mein baant lete hain. Andar-andar eighth-triplets gino — “**1**-trip-**let** 2-**trip**-let” — aur bold syllables pe bajao." },
            { label: "Half note", text: "beat 3 aur 4, wapas beat pe." },
          ],
        },
        caption: "Notes ke neeche ki ginti dikhati hai ki har note kahan shuru hota hai.",
      },
      { heading: "Doosre tuplets" },
      { p: "Yahi idea kisi bhi number ke saath chalta hai. Chhota number batata hai ki **kitne note woh jagah aapas mein baant rahe hain**: ek beat mein **5** (quintuplet) ya **6** (sextuplet) — jaise ek matra mein 5 ya 6 bol fit karna. Unhe barabar bajao aur agle beat pe time pe pahuncho." },
      { caption: "Beat 1 mein paanch note, beat 3 mein chhe." },
    ],
    checks: [
      { q: "Do beat mein kitne eighth-note triplets aate hain?", why: "Har beat mein teen × 2 beat." },
      { q: "Kaunsa sargam beat triplet hai?", why: "Ek matra mein teen swar = har beat mein teen." },
      { q: "Ek quarter-note triplet kitni der chalta hai?", why: "Teen note do beat baant lete hain: 2 ÷ 3 = ⅔." },
    ],
  },

  "rm-compound": {
    why: "Bahut se folk tunes, jigs aur Dadra gaane 6/8 mein hote hain, jahan har beat teen hisson mein bantta hai. 6/8 ko 4/4 ki tarah gino to uski jhoom (swing) gayab ho jaati hai: music akda hua lagta hai aur bar galat mehsoos hota hai. Yeh chapter sikhata hai ki 6/8 ko do bade beat ki tarah kaise mehsoos karein — bilkul Dadra ke 3 + 3 jaisa — aur ¢ cut time kya maangta hai.",
    intro: "Kuch music mein har beat do ki jagah **teen** hisson mein bantta hai. Ise **compound time** kehte hain — 6/8 sabse common hai. Aur **¢** (cut time) 4/4 hi hai, bas do bade beat mein gina jaata hai.",
    blocks: [
      { heading: "Do-do aur teen-teen" },
      { p: "**Simple time** (2/4, 3/4, 4/4) mein har beat **do** eighth mein bantta hai: “1 & 2 &”. **Compound time** (6/8, 9/8, 12/8) mein har beat **teen** eighth mein bantta hai." },
      {
        annotated: {
          marks: [
            { label: "6/8", text: "ek bar mein **6 eighth note**, jo **teen-teen ke do beat** mein bante hain: 1 2 3 · 4 5 6." },
            { label: "Dotted quarter = 1 beat", text: "teen eighth jitna lamba: 6/8 mein **poora ek beat**." },
            { label: "Beam se jude teen eighth", text: "beam ek beat ka group banata hai: “4 5 6”." },
            { label: "Quarter + eighth", text: "bahut si 6/8 tunes ki jhoomti hui **lamba–chhota** chaal: “1 (2) 3”." },
          ],
        },
        caption: "Beam teen-teen ke group dikhate hain.",
      },
      { key: "6/8 mein **beat** ek dotted quarter hai. Dheere ho to “**1** 2 3 **4** 5 6” gino; jab tez chale to bas **do** beat mehsoos karo: “**1** & a **2** & a”." },
      { heading: "Dadra 6/8 ke ek bar mein fit hota hai" },
      { p: "**Dadra** mein 6 matra hain, 3 + 3 mein bati hui — bilkul 6/8 ka ek bar. Sam pehla beat hai; matra 4 wali khali doosra beat hai." },
      {
        annotated: {
          marks: [
            { label: "Sam (matra 1)", text: "beat 1 — zor wala beat." },
            { label: "Khali (matra 4)", text: "bar ka beat 2." },
            { text: "lamba–chhota jhoom: S 2 matra tak, G 1; m 2 matra tak, D 1." },
          ],
        },
        caption: "Har bar mein Dadra ka ek chakkar (cycle): S R G | m P D, phir S - G | m - D.",
      },
      { heading: "Compound family — aur cut time" },
      {
        symbols: [
          { meaning: "Har bar mein 2 beat; har beat ek dotted quarter (3 eighth)." },
          { meaning: "Teen-teen eighth ke 3 beat." },
          { meaning: "Teen-teen eighth ke 4 beat." },
          { meaning: "Compound time mein poore ek beat ki chuppi." },
          { meaning: "Ek C jiske beech se line jaati hai: har bar mein 2 beat, har beat ek half note." },
        ],
        title: "Is chapter ke symbols",
      },
      { caption: "9/8: ek bar mein teen dotted-quarter beat." },
      { heading: "Cut time ¢" },
      {
        annotated: {
          marks: [
            { label: "Cut time ¢", text: "**C jiske beech se line jaati hai** = 2/2: ek bar mein **2 beat**, aur **half note** ko ek beat milta hai." },
            { label: "Half note = 1 beat", text: "cut time mein half note ek beat hai: “1”, phir “2”." },
            { label: "Quarter = ½ beat", text: "har beat mein do quarter: “1 & 2 &”." },
          ],
        },
        caption: "Dikhta 4/4 jaisa hai, par tum do bade beat mehsoos karte ho — tez march aur tez Allegro mein yahi milta hai.",
      },
      { p: "**3/8** teen eighth ka ek chhota bar hai. Yeh aksar tez hota hai aur har bar **ek** beat ki tarah mehsoos hota hai." },
    ],
    checks: [
      { q: "Normal speed pe 6/8 ke ek bar mein tum kitne beat mehsoos karte ho?", why: "Do dotted-quarter beat, har ek teen eighth se bana." },
      { q: "6/8 mein kaunsa note poora ek beat chalta hai?", options: ["ek quarter", "ek dotted quarter", "ek half"], why: "Teen eighth = ek dotted quarter." },
      { q: "¢ ka matlab…", options: ["4/4, halke (soft) se bajao", "2/2 — do half-note beat", "key badal gayi"], why: "Cut time: ek C jiske beech se line jaati hai." },
    ],
  },

  "rm-intervals": {
    why: "Thirds aur fifths achhe se bajane ke liye unke Western naam jaanna zaroori nahi. Naam tab kaam aate hain jab tum Intervals trainer use karo, double stops bajao (do string ek saath), ya aisa music padho jo uchhal-uchhal ke chalta hai: jo reader staff pe 3rd ya 5th ko ek shape ki tarah pehchaan leta hai, woh line gine bina turant note pakad leta hai. Aur Sa se har interval ek swar hai jo tum pehle se jaante ho — to yeh zyaadatar purani awaazon ke naye naam hi hain.",
    intro: "**Interval** do notes ke beech ki doori (distance) hai. Tum inhe pehle se swaron ki tarah sunte ho — Sa se Pa, Sa se Ga. Yeh chapter unhe Western naam deta hai aur dikhata hai ki staff pe woh kaise dikhte hain.",
    blocks: [
      { heading: "Interval kaise ginein" },
      { p: "Neeche wale note se upar wale note tak **letter names** gino, **dono sire (ends) gin ke**. D se F♯ tak D-E-F: 3 letter, yaani **3rd**. D se A tak D-E-F-G-A: **5th**." },
      {
        annotated: {
          marks: [
            { label: "D (Sa)", text: "yahan se ginna shuru karo: “1”." },
            { label: "F♯ (Ga) — 3rd", text: "D-E-F = 3 letter. Staff pe: ek space se **agli** space tak." },
            { label: "A (Pa) — 5th", text: "D-E-F-G-A = 5 letter. Ek space se shuru karo, ek space chhodo, uske baad wali pe utro." },
          ],
        },
        caption: "Sharp aur flat ginti nahi badalte: sirf letters se ginti hoti hai.",
      },
      { key: "Line → agli line (ya space → agli space) = **3rd**. Wahan se ek aur line ya space aage (line → line → line, ya space → space → space) = **5th**. Achhe reader in **shapes** ko dekh ke pehchaan lete hain, ginte nahi." },
      { heading: "Major, minor, perfect" },
      { p: "Do 3rds alag sunai de sakte hain: Sa→Ga khula aur roshan (bright) hai, Sa→komal ga thoda udaas (darker). **Quality** wala word (major, minor, perfect) inka farq batata hai. Yeh **half steps** gin ke aata hai — sabse chhota kadam, violin pe do fingers ek dusre ko chhooti hui." },
      { head: ["Sa = D se", "Staff pe", "Interval"] },
      { p: "Baaki bhi isi pattern pe chalte hain: S→r **minor 2nd** hai, S→M (tivra) **tritone**, S→d **minor 6th**, S→N **major 7th**." },
      {
        key: "**Sa se har interval ek swar hai.** Intervals ke liye kaan taiyaar karna aur swaron ke liye kaan taiyaar karna ek hi skill hai — tum pehle se aage ho.",
        title: "Yeh tum pehle se jaante ho",
      },
      { caption: "Sa se: 2nd, 3rd, 4th, 5th, 6th aur octave. Har ek ko bajane se pehle gaa ke dekho." },
      { heading: "Violin pe" },
      { p: "Paas-paas ki open strings ek dusre se **5th** door hain (G-D, D-A, A-E) — Sa aur Pa. Do note ek saath bajao to use **double stop** kehte hain; sur mein baja 5th bina kisi wobble (lehar) ke gunjta hai." },
      {
        annotated: {
          marks: [
            { label: "3rd (B + D)", text: "do note ek ke upar ek = **double stop**. G string pe 2nd finger + open D." },
            { label: "6th (E + C♯)", text: "D string pe 1st finger + A string pe 2nd finger." },
            { label: "5th (D + A)", text: "open D aur A string ek saath: Sa + Pa." },
            { label: "6th (F♯ + D)", text: "D string pe 2nd finger + A string pe 3rd finger." },
          ],
        },
        caption: "Double stops ki tarah ek saath bajaye intervals, sab 1st position mein.",
      },
    ],
    checks: [
      { q: "D se upar A tak hai ek…", why: "D-E-F-G-A: paanch letter." },
      { q: "Sa se major 3rd upar kaunsa swar hai?", why: "Chaar half step: shuddh Ga." },
      { q: "Interval ka naam batao.", why: "A-B-C-D-E: 5th — yeh paas-paas ki do open strings (A aur E) hain." },
    ],
  },

  "rm-accidental-rules": {
    why: "Basic rule — sign bar line tak chalta hai — “Sharps, flats & naturals” mein pehle hi aa chuka hai, aur zyaadatar tunes ke liye wahi kaafi hai. Yeh chapter tab kaam aata hai jab music thoda bhara hua ho: bar line ke paar tie hua sharp, do octave mein same letter, bracket mein likha reminder, ya G♯ minor jaisi key mein chhota sa x. In rules ke bina tum kabhi F♯ ki jagah F♮ baja doge (Sa = D ho to: Ga ki jagah komal ga), ya ulta.",
    intro: "**Accidental** ek ♯, ♭ ya ♮ hai jo note ke theek aage likha hota hai (key signature mein nahi). Yeh hamesha ke liye nahi rehta. Yahan exact rules hain: yeh kaunse notes badalta hai, aur kab tak.",
    blocks: [
      {
        annotated: {
          marks: [
            { label: "Sharp ♯", text: "ek accidental: yeh F upar hoke **F♯** ban gaya." },
            { label: "Koi sign nahi — phir bhi F♯", text: "♯ **bar line tak** chalta hai." },
            { label: "Bar line", text: "slate saaf kar deti hai — pichhle sign khatam." },
            { label: "Phir se plain F", text: "naya bar, isliye ♯ chala gaya: **F♮**." },
          ],
        },
        caption: "Staff ke neeche likhe note ke naam dikhate hain ki tum kya bajaoge.",
      },
      { key: "Accidental **bar ke end tak** chalta hai — aur sirf **usi line ya space** ke liye." },
      { heading: "Rule 1 · Sirf usi octave mein" },
      {
        annotated: {
          marks: [
            { label: "F♯, neeche wala", text: "♯ **1st space** pe hai." },
            { label: "F, upar wala (top line)", text: "yeh alag line hai, isliye ♯ yahan **lagu nahi** hota: yeh **F♮** hai." },
          ],
        },
        caption: "Ek F pe laga ♯ ek octave door wale F ke baare mein kuch nahi kehta.",
      },
      { heading: "Rule 2 · Tie use bar line ke paar le jaata hai" },
      {
        annotated: {
          marks: [
            { label: "Bar line ke paar tie hua F♯", text: "**tie** use agle bar tak pakde rakhta hai." },
            { label: "Phir bhi F♯, koi sign nahi", text: "tie ♯ ko aage le jaata hai — par **sirf isi tie wale note ke liye**." },
            { label: "Naye F♯ ko apna ♯ chahiye", text: "naye bar mein ek naya note: sign dobara likha jaata hai." },
          ],
        },
        caption: "Bar line ke paar ek hi awaaz, phir ek naya F♯.",
      },
      { heading: "Rule 3 · Courtesy accidentals (yaad dilaane wale sign)" },
      {
        annotated: {
          marks: [
            { label: "C♯", text: "bar 1 mein ek accidental." },
            { label: "Courtesy natural (♮)", text: "**bracket** mein: zaroori nahi — bar line ne ♯ pehle hi hata diya. Yeh bas ek dostana reminder hai; ise follow karna kabhi galat nahi." },
          ],
        },
        caption: "Courtesy (ya cautionary) sign key badalne ke baad bhi dikhte hain.",
      },
      { heading: "Double sharp aur double flat" },
      {
        symbols: [
          { meaning: "Note ko 1 half step upar karta hai." },
          { meaning: "Note ko 1 half step neeche karta hai." },
          { meaning: "Sharp ya flat ko cancel karta hai: wapas plain note." },
          { meaning: "Chhote x jaisa dikhta hai. 2 half step upar karta hai: F double-sharp G jaisa sunai deta hai." },
          { meaning: "Do flat saath-saath. 2 half step neeche karta hai: B double-flat A jaisa sunai deta hai." },
          { meaning: "Bracket mein: sirf reminder, koi badlaav nahi." },
        ],
      },
      { p: "**F double-sharp** kyun likhte hain, G kyun nahi? Kyunki scale mein **har letter ek hi baar** aata hai. G♯ minor mein upar kiya hua 7th (raised 7th) F letter hi rehna chahiye, isliye F♯ ek half step aur upar jaata hai: F double-sharp." },
      { caption: "G♯ harmonic minor: iska upar kiya hua 7th (N) F double-sharp likha jaata hai — chhota x." },
      { heading: "Violin pe" },
      { p: "G♯ aur A♭ ek hi finger se bajte hain, par tumhara kaan thoda jhukta hai: **leading note** (N jo upar Sa ki taraf jaata hai) thoda sa **upar** bajaya jaata hai, Sa ke kareeb. Yeh tum shuddh Ni ke saath pehle se karte ho." },
    ],
    checks: [
      { q: "Aakhri note F hai ya F♯?", options: ["F♮ — ♯ neeche wale F pe tha", "F♯ — ♯ poore bar chalta hai"], why: "Accidental sirf apni line ya space badalta hai, doosre octave nahi." },
      { q: "F double-sharp (chhote x wala F) kiske jaisa sunai deta hai?", why: "F se do half step upar." },
      { q: "F♯ bar line ke paar tie hua hai; naye bar mein aage ek bina sign wala F hai. Woh hai…", why: "Tie sharp ko sirf tie wale note ke liye aage le jaata hai." },
    ],
  },

  "rm-modes": {
    why: "Raag bajane ke liye mode ke naam jaanna zaroori nahi. Yeh do jagah kaam aate hain: jab kisi raag ki tune staff pe likhi ho, to key signature thaat nahi batata — Sa tumhe khud dhoondhna padta hai; aur jab tum Western musicians ke saath bajao, to woh Kafi ko “Dorian” aur Khamaj ko “Mixolydian” kehte hain. Jab inme se kuch saamne aaye, tab is chapter pe wapas aana.",
    intro: "Tumhare jaane-pehchaane zyaadatar thaaton ka ek Western judwa (twin) hai jise **mode** kehte hain. Wahi saat swar, bas alag naam. Staff pe inhe ek normal key signature aur kuch accidentals se likha jaata hai.",
    blocks: [
      { p: "**Mode** saat note ka ek scale hai jiska apna ghar ka note hota hai — bilkul thaat ki tarah. Neeche har thaat **Sa = D** se shuru hota hai, taaki tum dekh sako ki kaunse note badalte hain." },
      {
        compare: [
          { note: "tivra Ma = G♯" },
          { note: "seedha-saadha D major (Ionian)" },
          { note: "komal ni = C♮" },
          { note: "+ komal ga = F♮" },
          { note: "+ komal dha = B♭ (Aeolian)" },
          { note: "+ komal re = E♭" },
        ],
        head: ["Swar", "Kya badalta hai (Sa = D)", "Thaat = mode"],
      },
      { key: "Is list mein neeche jaate hue har thaat **ek aur** swar ko half step neeche karta hai (pehle tivra Ma shuddh m banta hai, phir ni komal, phir ga…) — sabse roshan (Kalyan, Lydian) se sabse udaas (Bhairavi, Phrygian) tak." },
      { p: "**Bhairav, Poorvi, Marwa aur Todi** ka koi Western mode judwa nahi hai. Inme komal aur tivra swaron ka mel unka apna hai." },
      { heading: "Same signature, alag thaat" },
      { p: "Key signature sirf itna batata hai ki kaunse note sharp ya flat hain. Woh yeh nahi batata ki Sa kahan hai. **Ek flat** (B♭) teeno mein fit hota hai: F pe Bilawal, G pe Kafi aur D pe Asavari." },
      {
        annotated: {
          marks: [
            { label: "Ek flat (B♭)", text: "**F major** ka signature…" },
            { label: "Sa = D", text: "…par music D pe shuru aur khatam hota hai: yeh D pe **Asavari** (natural minor) hai." },
          ],
        },
        caption: "Thaat jaanne ke liye Sa dhoondho — woh note jahan music baar-baar ghar laut-ta hai.",
      },
      { caption: "D pe Khamaj: D-major signature ke saath C♮ (komal ni) — Mixolydian." },
    ],
    checks: [
      { q: "Kalyan thaat kaunsa mode hai?", why: "Major jiska 4th upar kiya hua hai — tivra Ma." },
      { q: "D-major signature, har C pe C♮ likha hai, aur music D pe khatam. Kaunsa thaat?", why: "Sirf ni komal hai: Khamaj (Mixolydian)." },
      { q: "Key signature mein ek flat, aur music G pe khatam hota hai. Kaunsa thaat?", why: "G se G A B♭ C D E F = S R g m P D n: Kafi (Dorian)." },
    ],
  },

  "rm-positions": {
    why: "First position E string pe B tak hi jaati hai; usse upar jaane ke liye haath ko fingerboard pe upar khiskana padta hai. Yeh chapter dikhata hai ki 3rd position kaise kaam karti hai (phir bhi chaar fingers, har finger ek note), staff ke upar ledger lines pe likhe oonche note kaise padhein, aur notes ke upar likhe chhote finger numbers aur shift wali line ka matlab kya hai. Iske bina oonche passages mein andaaza lagana padta hai aur haath bekaar mein khinchta hai.",
    intro: "**Position** ka matlab hai ki tumhara left hand fingerboard pe kahan baitha hai. **3rd position** mein upar jaake tum haath khinche (stretch kiye) bina oonche note pakad lete ho. Padhna wahi rehta hai: chaar fingers, har finger ek note.",
    blocks: [
      { p: "Positions ka naam is baat se padta hai ki **1st finger** kahan jaati hai. 1st position mein woh open string se ek step upar hoti hai. **3rd position** mein woh wahan pahunch jaati hai jahan pehle tumhari **3rd finger** hoti thi." },
      {
        compare: [
          { note: "1st finger C♯ pe" },
          { note: "1st finger G pe" },
          { note: "1st finger D pe" },
          { note: "1st finger A pe" },
        ],
      },
      { key: "Har string se ab bhi **chaar note milte hain, har finger ek** — wahi padhne ki skill, bas upar. Sa = D ho to 3rd position mein A string pe **S' R' G' m'** bajte hain: taar saptak seedha tumhare haath ke neeche hai." },
      { heading: "Ledger lines pe oonche note" },
      {
        annotated: {
          marks: [
            { label: "A5 — 1 ledger line pe", text: "staff ke upar pehli chhoti line (ledger line = staff ke bahar ki extra chhoti line). 1st finger, E string." },
            { label: "B5", text: "1st ledger line ke theek **upar**. 2nd finger." },
            { label: "C♯6 — 2 ledger lines pe", text: "sharp key signature se aaya hai. 3rd finger." },
            { label: "D6", text: "2nd ledger line ke upar. 4th finger — 3rd position ka sabse ooncha note." },
          ],
        },
        caption: "Chhoti lines gino: ek ledger line = A, do = C.",
      },
      { heading: "Fingerings aur shifts" },
      {
        annotated: {
          marks: [
            { label: "0 — open string", text: "note ke upar chhota **0** matlab **open string** bajao (yahan: open A)." },
            { label: "1 — 1st finger", text: "chhote numbers **fingers** hain. B 1st finger se, 1st position mein." },
            { label: "3rd position mein shift", text: "pichhle note se aati **line** ka matlab hai **usi finger** pe upar slide karo. Ab 1st finger D bajati hai." },
            { label: "4 — 4th finger G", text: "3rd position mein A string ka sabse ooncha note." },
          ],
        },
        caption: "Jab finger number 1st position se mel na khaye (jaise D pe 1), to samjho shift karna hai.",
      },
      { heading: "Shift kab karein" },
      {
        steps: [
          "Passage mein **sabse ooncha** aur **sabse neecha** note dhoondho.",
          "Agar passage **D5 aur D6** ke beech rehta hai (A aur E string pe), to 3rd position bina hile sab cover kar leti hai.",
          "Agar woh neeche open strings tak aata hai, to 1st position mein hi raho.",
          "Shift wahan karo jahan woh aasaani se chhup jaaye: lambe note pe, open string ke baad, ya half step pe.",
        ],
      },
      { caption: "3rd position mein A aur E string pe D major — har string pe fingers 1-2-3-4, phir wapas neeche." },
    ],
    checks: [
      { q: "3rd position mein A string pe G5 kaunsi finger bajati hai?", why: "1 = D5, 2 = E5, 3 = F♯5, 4 = G5." },
      { q: "Note ka naam batao.", why: "2nd ledger line ke upar (C6 us line pe baitha hai): D6 — 3rd position mein E string pe 4th finger." },
      { q: "Ek phrase D5 se D6 tak jaata hai aur wapas aata hai. Sabse aasaan position hai…", why: "3rd position A aur E string pe D5–D6 bina shift kiye cover kar leti hai." },
    ],
  },

  "rm-bowing": {
    why: "Left hand note dhoondhta hai, par note kaise sunai denge yeh bow tay karta hai. Yeh chhote marks batate hain ki bow kis taraf chalana hai, kaunse note ek hi bow mein jaayenge, aur note chhota hai, wazan daal ke hai ya zor (accent) ke saath. Inhe nazarandaaz karoge to galat jagah bow khatam ho jaayega aur phrase phika lagega, chahe har note sahi ho — jaise toote-toote bow mein bajai meend apna flow kho deti hai.",
    intro: "Notes ke upar ya neeche chhote sign tumhare **bow arm** ko batate hain ki kya karna hai: kis disha mein chalna hai, ek bow mein kitne note jaayenge, aur har note kaise shuru aur khatam hoga.",
    blocks: [
      { heading: "Bow ki disha" },
      {
        annotated: {
          marks: [
            { label: "Down-bow ⊓", text: "chhoti si **table** jaisa dikhta hai. **Frog** (bow ka woh sira jo tumhare haath mein hai) ke paas se shuru karo aur tip (doosre sire) ki taraf kheencho." },
            { label: "Up-bow ∨", text: "**V** jaisa dikhta hai. Tip ke paas se shuru karo aur frog ki taraf dhakelo." },
            { label: "Slur", text: "alag notes ke upar curve = **ek bow**. Dono note ek hi down-bow mein." },
          ],
        },
        caption: "Bow aam taur pe baari-baari badalte hain: down, up, down, up.",
      },
      { key: "**Koi** mark na ho to bow bas baari-baari badalte rehte hain: down, up, down, up. **Slur** bow ko kai notes tak ek hi disha mein chalata rehta hai." },
      { heading: "Note kaise shuru aur khatam hota hai" },
      {
        symbols: [
          { meaning: "Chhota: note ke baad bow rok do, thoda sa gap chhodo." },
          { meaning: "Bahut chhota aur zor ke saath — aksar martelé mein bajaya jaata hai, ek kaat (bite) ke saath." },
          { meaning: "Zor se shuruaat, phir dheela chhodo." },
          { meaning: "Usse bhi zyaada zor: sakht, bhaari accent." },
          { meaning: "Poori length tak pakdo, note pe halka sa wazan daal ke." },
        ],
        title: "Articulation marks (note kaise bajana hai, uske sign)",
      },
      { heading: "Ek bow mein kai note" },
      {
        annotated: {
          marks: [
            { label: "Slurred staccato", text: "**slur ke neeche dots**: chaaron note **ek down-bow** mein, har note ke beech bow ko zara sa rok ke." },
            { label: "Louré (portato)", text: "**slur ke neeche lines**: ek bow, har note ko halka sa dabaa ke (pulse) — beech mein rukna nahi." },
          ],
        },
        caption: "Dots = ruke hue note; lines = wazan daal ke bajaye note. Dono ek hi bow ke andar.",
      },
      {
        annotated: {
          marks: [
            { label: "Hooked bowing", text: "ek lamba aur ek chhota note **ek slur ke neeche**, chhote wale pe dot. Dono **same bow** mein bajao, chhote note se pehle zara sa ruk ke." },
            { label: "Agli jodi: ulti disha", text: "dono ek up-bow mein. Hooking se bow dheere-dheere ek sire ki taraf khisakta nahi jaata." },
          ],
        },
        caption: "Har dot wali jodi ek bow mein jaati hai.",
      },
      { heading: "Music mein likhe shabd" },
      { p: "Bowing ke style aksar staff ke upar **shabdon** mein likhe hote hain. Woh tab tak lagu rehte hain jab tak koi doosra shabd unhe badal na de." },
      {
        symbols: [
          { meaning: "Pizzicato: string ko ungli se chhedo (pluck karo) — jab tak arco na dikhe." },
          { meaning: "Phir se bow se bajao." },
          { meaning: "Smooth, alag-alag bow, beech mein koi gap nahi." },
          { meaning: "“Hathode jaisa”: kaatti hui (biting) shuruaat, phir bow ko string pe hi rok do." },
          { meaning: "Chhote notes ke liye bow string se uchhalta hai, bow ke neeche wale aadhe hisse mein." },
          { meaning: "Fingerboard ke upar bow: naram aur hawa jaisa (airy)." },
          { meaning: "Bridge ke bilkul paas bow: patla, kaanch jaisa (glassy)." },
          { meaning: "Wahi bowing pattern chalate raho." },
        ],
        title: "Bowing ke shabd",
      },
      { p: "Hindustani violinist phrase ke hisaab se bow chalate hain: meend, ya kan swaron se bhara phrase, **ek bow** mein jaata hai — bilkul wahi jo slur dikhata hai." },
      { caption: "Down, up, ek slur wali jodi — phir slurred staccato: har bow mein do chhote note." },
    ],
    checks: [
      { q: "Slur ke neeche dots ka matlab…", options: ["alag-alag chhote bow", "ek bow mein kai chhote note", "ek octave upar bajao"], why: "Slurred staccato: bow ek hi disha mein, notes ruk-ruk ke." },
      { q: "Note ke upar ∨ ka matlab…", options: ["down-bow", "up-bow", "accent"], why: "∨ = up-bow, tip ke paas se shuru." },
      { q: "pizz. kab tak chalta hai?", options: ["agli bar line tak", "arco shabd aane tak", "line ke end tak"], why: "Jab tak arco bow se bajane ko na kahe, pluck karte raho." },
    ],
  },

  "rm-roadmap": {
    why: "Zyaadatar pieces upar se neeche seedhe nahi chalte: woh peeche koodte hain aur poore hisse dobara bajate hain, jaise bandish baar-baar apne mukhde pe laut-ti hai. Yeh sign nahi jaante to tum galat jagah ruk jaoge, ya piece ke beech mein raasta bhatak jaoge. Yeh chapter sikhata hai ki bajane se pehle raasta trace kar lo, taaki aankhon ko pehle se pata ho ki kahan koodna hai.",
    intro: "Kuch sign batate hain ki **aage kahan jaana hai** — pichhle kisi bar pe wapas, ya aage ending pe — taaki music do baar likhna na pade. Inhe raaste ka naksha (road map) samjho.",
    blocks: [
      { p: "Bandish bhi aise hi chalti hai: har antara ke baad mukhda wapas aata hai, bina dobara likhe." },
      { heading: "Repeat signs" },
      {
        annotated: {
          marks: [
            { label: "Start repeat", text: "moti line, patli line aur **daayin taraf mukh kiye do dots**: dobara bajne wala hissa yahan se shuru hota hai." },
            { label: "End repeat", text: "**baayin taraf mukh kiye do dots**: start repeat pe wapas jao aur dobara bajao. Doosri baar aage badh jao." },
            { label: "Final bar line", text: "patli + moti line: piece ka end." },
          ],
        },
        caption: "Bar 1 2 bajao, phir 1 2 dobara, phir 3.",
      },
      { key: "Dots hamesha **dobara bajne wale music ki taraf mukh** kiye hote hain. Start sign nahi hai? To bilkul shuruaat pe wapas jao." },
      { heading: "1st aur 2nd endings" },
      {
        annotated: {
          marks: [
            { label: "1st ending", text: "**1.** likha bracket — ise sirf **pehli** baar bajao, phir repeat karo." },
            { label: "2nd ending", text: "**2.** likha bracket — **doosri** baar 1st ending chhod do aur seedhe yahan aao." },
          ],
        },
        caption: "Order: bar 1, bar 2 (1st ending), phir bar 1, phir bar 3 (2nd ending).",
      },
      { heading: "D.C., D.S., Fine aur Coda" },
      {
        symbols: [
          { meaning: "“Sir se” (shuru se): shuruaat pe wapas jao." },
          { meaning: "“Khatam”: D.C. ya D.S. ke baad yahan ruk jao." },
          { meaning: "“Nishaan” (the sign): ek tirchha S jisme ek line aur do dots hain. D.S. isi pe wapas koodta hai." },
          { meaning: "Segno sign pe wapas jao." },
          { meaning: "D.C. ya D.S. ke baad, yahan se coda pe kood jao." },
          { meaning: "Gola jisme cross hai: aakhri hissa (closing section)." },
        ],
        title: "Raaste ke sign",
      },
      { p: "**D.C. al Fine**: shuruaat pe wapas jao aur Fine pe ruko. **D.S. al Coda**: **segno** sign pe wapas jao, “To Coda” tak bajao, phir **coda** ⊕ pe kood jao. D.C. ya D.S. ke baad repeats aam taur pe **dobara nahi** bajaye jaate." },
      { caption: "D.C. al Fine: end tak bajao, wapas shuru pe, Fine pe ruko. Play dabao aur highlight ko koodte dekho." },
      { caption: "D.S. al Coda: wapas segno pe, “To Coda” tak bajao, phir coda ⊕ pe kood jao." },
      {
        steps: [
          "Bajane se pehle har repeat sign, ending bracket, D.C. / D.S. aur coda dhoondh lo.",
          "Ungli se raasta trace karo, ek-ek bar karke.",
          "Phir bajao — tumhari aankhon ko pehle se pata hai kahan koodna hai.",
        ],
      },
    ],
    checks: [
      { q: "Bars kis order mein bajenge?", why: "Doosri baar 1st ending (bar 2) chhodo aur 2nd ending (bar 3) bajao." },
      { q: "D.C. al Fine ka matlab…", options: ["segno sign pe wapas, Fine pe ruko", "shuruaat pe wapas, Fine pe ruko", "aakhri bar repeat karo"], why: "Da capo = sir se (shuruaat se)." },
      { q: "Bandish mein har antara ke baad repeat ki tarah kya wapas aata hai?", why: "Sthayi ka mukhda refrain hai — woh line jo baar-baar laut ke aati hai." },
    ],
  },

  "rm-tempo": {
    why: "Piece apni speed ek number se batata hai, jaise ♩ = 80, aur aksar ek Italian shabd se bhi, jaise Andante ya Allegro — yeh vilambit, madhya aur drut kehne ka Western tareeka hai. Inhe padh lo to metronome sahi set kar paoge, aur pata rahega ki kahan dheere hona hai, kahan note pakadna hai, aur kahan wapas speed pe aana hai. Rehearsal letters se tum piece ke beech se bhi practice shuru kar sakte ho, har baar shuru se nahi.",
    intro: "Kitna tez bajana hai? Music tumhe ek **number** (metronome mark) se batata hai, aur aksar ek **Italian shabd** se bhi — yeh vilambit, madhya aur drut laya ka Western roop hai.",
    blocks: [
      {
        annotated: {
          marks: [
            { label: "Metronome mark ♩ = 80", text: "**ek minute mein 80 quarter-note beat**. Metronome 80 pe set karo." },
            { label: "Rehearsal letter A", text: "**box mein letter**: ek signboard, taaki group keh sake “A se shuru karo”." },
            { label: "rit.", text: "**ritardando** ka chhota roop: yahan se dheere-dheere slow karo." },
            { label: "Fermata", text: "note ke upar “chidiya ki aankh” (bird's eye) jaisa sign: note ko likhe hue se zyaada der tak pakdo, phir saans lo." },
          ],
        },
        caption: "Staff ke upar numbers, shabd aur letters.",
      },
      { key: "♩ = 96 ka matlab hai dikhaye gaye note ke **ek minute mein 96 beat**. Yahi number tum metronome pe set karte ho." },
      { p: "**6/8** mein aksar **♩. = 60** dikhega — ek dotted quarter. Yahan beat dotted quarter hai, isliye metronome **beat** pe set karo, har eighth pe nahi." },
      { caption: "6/8 mein ♩. = 60: ek minute mein 60 dotted-quarter beat." },
      { heading: "Tempo ke shabd" },
      { p: "Tempo ke shabd Italian hote hain. Yeh speed ke saath-saath **mood** bhi batate hain, aur neeche diye numbers aam taur pe aise hote hain, bilkul fixed nahi." },
      {
        symbols: [
          { meaning: "Bahut dheema aur phaila hua (≈ 40–60). Vilambit jaisa." },
          { meaning: "Dheema, aaram se (≈ 66–76)." },
          { meaning: "Paidal chalne ki raftaar (≈ 76–108). Madhya jaisa." },
          { meaning: "Beech ka (≈ 108–120)." },
          { meaning: "Tez aur khushmizaaj (≈ 120–156). Drut jaisa." },
          { meaning: "Bahut tez (≈ 168–200)." },
        ],
        title: "Dheeme se tez tak",
      },
      { heading: "Speed badalna" },
      {
        symbols: [
          { meaning: "Ritardando, rallentando: dheere-dheere slow." },
          { meaning: "Accelerando: dheere-dheere tez." },
          { meaning: "Badlaav se pehle wali speed pe wapas." },
          { meaning: "Shuruaat wale tempo pe wapas." },
          { meaning: "Lachila time: thoda kheencho, phir pakad lo — gaane wale ki tarah." },
          { meaning: "Thoda-thoda karke, jaise “accel. poco a poco” = thoda-thoda karke tez." },
        ],
        title: "Speed ke badlaav",
      },
      { heading: "Rehearsal letters" },
      { p: "**Rehearsal letters** (box mein A, B, C…) music mein jagah mark karte hain taaki group ek saath shuru kar sake: “B se”. Har letter se shuru karne ki practice karo — piece ko hisson mein seekhne ka yahi tareeka hai." },
      { caption: "Letter A ♩ = 80 pe, ek rit. jo fermata tak jaata hai, phir letter B a tempo." },
    ],
    checks: [
      { q: "♩ = 120 ka matlab…", options: ["ek minute mein 120 bar", "ek minute mein 120 quarter-note beat", "piece mein 120 note"], why: "Dikhaye gaye note ke ek minute mein kitne beat." },
      { q: "Sabse dheema kaunsa hai?", why: "Adagio (dheema) < Andante (chalne ki raftaar) < Allegro (tez)." },
      { q: "“rit.” ke baad “a tempo” dikhta hai. Tum…", options: ["slow karte rehte ho", "original speed pe wapas aate ho", "ruk jaate ho"], why: "A tempo = wapas time mein, rit. se pehle wali speed pe." },
    ],
  },

  "rm-practice-2": {
    why: "Yahan is stage ki saari skills ek asli tune pe milti hain: minor key, 6/8, slurs, dynamics aur ek dotted rhythm. Pehle scan, phir sargam, phir bajana — yahi tareeka tum ab se har naye piece pe apnaoge. Scan chhod doge to D♯ ya lamba–chhota rhythm pe atak jaoge, jo tees second ke scan mein hi dikh jaata.",
    intro: "Ab sab kuch saath milane ka time: **E minor** aur **6/8** mein ek original tune, is app ke liye likhi hui. Pehle ise scan karo, phir sargam mein padho, phir bajao.",
    blocks: [
      { heading: "30 second ka scan" },
      {
        annotated: {
          marks: [
            { label: "Ek sharp", text: "G major **ya** E minor. Tune E pe shuru aur khatam hoti hai aur aage ek D♯ aata hai, isliye: **E minor**, Sa = E." },
            { label: "6/8", text: "ek bar mein do beat, har beat ek dotted quarter: “**1** 2 3 **4** 5 6”." },
            { label: "p + down-bow", text: "**dheere (soft)** shuru karo (p = piano) down-bow ⊓ pe." },
            { label: "Slur", text: "E-G-B **ek bow** mein." },
          ],
        },
        caption: "Bar 1–2, aur bajane se pehle dhyaan dene wali har cheez.",
      },
      {
        steps: [
          "**Key**: ek sharp, E pe khatam → E minor (Sa = E).",
          "**Time**: 6/8 → ek bar mein do beat mehsoos karo.",
          "**Dhyaan dene wala rhythm**: bar 7 mein dotted eighth + sixteenth (lamba–chhota).",
          "**Bowing**: har slur ek bow hai.",
          "**Dynamics** (awaaz kitni tez ya dheemi): p, bar 3 mein crescendo hairpin (khulta hua < sign — awaaz badhti hai) f tak, phir mp.",
        ],
      },
      { heading: "Ise sargam mein padho" },
      { p: "Sa = E ke saath: bar 1 hai **S g P**, bar 2 **d P m g R**, bar 3 **g m P d**, bar 4 **P m g R**. Asavari ka rang — bar 7 tak, jahan upar kiya hua **N** (D♯) ghar, yaani Sa, tak le jaata hai." },
      { caption: "Bar 1–4." },
      { caption: "Bar 5–8 — ghar, yaani E, pe wapas." },
      {
        steps: [
          "Bajte hue saath-saath padho. Aankhein awaaz se thoda **aage** rakho.",
          "Playback ke saath sargam mein gaao.",
          "**♩. = 50** pe shuru se end tak bajao, galtiyon pe ruke bina. Phir ♩. = 60 pe.",
        ],
      },
    ],
    checks: [
      { q: "Bar 7 mein D sharp kyun hai?", options: ["printing ki galti", "E minor ka upar kiya hua 7th, jo wapas E tak le jaata hai", "key signature aisa kehta hai"], why: "Harmonic minor: N (D♯) upar Sa (E) tak le jaata hai." },
      { q: "Har bar mein tum kitne beat mehsoos karte ho?", why: "6/8 = do dotted-quarter beat." },
      { q: "Bar 7 mein dotted eighth G aur sixteenth A milke kitne lambe hain?", options: ["ek eighth", "do eighth", "poora ek beat"], why: "1½ eighth + ½ eighth = 2 eighth; B beat ka teesra eighth bhar deta hai." },
    ],
  },
};
