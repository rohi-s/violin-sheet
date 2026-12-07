// Hinglish for the one-raag-at-a-time lessons (data/raagLessons.js): the same template, step for step.
import { RAAG_SPECS, raagName, raagLessonId } from "../raagLessons.js";
import { RAAGS } from "../reference.js";

const HI_SPECS = {
  bhoopali: {
    when: "Shaam ka raag; shaant aur bhakti bhara.",
    special: "Sirf paanch swar — na Ma, na Ni. Ga iska dil hai.",
    fingers: "sirf wahi fingers jo tum jaante ho. D string pe R 1st finger aur G high 2nd finger, P open A, A string pe D 1st finger, S' 3rd finger. D string ki 3rd finger (Ma) aur A string ki 2nd finger (Ni) chhod do. Mandra D, G string pe 2nd finger hai (B).",
    mistakes: ["Saptak ki aadat se Ma ya Ni ghus jaana.", "Ga se jaldi aage nikal jaana — yahi thehrne wala swar hai."],
    songNote: "Teentaal mein paanch swar — pehli bandish ke liye sabse aasaan.",
    why: "Raag mein utarne ka sabse aasaan raasta Bhoopali hai: sirf paanch swar, aur saare woh fingers jo tum pehle se jaante ho — isliye poora dhyaan is pe ja sakta hai ki raag chalta kaise hai: kahan thehrta hai, neeche kaise aata hai, aur kaunsa phrase sun ke log kehte hain \"ye Bhoopali hai\". Jyoti Kalash Chhalke jaise film aur bhakti geet isi pe bane hain, to ye tumhe har jagah sunai dene lagega.",
  },
  yaman: {
    when: "Shaam ka raag; shaant aur khula hua.",
    special: "Tivra Ma ko chhod ke saare swar shuddha, aur iske phrase Sa se nahi, mandra Ni se shuru hona pasand karte hain (N, R G).",
    fingers: "tivra M D string pe high 3rd finger hai (G♯) — woh 4th finger ki jagah ki taraf thoda aage pahunchti hai. Mandra N, G string pe wahi high 3rd finger hai (C♯). Baaki sab wahi saptak jo tum jaante ho.",
    mistakes: ["Shuddha m bajana (3rd finger apni normal jagah pe) — Yaman ka Ma hamesha upar wala hota hai.", "Har phrase Sa se shuru karna: Yaman ko mandra Ni se shuru hona pasand hai."],
    songNote: "Tivra M, aur mandra Ni se shuru hone wale phrase.",
    why: "Bahut se students sabse pehle Yaman hi seekhte hain: ek tivra Ma ko chhod ke saare swar shuddha hain, isliye ye dikhaata hai ki sirf ek swar badalne se poora mood kaise badal jaata hai. Mandra Ni se phrase shuru karne ki iski aadat se haath Sa ke neeche bhi aaraam se chalne lagta hai. Anginat film songs aur bhajan Yaman mein hain.",
  },
  kafi: {
    when: "Basant aur Holi ka raag; lok-geet jaisa, khushi bhara.",
    special: "Komal ga aur komal ni. Pa iska sabse mazboot swar hai.",
    fingers: "dono strings pe low 2 — komal g D string pe F hai, komal n A string pe C (2nd finger 1st ko chhooti hai). Baaki sab saptak jaisa.",
    mistakes: ["Aadat se high 2 (F♯ ya C♯) wapas aa jaana.", "Ise saada scale ki tarah bajana — Pa pe zor do aur phrases ko lok-geet ki tarah jhoomne do."],
    songNote: "Ek lok-dhun mein komal g aur komal n.",
    why: "Kafi do komal swar — ga aur ni — ek khushi bhare lok mood mein laata hai; Holi ke geet aur bahut si lok-dhunein isi mein hain. Ye pehla raag hai jahan low 2nd finger 'galat' nahi, balki bilkul natural lagni chahiye. Iske notes Western Dorian mode wale hi hain, to ye dono duniyaon ko jodta hai.",
  },
  khamaj: {
    when: "Raat ka raag; romantic aur chanchal.",
    special: "Upar jaate shuddha Ni, neeche aate komal ni. Upar jaate Re bas halka sa chhoota hai, aur ye Ga pe thehrna pasand karta hai. Thumri aur light music ka swaad isi mein hai.",
    fingers: "upar jaate N A string pe high 2nd finger hai (C♯); neeche aate n low 2 hai (C). Melody ki disha ke saath wahi finger apni jagah badalti hai.",
    mistakes: ["Upar jaate komal n, ya neeche aate shuddha N bajana.", "Aroh mein Re pe zor dena — wahan woh bas halka sa chhoo hai."],
    songNote: "Upar jaate N, neeche aate n — dono ek hi phrase mein.",
    why: "Khamaj ek nayi baat sikhaata hai: ek hi swar upar jaate aur neeche aate alag ho sakta hai — upar shuddha Ni, neeche komal ni. Yahi ek aadat thumri aur bahut saare light music ka dil hai, aur jab fingers ise seekh leti hain to bahut si jaani-pehchaani dhunein samajh aane lagti hain.",
  },
  desh: {
    when: "Raat aur baarish ka raag; romantic, aur aksar desh-bhakti wala.",
    special: "Upar jaate Ga aur Dha chhoot jaate hain, neeche komal ni aata hai, aur Re iska dil hai. R G N, S iske phrases ko band karta hai.",
    fingers: "Khamaj jaisa — upar jaate N (high 2, C♯), neeche aate n (low 2, C). Upar jaate D string ki 2nd finger (Ga) aur A string ki 1st finger (Dha) chhod do. Aakhri R G N, S mandra Ni tak utarta hai: G string pe high 3rd finger (C♯).",
    mistakes: ["Upar jaate Ga ya Dha bajana.", "Ise Khamaj jaisa bana dena: Desh Re aur Pa pe tikta hai, Khamaj Ga pe thehrta hai."],
    songNote: "R m P pe meend, aur S' se neeche aate waqt bhi.",
    why: "Desh mein lagbhag wahi swar hain jo Khamaj mein, par ye bilkul alag tarah chalta hai — Re aur Pa pe tikta hai. Khamaj ke turant baad ise seekhne se kaan ye sunna seekhta hai ki raag uska chalan hai, sirf uske notes nahi. Vande Mataram aur bahut se barsaat ke geet bhi isi raag mein hain.",
  },
  bhairav: {
    when: "Subah-subah ka bada raag; gambhir aur dhyaan bhara.",
    special: "Komal re aur komal dha, ek dheemi lehar (andolan) ke saath — yahi is raag ki jaan hai.",
    fingers: "komal r D string pe low 1 hai (E♭, bilkul nut ke paas) aur komal d A string pe low 1 (B♭). G aur N high 2 hi rehte hain (F♯, C♯), isliye 1st aur 2nd finger ke beech bada gap hota hai.",
    mistakes: ["1st finger ka khisak ke wapas shuddha R ya D pe pahunch jaana.", "Bahut tez andolan — ise saans ki tarah dheere jhoolna chahiye, vibrato ki tarah kaanpna nahi."],
    songNote: "Komal r aur d pe andolan.",
    why: "Bhairav subah ka bada raag hai, aur yahan pehla raag jisme komal re aur komal dha hain. Un swaron pe dheemi lehar (andolan) pehla alankaran hai jo tum raag ki pehchaan ke roop mein bajaoge, aur un neeche wali 1st fingers ko sur mein lagana left hand ki bahut badhiya training hai.",
  },
  durga: {
    when: "Raat ka raag; komal aur khushi bhara.",
    special: "Paanch swar (S R m P D) — na Ga, na Ni. Ma iska dil hai, aur S R D, S — Sa se pehle mandra Dha pe utarna — iski pehchaan hai.",
    fingers: "D aur A dono strings pe 2nd finger chhod do (na Ga, na Ni). Phrase Sa se pehle mandra D, pe utarte hain — G string pe 2nd finger (B).",
    mistakes: ["Neeche aate Pa pe ruk jaana.", "Re aur Ma ke beech Ga ghus jaana."],
    songNote: "Keherwa mein Durga ke paanch swar.",
    why: "Durga mein bhi Bhoopali ki tarah paanch swar hain, par alag paanch — na Ga, na Ni — aur ye bilkul alag sunai deta hai. Isse pata chalta hai ki swaron ka chunaav mood ko kitna badal deta hai, aur iska S R D, S wala ant Sa ke neeche utarne ki aadat daalta hai.",
  },
  bhairavi: {
    when: "Subah ka raag, aur parampara se concert ka aakhri piece; komal aur bhakti bhara.",
    special: "Chaaron komal swar: r g d n. Ma iska dil hai.",
    fingers: "har 1st aur 2nd finger low hai — D string pe r low 1 aur g low 2, A string pe d low 1 aur n low 2. Fingers nut ke paas ek dusre se sat ke baithti hain. Mandra d, G string pe low 2nd finger hai (B♭), aur n, 3rd (C).",
    mistakes: ["Low 1 kaafi neeche nahi — komal r nut ke bilkul paas baithta hai.", "Haath ka frame bigad jaana: fingers hilti hain, haath nahi."],
    why: "Bhairavi mein chaaron komal swar hain, isliye har 1st aur 2nd finger neeche baithti hai — us saptak ka bilkul ulta jisse tumne shuru kiya tha. Ye haath ke frame ka asli imtihaan hai, aur sabse pyaare raagon mein se ek: concert parampara se isi pe khatam hote hain, aur bahut se bhajan aur film songs isi mein hain.",
  },
  bihag: {
    when: "Raat ka raag; nazuk aur romantic.",
    special: "Upar jaate Re aur Dha chhoot jaate hain. Tivra Ma bas do Pa ke beech ek halka sa chhoo hai (P M P G); baaki sab kaam shuddha Ma karta hai.",
    fingers: "zyaadatar wahi saptak jo tum jaante ho. Tivra M D string pe high 3rd finger hai (G♯), bas halka sa chhoona; mandra N, G string pe high 3rd finger hai (C♯).",
    mistakes: ["Tivra Ma pe ruk jaana — woh bas ek chhoo hai.", "Upar jaate Re ya Dha bajana."],
    songNote: "Bihag ki pakad pe bani hui.",
    why: "Bihag baareeki sikhaata hai: tivra Ma bas do Pa ke beech ek halka sa chhoo hai, aur baaki sab kaam shuddha Ma karta hai. Us chhoo ko halke se bajana, bina use tikne diye — yahi woh control hai jisse koi bhi raag sahi sunai deta hai.",
  },
  bageshri: {
    when: "Der shaam ka raag; intezaar aur tadap se bhara.",
    special: "Komal ga aur komal ni, Ma iska ghar, aur Pa bahut kam ya bilkul nahi.",
    fingers: "komal g D string pe low 2 hai (F), komal n A string pe low 2 (C). Ye Sa ke neeche se uthta hai: n, G string pe 3rd finger hai (C), D, 2nd (B).",
    mistakes: ["Pa ko khul ke bajana — woh mushkil se aata hai.", "Ma pe wapas ghar na aana."],
    songNote: "Ma ghar hai, aur Pa lagbhag nahi.",
    why: "Bageshri raat ka, intezaar bhara raag hai jo Sa ya Pa ki jagah Ma ke aas-paas ghoomta hai. Ye ek alag 'ghar' swar mehsoos karna sikhaata hai, aur Sa ke neeche se uthne ki iski aadat se haath G string pe aaraam se chalne lagta hai.",
  },
  malkauns: {
    when: "Der raat ka raag; gehra aur dhyaan bhara.",
    special: "Paanch swar — S g m d n — na Re, na Pa.",
    fingers: "D string pe komal g low 2 aur m 3rd finger; A string pe komal d low 1 aur komal n low 2; mandra n, G string pe 3rd finger (C). Pa nahi hai, isliye open A string chup rehti hai — tanpura ka pehla taar Ma pe milao.",
    mistakes: ["Open A string (Pa) ko bajne dena — Malkauns mein Pa nahi hai.", "Komal d (B♭) bahut upar."],
    songNote: "Jhaptaal mein Malkauns — das beat.",
    why: "Malkauns mein paanch swar hain aur Pa bilkul nahi — to open A string, tumhara sabse jaana-pehchaana note, bhi chup rehna chahiye. Iske gehre, dheeme phrase lambe, ek-jaise bow aur neeche wali komal fingers ko sur mein lagane ke liye ekdum sahi hain.",
  },
  todi: {
    when: "Der subah ka raag; gambhir aur komal.",
    special: "Komal re, ga aur dha ke saath tivra Ma, aur Pa zyaadatar sirf neeche aate waqt. Yahan ka sabse mushkil raag sur mein bajane ke liye.",
    fingers: "komal r aur g bahut neeche (D string pe low 1 aur low 2, nut ke paas), tivra M upar (high 3rd finger, G♯), A string pe komal d low 1 aur N high 2 (C♯). Haath dono taraf failta hai.",
    mistakes: ["Komal r aur g kaafi neeche nahi.", "Pa pe zor dena — woh kamzor hai, bas guzarta hai."],
    songNote: "Dheemi — har komal swar ko jagah pe rakhne ka waqt.",
    why: "Todi yahan ka sabse mushkil raag hai sur mein bajane ke liye: bahut neeche komal re aur ga, aur unke paas upar wala tivra Ma. Ye sabse aakhir mein isliye hai kyunki isme woh sab chahiye jo tumne banaaya hai — ek-jaisa bow, tika hua haath ka frame aur trained kaan — aur badle mein ye Hindustani music ka sabse gambhir, sundar mood deta hai.",
  },
};

