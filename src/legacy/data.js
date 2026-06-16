/* Pregnancy Compass — content data. Attaches to window.PC. */
(function () {
  // ---- Baby size by week: fruit + length(cm/in) + weight(g/oz) ----
  const FRUIT = {
    4:'Poppy seed',5:'Sesame seed',6:'Sweet pea',7:'Blueberry',8:'Raspberry',
    9:'Cherry',10:'Kumquat',11:'Fig',12:'Lime',13:'Lemon',14:'Peach',15:'Apple',
    16:'Avocado',17:'Turnip',18:'Bell pepper',19:'Mango',20:'Banana',21:'Carrot',
    22:'Papaya',23:'Grapefruit',24:'Ear of corn',25:'Cauliflower',26:'Lettuce',
    27:'Rutabaga',28:'Eggplant',29:'Butternut squash',30:'Cabbage',31:'Coconut',
    32:'Jicama',33:'Pineapple',34:'Cantaloupe',35:'Honeydew',36:'Romaine',
    37:'Chard',38:'Leek',39:'Watermelon',40:'Pumpkin'
  };
  // length in cm (crown-rump early, crown-heel later), approximate clinical values
  const LEN_CM = {4:0.4,5:0.6,6:0.8,7:1.3,8:1.6,9:2.3,10:3.1,11:4.1,12:5.4,13:7.4,
    14:8.7,15:10.1,16:11.6,17:13,18:14.2,19:15.3,20:25.6,21:26.7,22:27.8,23:28.9,
    24:30,25:34.6,26:35.6,27:36.6,28:37.6,29:38.6,30:39.9,31:41.1,32:42.4,33:43.7,
    34:45,35:46.2,36:47.4,37:48.6,38:49.8,39:50.7,40:51.2};
  const WT_G = {4:0,5:0,6:0,7:1,8:1,9:2,10:4,11:7,12:14,13:23,14:43,15:70,16:100,
    17:140,18:190,19:240,20:300,21:360,22:430,23:501,24:600,25:660,26:760,27:875,
    28:1005,29:1153,30:1319,31:1502,32:1702,33:1918,34:2146,35:2383,36:2622,
    37:2859,38:3083,39:3288,40:3462};

  function inches(cm){ return Math.round((cm/2.54)*10)/10; }
  function ozLb(g){
    const oz = g/28.35;
    if (oz < 16) return Math.round(oz*10)/10 + ' oz';
    const lb = Math.floor(oz/16); const rem = Math.round(oz-lb*16);
    return lb + ' lb ' + rem + ' oz';
  }
  function trimester(w){ return w<=13?1:(w<=27?2:3); }
  function monthOf(w){ return Math.max(1, Math.min(9, Math.ceil(w/4.34524))); }

  // ---- Per-week narrative. Rich for the demo range; graceful defaults otherwise ----
  const WEEK_TEXT = {
    11:{ summary:"Your baby is now officially a fetus. Tiny tooth buds, fingernails and hair follicles are forming, and those little fingers will soon be able to open and close.",
      dev:["Fingers and toes fully separated","Tooth buds and nail beds forming","Bones beginning to harden","Baby can hiccup — though you can't feel it yet"] },
    12:{ summary:"A big week. Your baby's reflexes are kicking in, the kidneys have started producing urine, and most major organs are now formed and simply need to grow. This is the classic window for the NIPT blood test and the nuchal translucency scan.",
      dev:["Reflexes developing — fingers will curl, toes will flex","Kidneys begin producing urine into the bladder","Intestines move into the abdomen from the umbilical cord","Face looks more human — eyes move closer together","Vocal cords beginning to form"] },
    13:{ summary:"Welcome to the last week of your first trimester. Your baby's tiny fingerprints have formed and, if you're carrying a girl, she already has ovaries. Nausea and fatigue often start to ease from here.",
      dev:["Unique fingerprints have formed","Vocal cords developing","Bones of the skull and spine hardening","Baby is roughly the size of a lemon"] },
  };
  const DEV_DEFAULT = ["Major organs continue to mature","Bones and muscles are strengthening","Sleep and wake cycles are developing","Senses are becoming more refined"];

  // Symptoms / emotions / movement / nutrition / tasks / redflags by trimester (demo-tuned for T1)
  const TRIM = {
    1:{
      symptoms:["Morning sickness & nausea","Tender, swollen breasts","Fatigue","Food aversions","Heightened sense of smell","Frequent urination"],
      emotions:["Excitement mixed with anxiety","Mood swings from hormone shifts","Worry about miscarriage easing as weeks pass"],
      movement:{ state:"Not expected yet", note:"It's far too early to feel movement. Your baby is moving constantly, but the first flutters (\u201Cquickening\u201D) usually arrive between weeks 16 and 22 — a little later for first-time moms." },
      nutrition:{ nutrients:["Folate (400\u2013600 mcg)","Iron","Vitamin B6 (eases nausea)","Hydration"], hydration:"8\u201310 cups of fluid a day", foods:["Leafy greens","Lentils & beans","Citrus fruit","Ginger & crackers for nausea","Fortified whole grains"] },
      redflags:["Heavy bleeding (more than spotting)","Severe one-sided pelvic pain","Persistent vomiting with no fluids kept down","High fever over 101\u00B0F (38.3\u00B0C)","Fainting or severe dizziness"]
    },
    2:{
      symptoms:["More energy returning","Round ligament pain","Mild swelling","Backache","Nasal congestion"],
      emotions:["Calmer, more settled","Excitement as the bump shows","Vivid dreams"],
      movement:{ state:"Flutters may begin", note:"Light flutters often appear around now. Patterns aren't established yet, so don't worry about counting kicks." },
      nutrition:{ nutrients:["Calcium","Iron","Protein","Omega-3 (DHA)"], hydration:"8\u201310 cups of fluid a day", foods:["Dairy or fortified alternatives","Salmon (low-mercury fish)","Eggs","Spinach & beans"] },
      redflags:["Vaginal bleeding","Severe headaches or vision changes","Painful or burning urination","Sudden swelling of face or hands"]
    },
    3:{
      symptoms:["Heartburn","Shortness of breath","Swollen feet & ankles","Braxton Hicks contractions","Trouble sleeping"],
      emotions:["Anticipation & nesting urge","Anxiety about labor","Impatience"],
      movement:{ state:"Movement well established", note:"Get to know your baby's daily pattern. Many providers suggest noticing 10 movements within 2 hours. Tell your provider if movement noticeably drops." },
      nutrition:{ nutrients:["Iron","Calcium","Fiber","Hydration"], hydration:"8\u201310 cups of fluid a day", foods:["Iron-rich meats & lentils","High-fiber fruit & veg","Yogurt","Plenty of water"] },
      redflags:["Reduced or no fetal movement","Regular, painful contractions before 37 weeks","Fluid leaking from the vagina","Severe headache, vision changes or upper-belly pain"]
    }
  };

  function weekTasks(w){
    if (w>=10 && w<=13) return [
      { type:"Test", label:"NIPT (cell-free DNA) blood test", note:"Screens for chromosomal conditions. Best done from week 10.", done:false },
      { type:"Scan", label:"Nuchal translucency (NT) scan", note:"Ultrasound between weeks 11\u201314.", done:false },
      { type:"Labs", label:"First-trimester prenatal panel", note:"Blood type, CBC, infection screen.", done:true },
      { type:"Ask", label:"Ask about genetic carrier screening", note:"For you and your partner.", done:false }
    ];
    if (w>=18 && w<=22) return [
      { type:"Scan", label:"Anatomy scan (20-week ultrasound)", done:false },
      { type:"Test", label:"AFP / quad screen if not done", done:false }
    ];
    return [
      { type:"Visit", label:"Routine prenatal check-up", done:false },
      { type:"Ask", label:"Note any questions for your provider", done:false }
    ];
  }
  function doctorQs(w){
    if (w>=10 && w<=13) return [
      "Which genetic screening tests do you recommend for me?",
      "My hemoglobin is on the low side — should I start an iron supplement?",
      "Is my weight gain on track so far?",
      "What symptoms should make me call you right away?"
    ];
    return [
      "Is my baby's growth on track?",
      "Are my latest lab results normal?",
      "What should I focus on before the next visit?"
    ];
  }

  function week(w){
    w = Math.max(4, Math.min(40, w|0));
    const t = trimester(w);
    const txt = WEEK_TEXT[w] || {};
    return {
      n:w, month:monthOf(w), trimester:t,
      fruit: FRUIT[w] || 'Growing fast',
      lengthCm: LEN_CM[w], lengthIn: LEN_CM[w]!=null?inches(LEN_CM[w]):null,
      weightG: WT_G[w], weightDisp: WT_G[w]!=null?ozLb(WT_G[w]):null,
      progress: Math.round((w/40)*100),
      summary: txt.summary || `Your baby keeps growing and maturing this week — about the size of a ${(FRUIT[w]||'small fruit').toLowerCase()}.`,
      dev: txt.dev || DEV_DEFAULT,
      symptoms: TRIM[t].symptoms,
      emotions: TRIM[t].emotions,
      movement: TRIM[t].movement,
      nutrition: TRIM[t].nutrition,
      redflags: TRIM[t].redflags,
      tasks: weekTasks(w),
      doctorQs: doctorQs(w)
    };
  }

  // ---- Milestone timeline ----
  const MILESTONES = [
    { trim:1, label:"Pregnancy confirmation", weeks:"Wk 5\u20136", status:"done" },
    { trim:1, label:"Dating ultrasound", weeks:"Wk 8\u20139", status:"done" },
    { trim:1, label:"First-trimester prenatal labs", weeks:"Wk 9\u201312", status:"done" },
    { trim:1, label:"NIPT blood test", weeks:"Wk 10\u201313", status:"due" },
    { trim:1, label:"Nuchal translucency scan", weeks:"Wk 11\u201314", status:"due" },
    { trim:2, label:"Anatomy scan", weeks:"Wk 18\u201322", status:"upcoming" },
    { trim:2, label:"AFP screening", weeks:"Wk 15\u201320", status:"upcoming" },
    { trim:3, label:"Glucose screening", weeks:"Wk 24\u201328", status:"upcoming" },
    { trim:3, label:"Tdap vaccine", weeks:"Wk 27\u201336", status:"upcoming" },
    { trim:3, label:"GBS test", weeks:"Wk 36\u201337", status:"upcoming" },
    { trim:3, label:"Birth planning", weeks:"Wk 36+", status:"upcoming" }
  ];

  const TIPS = [
    "Sip ginger tea or nibble dry crackers before getting out of bed to ease morning nausea.",
    "Keep a refillable water bottle nearby — hydration helps with fatigue, headaches and swelling.",
    "Pair iron-rich foods with vitamin C (a squeeze of lemon on spinach) to boost absorption.",
    "Short, gentle walks can lift your mood and help you sleep better.",
    "Write down questions in the app as they pop up, so your next visit feels calm and prepared."
  ];

  // ---- Health insights (derived from the demo report) ----
  const INSIGHTS = [
    { label:"Hemoglobin", value:"10.4 g/dL", status:"low", note:"Mild anemia — iron support recommended" },
    { label:"Ferritin (iron stores)", value:"18 ng/mL", status:"borderline", note:"On the low side for pregnancy" },
    { label:"Vitamin D", value:"32 ng/mL", status:"normal", note:"Within healthy range" }
  ];

  // ---- Reports ----
  const REPORTS = [
    {
      id:"cbc-jun", title:"Complete Blood Count (CBC)", lab:"Riverbend Diagnostics",
      date:"Jun 2, 2026", week:12, flagged:2,
      values:[
        { name:"Hemoglobin", value:10.4, unit:"g/dL", range:"11.0\u201314.0", status:"low",
          means:"The protein in red blood cells that carries oxygen around your body — and to your baby. Yours is slightly below the pregnancy range.",
          why:"Mild anemia is very common in pregnancy as your blood volume expands. It's usually easily managed and rarely serious when caught early.",
          symptoms:["Fatigue & low energy","Weakness","Dizziness or lightheadedness","Pale skin","Shortness of breath"],
          foods:["Spinach & leafy greens","Lentils & beans","Lean red meat","Beetroot","Tofu","Pair with citrus for absorption"],
          questions:["Should I start an iron supplement, and which one?","Should we repeat this test in a few weeks?","Are there foods I should avoid that block iron?"],
          followup:"Recheck hemoglobin & ferritin in 3\u20134 weeks after starting iron support." },
        { name:"Ferritin", value:18, unit:"ng/mL", range:"\u226530", status:"borderline",
          means:"Ferritin reflects your stored iron — the reserve your body draws on. Yours is on the low side.",
          why:"Low stores mean less of a buffer as your baby's iron needs rise in the second and third trimesters.",
          symptoms:["Tiredness that doesn't improve with rest","Cold hands and feet","Brittle nails"],
          foods:["Iron-rich proteins","Lentils & chickpeas","Pumpkin seeds","Dark leafy greens"],
          questions:["Is my iron store low enough to need a supplement?","How much iron should I aim for daily?"],
          followup:"Often rechecked alongside hemoglobin." },
        { name:"Hematocrit", value:33, unit:"%", range:"33\u201343", status:"normal",
          means:"The percentage of your blood made up of red blood cells.", why:"It sits at the low-normal edge, consistent with your hemoglobin.",
          symptoms:[], foods:["Same iron-supportive foods help here too"], questions:[], followup:"No action needed on its own." },
        { name:"White blood cells", value:9.1, unit:"K/\u00B5L", range:"6.0\u201316.0", status:"normal",
          means:"Your immune system's cells. A mild rise is normal in pregnancy.", why:"Nothing concerning here.",
          symptoms:[], foods:[], questions:[], followup:"No action needed." },
        { name:"Platelets", value:240, unit:"K/\u00B5L", range:"150\u2013400", status:"normal",
          means:"Cells that help your blood clot.", why:"Right in the healthy range.",
          symptoms:[], foods:[], questions:[], followup:"No action needed." }
      ]
    },
    {
      id:"urine-jun", title:"Urinalysis", lab:"Riverbend Diagnostics",
      date:"Jun 2, 2026", week:12, flagged:0,
      values:[
        { name:"Protein", value:"Negative", unit:"", range:"Negative", status:"normal", means:"Checks kidney function and screens for preeclampsia risk.", why:"Clear — reassuring.", symptoms:[], foods:[], questions:[], followup:"Repeated at each visit." },
        { name:"Glucose", value:"Negative", unit:"", range:"Negative", status:"normal", means:"Screens for sugar spilling into urine.", why:"Normal.", symptoms:[], foods:[], questions:[], followup:"\u2014" },
        { name:"Leukocytes", value:"Trace", unit:"", range:"Negative", status:"borderline", means:"May hint at a mild urinary infection.", why:"A trace can be harmless, but worth mentioning if you have symptoms.", symptoms:["Burning when you pee","Needing to go very often"], foods:["Plenty of water","Unsweetened cranberry"], questions:["Should this be re-tested?"], followup:"Mention any urinary symptoms to your provider." }
      ]
    }
  ];

  // ---- Trend data ----
  const TRENDS = {
    Hemoglobin:{ unit:"g/dL", target:"11.0+", points:[{w:8,v:11.2},{w:10,v:10.7},{w:12,v:10.4}], dir:"watch" },
  };

  // ---- Action plan ----
  const PLAN = {
    focus:{ title:"This week's focus", text:"Build up your iron stores and book your NIPT and NT scan.", why:"Your hemoglobin is mildly low and you're in the ideal window for first-trimester screening." },
    // Only actions that genuinely need the user's attention. Routine tracking
    // (folate, iron-rich meals, kick counts) is intentionally left out, and the
    // medical tests live in the Week journal where they can be checked off.
    attention:[
      { label:"Start iron support as advised", meta:"Your hemoglobin is mildly low (10.4 g/dL)", done:false },
      { label:"Re-check hemoglobin in 3\u20134 weeks", meta:"To confirm it's improving", done:false }
    ],
    questions:[
      "Should I start an iron supplement, and which one?",
      "Which genetic screens do you recommend for me?",
      "Is my weight gain on track so far?"
    ]
  };

  // ---- Food & drink safety ----
  const FOOD_CATS = ["Popular","Fruits","Vegetables","Beverages","Dairy","Seafood","Eating out"];
  const FOODS = [
    { name:"Papaya", cat:"Fruits", emoji:"\u{1F348}", status:"caution", short:"Depends on ripeness",
      guidance:"Fully ripe papaya is generally considered safe in normal food portions. Unripe or partly ripe (green) papaya contains more latex-like compounds that are traditionally avoided in pregnancy.",
      why:"The concern is with unripe papaya, not the ripe orange fruit you'd normally eat.",
      serving:"1\u20132 servings of ripe papaya as part of a balanced diet.",
      trimester:"Caution is emphasized more in the first trimester. Choose fully ripe.",
      alts:["Mango","Cantaloupe","Peach"], benefits:["Vitamin C","Fiber","Folate"] },
    { name:"Pineapple", cat:"Fruits", emoji:"\u{1F34D}", status:"safe", short:"Safe in normal portions",
      guidance:"Pineapple can be enjoyed during pregnancy as part of a balanced diet. The myth that it triggers labor isn't supported for normal food amounts.",
      why:"You'd need an enormous, unrealistic quantity for the enzyme bromelain to have any effect.",
      serving:"Normal food portions are fine.", trimester:"Safe in all trimesters.",
      alts:[], benefits:["Vitamin C","Hydration","Fiber"] },
    { name:"Coffee", cat:"Beverages", emoji:"\u2615", status:"moderation", short:"Keep within caffeine limits",
      guidance:"Keep total daily caffeine within recommended pregnancy limits (commonly cited as up to about 200 mg/day — roughly one 12-oz coffee).",
      why:"Caffeine crosses the placenta; high intake is linked to lower birth weight.",
      serving:"~1 small coffee a day, counting tea, soda and chocolate too.",
      trimester:"Same guidance across pregnancy.", alts:["Decaf coffee","Herbal (caffeine-free) tea","Warm milk"], benefits:[] },
    { name:"Wine", cat:"Beverages", emoji:"\u{1F377}", status:"avoid", short:"No safe amount in pregnancy",
      guidance:"Alcohol is not recommended at any point in pregnancy. No safe amount has been established.",
      why:"Alcohol crosses the placenta and can affect your baby's development.",
      serving:"Avoid.", trimester:"Avoid in all trimesters.",
      alts:["Sparkling water with citrus","Mocktails","Fruit-infused water"], benefits:[] },
    { name:"Sushi", cat:"Eating out", emoji:"\u{1F363}", status:"caution", short:"Cooked rolls yes, raw fish no",
      guidance:"Cooked rolls (e.g. eel, tempura, veggie) and fully cooked fish are fine. Avoid raw fish and high-mercury species.",
      why:"Raw fish carries a listeria/parasite risk and some fish are high in mercury.",
      serving:"Choose cooked rolls; low-mercury cooked fish in moderation.",
      trimester:"Caution throughout.", alts:["Cooked eel roll","Veggie roll","California roll (cooked)"], benefits:["Protein","Omega-3 (cooked fish)"] },
    { name:"Brie cheese", cat:"Dairy", emoji:"\u{1F9C0}", status:"caution", short:"Only if pasteurized & cooked",
      guidance:"Soft, mold-ripened cheeses are best avoided unless made from pasteurized milk and thoroughly cooked (e.g. baked brie).",
      why:"Soft cheeses can harbor listeria, which is risky in pregnancy.",
      serving:"Cooked-through, pasteurized only.", trimester:"Caution throughout.",
      alts:["Hard cheeses (cheddar)","Pasteurized cream cheese","Cottage cheese"], benefits:["Calcium","Protein"] },
    { name:"Salmon", cat:"Seafood", emoji:"\u{1F41F}", status:"safe", short:"A great low-mercury choice",
      guidance:"Well-cooked salmon is one of the best fish choices in pregnancy — low in mercury and rich in omega-3 DHA.",
      why:"DHA supports your baby's brain and eye development.",
      serving:"2\u20133 servings of low-mercury fish per week.", trimester:"Safe in all trimesters.",
      alts:[], benefits:["Omega-3 DHA","Protein","Vitamin D"] },
    { name:"Deli turkey", cat:"Eating out", emoji:"\u{1F96A}", status:"caution", short:"Heat until steaming first",
      guidance:"Deli and cold-cut meats are safe if heated until steaming hot just before eating.",
      why:"Cold deli meat can carry listeria.",
      serving:"Heated through.", trimester:"Caution throughout.",
      alts:["Freshly cooked chicken","Canned tuna (limited)","Hard-boiled egg"], benefits:["Protein"] },
    { name:"Banana", cat:"Fruits", emoji:"\u{1F34C}", status:"safe", short:"Safe & helpful for nausea",
      guidance:"Bananas are safe and a gentle, easy snack — handy for nausea and a good potassium source.",
      why:"\u2014", serving:"Enjoy freely.", trimester:"Safe in all trimesters.",
      alts:[], benefits:["Potassium","Vitamin B6","Energy"] },
    { name:"Green tea", cat:"Beverages", emoji:"\u{1F375}", status:"moderation", short:"Counts toward caffeine",
      guidance:"Green tea is fine in moderation but contains caffeine, which counts toward your daily limit.",
      why:"High intake may also slightly reduce folate absorption.",
      serving:"1\u20132 cups a day within your caffeine budget.", trimester:"Moderation throughout.",
      alts:["Rooibos tea","Peppermint tea","Ginger tea"], benefits:["Antioxidants"] },
    { name:"Mango", cat:"Fruits", emoji:"\u{1F96D}", status:"safe", short:"Safe \u2014 watch sugar if GD",
      guidance:"Mango is safe and nutritious. If you have gestational diabetes, keep an eye on portion size.",
      why:"Naturally high in sugar.", serving:"A normal portion; pair with protein if you have GD.",
      trimester:"Safe in all trimesters.", alts:["Berries","Apple"], benefits:["Vitamin C","Vitamin A","Fiber"] },
    { name:"Kombucha", cat:"Beverages", emoji:"\u{1FAD7}", status:"caution", short:"Best to skip or pick pasteurized",
      guidance:"Kombucha is usually unpasteurized and lightly alcoholic and fermented, so most providers suggest avoiding it.",
      why:"Trace alcohol plus unpasteurized fermentation are the concerns.",
      serving:"Choose pasteurized, alcohol-free versions if any.", trimester:"Caution throughout.",
      alts:["Sparkling water","Coconut water","Fruit-infused water"], benefits:[] }
  ];

  // ---- "Good to eat this week" — personalized to week 12 + low hemoglobin ----
  const EAT_RECO = {
    reason:"Because your hemoglobin is a little low, these foods gently support healthy iron and red blood cells.",
    items:[
      { name:"Spinach", emoji:"\u{1F96C}", tag:"Iron + folate", why:"Helps rebuild your hemoglobin" },
      { name:"Lentils", emoji:"\u{1FAD8}", tag:"Plant iron + protein", why:"A steady, gentle iron source" },
      { name:"Oranges", emoji:"\u{1F34A}", tag:"Vitamin C", why:"Boosts how much iron you absorb" },
      { name:"Eggs", emoji:"\u{1F95A}", tag:"B12 + protein", why:"Supports healthy red blood cells" },
      { name:"Pumpkin seeds", emoji:"\u{1F383}", tag:"Iron + zinc", why:"An easy iron-rich snack" }
    ]
  };

  window.PC = {
    week, trimester, monthOf, inches, ozLb,
    MILESTONES, TIPS, INSIGHTS, REPORTS, TRENDS, PLAN,
    FOOD_CATS, FOODS, FRUIT, EAT_RECO
  };
})();