const CARD = new Map(RAAGS.map((r) => [r.id, r]));

function overlay(spec) {
  const h = HI_SPECS[spec.raag];
  const card = CARD.get(spec.raag);
  const name = raagName(spec);
  return {
    goal: `Ek raag ko theek se jaanna: ${name} ke swar sur mein, uski pakad yaad se${spec.song ? ", aur ek composition theka ke saath" : ""}.`,
    why: h.why,
    steps: [
      `Bajane se pehle suno: jitne din is raag pe ho, tune karte ya aaraam karte waqt ${name} ki koi recording chala do (neeche wali searches). Tum sirf notes nahi, raag ka chalna seekh rahe ho.`,
      `${name} ek nazar mein — aroh (upar jaana): ${card.aroh} · avroh (neeche aana): ${card.avroh}. ${h.special} ${h.when}`,
      `Violin pe, Sa = D ke saath: ${h.fingers} Pehle Fingerboard tool pe check kar lo.`,
      `Tanpura ke saath aroh aur avroh gaao, phir dheere bajao (neeche wali exercise), har swar 2 beat. ${card.vadi} pe thoda zyada ruko: ye vadi hai, raag ka sabse khaas swar.`,
      `Pakad — ${spec.pakad} — woh chhota phrase hai jisse log ${name} pehchaante hain. Ise tab tak bajao jab tak apne aap na nikalne lage, phir isi se 3–4 chhote phrase khud banao.`,
      spec.song
        ? "Phir neeche wali composition: 4-4 bar karke theka ke saath, phir poori."
        : `Yahan abhi ${name} ki koi composition nahi hai: tanpura ke upar pakad aur apne phrase dheere-dheere paanch minute bajao — yahi pehla alaap hai.`,
      `${name} ke saath do-teen hafte raho. Roz ka sound warm-up aur apne pieces chalte rahein — raag ghante ka ek hissa hai, poora ghanta nahi.`,
    ],
    mistakes: h.mistakes,
    tip: `Swara ear mein “In a raag” → ${name} chuno, aur drone ke upar jo swar sunai de uska naam batao. Akele bajane se zyada jaldi kaan raag pakad leta hai.`,
    ready: [
      null,
      `${name} ki pakad yaad se, drone ke saath sur mein bajana mujhe aata hai.`,
      ...(spec.song ? [null] : []),
      `${name} ki ek take: aroh, avroh aur pakad`,
    ],
    ...(spec.song ? { songs: { [spec.song]: h.songNote } } : {}),
  };
}

export default Object.fromEntries(RAAG_SPECS.map((spec) => [raagLessonId(spec), overlay(spec)]));
