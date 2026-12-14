/* NakhLink — local data, storage and mock services
 * Academy content (English + Arabic), Market sample data with real UAE price
 * references, and the simulated Vision fallback.
 */
(function () {
  const NL = window.NL;

  /* ---------- persistence (localStorage, fails safely) ---------- */
  const KEY = 'nakhlink.v1';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
  NL.store = {
    get: (k, def) => (saved[k] !== undefined ? saved[k] : def),
    set: (k, v) => { saved[k] = v; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} },
    clear: () => { const lang = saved.lang; saved = lang ? { lang } : {}; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} },
  };

  /* ---------- date varieties ---------- */
  NL.varieties = ['Khalas', 'Lulu', 'Fard', 'Khenaizi', 'Barhi', 'Dabbas'];
  NL.varietyAr = { Khalas: 'خلاص', Lulu: 'لولو', Fard: 'فرض', Khenaizi: 'خنيزي', Barhi: 'برحي', Dabbas: 'دبّاس', Unknown: 'غير معروف' };
  NL.vName = (v) => (NL.lang() === 'ar' && NL.varietyAr[v]) || v;

  /* ---------- market price guide (AED per kg) ----------
   * Real reference prices from UAE retail and date markets. Prices change by
   * season, grade and packaging, so these are a guide, not live quotes.
   */
  NL.priceGuide = [
    { variety: 'Khalas', price: 20, range: '18–22', note: 'Fresh, Sharjah date festival; packed 1 kg retail AED 17.86–22.25', source: 'Khaleej Times · Bayara · Spinneys' },
    { variety: 'Barhi', price: 20, range: '20–25', note: 'Fresh UAE Barhi AED 20; Omani Barhi AED 25', source: 'Khaleej Times' },
    { variety: 'Khenaizi', price: 25, range: '25–40', note: 'Fresh AED 25; packed 500 g retail ≈ AED 19.80', source: 'Khaleej Times · Date Crown (talabat)' },
    { variety: 'Fard', price: 26, range: '25–34', note: 'Packed 1 kg retail AED 25.95; 500 g ≈ AED 17', source: 'Carrefour UAE · talabat' },
    { variety: 'Lulu', price: 16, range: '15–34', note: 'Market price AED 15/kg; premium packed ≈ AED 34/kg', source: 'Gulf News · Date Crown (talabat)' },
    { variety: 'Dabbas', price: 16, range: '15–16', note: 'Market price AED 15/kg; 500 g retail AED 8', source: 'Gulf News · talabat grocery' },
  ];
  NL.priceSources = [
    ['Khaleej Times: fresh UAE dates from Dh15 per kg', 'https://www.khaleejtimes.com/uae/fresh-dates-from-dh15-per-kg-best-picks'],
    ['Carrefour UAE: Date Crown Fard 1 kg', 'https://carrefouruae.com/mafuae/en/dates/date-crown-fard-1-kg/p/870765'],
    ['Spinneys: Date Crown Khalas 1 kg', 'https://www.spinneys.com/catalogue/date-crown-khalas-1kg_9517/'],
    ['Bayara: Khalas tray 1 kg', 'https://www.shop.bayara.com/products/dates-khalas-tray-1kg'],
    ['Gulf News: most expensive dates in the UAE', 'https://gulfnews.com/amp/story/uae%2Fenvironment%2Fmost-expensive-dates-in-uae-and-world-1.2073013'],
  ];

  /* ---------- Market sample sellers (local mode; the same data seeds the shared database) ---------- */
  NL.seedSellers = [
    { id: 'demo-mirfa', farm: 'Al Mirfa Palms', place: 'Mirfa', listings: [
      { id: 'k1', variety: 'Khalas', grade: 'Premium', qty: 240, price: 22, stage: 'Tamr', desc: 'Hand-sorted Khalas from this season, packed in 5 kg boxes.', hue: 32, date: 1765400000000 } ] },
    { id: 'demo-ghayathi', farm: 'Ghayathi Oasis Farm', place: 'Ghayathi', listings: [
      { id: 'l1', variety: 'Lulu', grade: 'Grade A', qty: 400, price: 16, stage: 'Tamr', desc: 'Soft, sweet Lulu dates. Bulk orders welcome.', hue: 24, date: 1765300000000 } ] },
    { id: 'demo-liwa', farm: 'Liwa Green Farm', place: 'Liwa', listings: [
      { id: 'b1', variety: 'Barhi', grade: 'Fresh', qty: 120, price: 20, stage: 'Khalal', desc: 'Crunchy yellow Barhi at the Khalal stage. Limited quantity.', hue: 46, date: 1765200000000 },
      { id: 'd1', variety: 'Dabbas', grade: 'Grade A', qty: 300, price: 16, stage: 'Tamr', desc: 'Traditional Liwa Dabbas, known as the honey date.', hue: 22, date: 1765100000000 } ] },
    { id: 'demo-mz', farm: 'Madinat Zayed Farms', place: 'Madinat Zayed', listings: [
      { id: 'kz1', variety: 'Khenaizi', grade: 'Grade A', qty: 180, price: 25, stage: 'Tamr', desc: 'Dark, rich Khenaizi dates, cleaned and graded.', hue: 14, date: 1765000000000 },
      { id: 'f1', variety: 'Fard', grade: 'Standard', qty: 600, price: 26, stage: 'Tamr', desc: 'Good everyday Fard dates, ideal for bulk buyers.', hue: 20, date: 1764900000000 } ] },
  ];
  /* ---------- Sample listing photos ----------
   * Free-to-use stock photos chosen by the team, stored with the app (assets/market),
   * so they load from the app's own site and also work offline. */
  const own = (v) => ({ src: 'assets/market/' + v + '.jpg', exact: true, local: true });
  NL.samplePhotos = { k1: own('khalas'), my1: own('khalas'), l1: own('lulu'), b1: own('barhi'), d1: own('dabbas'), kz1: own('khenaizi'), f1: own('fard') };
  NL.photoCredits = [];

  NL.seedMine = [
    { id: 'my1', variety: 'Khalas', grade: 'Grade A', qty: 150, price: 20, stage: 'Tamr', desc: 'From Blocks A–C. Packed on request.', hue: 32, views: 46, date: 1765450000000 },
  ];
  NL.seedOrders = [
    { id: 'OR-5521', listing: 'local:my1', buyer: 'Coffee shop · Abu Dhabi', qty: 20, status: 'New', date: Date.now() - 3 * 3600e3 },
    { id: 'OR-5507', listing: 'local:my1', buyer: 'Home customer · Madinat Zayed', qty: 5, status: 'Confirmed', date: Date.now() - 28 * 3600e3 },
    { id: 'OR-5480', listing: 'local:my1', buyer: 'Grocery · Ruwais', qty: 40, status: 'Delivered', date: Date.now() - 4 * 86400e3 },
  ];

  /* ---------- Academy (English + Arabic) ---------- */
  NL.academy = [
    { id: 'basics', icon: 'palm', mins: 12, title: 'Date palm basics', level: 'Beginner', category: 'Getting started',
      ar: { title: 'أساسيات نخيل التمر' },
      lessons: [
        { id: 'anatomy', title: 'Anatomy of a date palm', ar_title: 'تركيب نخلة التمر',
          body: [
            'A date palm has a single trunk topped by a crown of long feather-like fronds. New fronds grow from the centre of the crown, called the heart or growing point. If the heart is badly damaged, the whole palm can die.',
            'Date palms are either male or female. Only female palms produce fruit, and their flowers must be pollinated with pollen from male palms. On most farms this is done by hand.',
            'Palms also produce offshoots at the base of the trunk. Offshoots are the main way to plant new palms of the same variety.' ],
          ar: [
            'للنخلة جذع واحد يعلوه تاج من السعف الطويل الشبيه بالريش. ينمو السعف الجديد من وسط التاج، ويسمى القلب أو الجمّار. إذا تضرر القلب بشدة فقد تموت النخلة كلها.',
            'النخيل إما ذكر أو أنثى. الأنثى وحدها تحمل الثمر، ويجب تلقيح أزهارها بحبوب لقاح من الفحل (النخلة الذكر). وفي معظم المزارع يتم التلقيح يدويًا.',
            'تنتج النخلة فسائل عند قاعدة الجذع، والفسائل هي الطريقة الرئيسية لزراعة نخيل جديد من الصنف نفسه.' ] },
        { id: 'cycle', title: 'The yearly cycle', ar_title: 'الدورة السنوية',
          body: [
            'Flowering and pollination happen in spring. After pollination the fruit develops through several stages, commonly called Kimri (green), Khalal (yellow or red, crunchy), Rutab (partly soft and ripe) and Tamr (fully ripe and dried).',
            'Harvest in the UAE takes place in the hot summer months. The exact timing depends on the variety and on whether the dates are picked as Rutab or Tamr.',
            'Throughout the year the palm needs regular irrigation, frond pruning and checks for pests.' ],
          ar: [
            'يحدث الإزهار والتلقيح في الربيع. بعد التلقيح تمر الثمرة بعدة مراحل تُعرف عادة بالكمري (أخضر)، والخلال (أصفر أو أحمر مقرمش)، والرطب (لين جزئيًا وناضج)، والتمر (ناضج تمامًا وجاف).',
            'يتم الحصاد في الإمارات خلال أشهر الصيف الحارة، ويعتمد توقيته على الصنف وعلى قطف الثمار رطبًا أو تمرًا.',
            'تحتاج النخلة طوال العام إلى ري منتظم وتقليم للسعف وفحص للآفات.' ] },
      ] },
    { id: 'water', icon: 'droplet', mins: 15, title: 'Smart irrigation', level: 'Beginner', category: 'Water',
      ar: { title: 'الري الذكي' },
      lessons: [
        { id: 'why', title: 'Why efficient irrigation matters', ar_title: 'لماذا يهم الري الفعّال',
          body: [
            'In Al Dhafra, water is the most limited resource on the farm. Much of it comes from groundwater, which refills very slowly.',
            'Using too much water wastes this resource and can raise soil salinity over time. Using too little stresses the palms and reduces the harvest.',
            'The goal is to give every palm the water it needs, evenly and at the right time.' ],
          ar: [
            'في الظفرة، الماء هو أكثر الموارد محدودية في المزرعة، ومعظمه من المياه الجوفية التي تتجدد ببطء شديد.',
            'الإفراط في الري يهدر هذا المورد وقد يرفع ملوحة التربة مع الوقت، وقلة الري تُجهد النخيل وتقلل المحصول.',
            'الهدف أن تحصل كل نخلة على ما تحتاجه من ماء، بالتساوي وفي الوقت المناسب.' ] },
        { id: 'aqua', title: 'Reading your AQUA dashboard', ar_title: 'قراءة لوحة AQUA',
          body: [
            'Tank level shows how much water you have available. If it falls quickly outside irrigation times, there may be a leak.',
            'Salinity (TDS) and pH describe water quality. FAO data shows date palm yields start to fall when irrigation water salinity rises above about 2.7 dS/m (around 1,700 ppm), so sudden increases are worth testing.',
            'The distribution chart compares each irrigation line. A line that delivers much less than the others may have blocked emitters or filters.' ],
          ar: [
            'يوضح مستوى الخزان كمية الماء المتاحة. إذا انخفض بسرعة خارج أوقات الري فقد يكون هناك تسرب.',
            'الملوحة (TDS) ودرجة الحموضة تصفان جودة الماء. تُظهر بيانات منظمة الفاو أن إنتاج النخيل يبدأ بالانخفاض عندما تتجاوز ملوحة ماء الري نحو 2.7 ديسي سيمنز/م (حوالي 1700 جزء في المليون)، لذا تستحق الزيادات المفاجئة الفحص.',
            'يقارن مخطط التوزيع بين خطوط الري. الخط الذي يوصل ماءً أقل بكثير من غيره قد تكون نقاطاته أو مرشحاته مسدودة.' ] },
        { id: 'timing', title: 'When to irrigate', ar_title: 'متى تروي',
          body: [
            'Irrigating early in the morning or in the evening reduces the amount of water lost to evaporation.',
            'Check your soil moisture readings before adding extra cycles: wet soil does not need more water.',
            'Walk your lines regularly. Leaks and blocked emitters are easiest to fix when found early.' ],
          ar: [
            'الري في الصباح الباكر أو في المساء يقلل كمية الماء المفقودة بالتبخر.',
            'راجع قراءات رطوبة التربة قبل إضافة دورات ري إضافية، فالتربة الرطبة لا تحتاج مزيدًا من الماء.',
            'افحص خطوط الري بانتظام، فالتسربات والنقاطات المسدودة أسهل إصلاحًا عند اكتشافها مبكرًا.' ] },
      ] },
    { id: 'rpw', icon: 'shield', mins: 14, title: 'Red palm weevil: know the signs', level: 'Essential', category: 'Protection',
      ar: { title: 'سوسة النخيل الحمراء: اعرف العلامات' },
      lessons: [
        { id: 'signs', title: 'Signs of infestation', ar_title: 'علامات الإصابة',
          body: [
            'The red palm weevil is a beetle whose larvae feed inside the trunk of the palm. Because the damage is hidden, an infested palm can look healthy for a long time.',
            'Look for small holes in the trunk or at the base of fronds, a brown sticky liquid oozing from them, and chewed plant fibres pushed out of the holes.',
            'Later signs include yellowing or wilting of the central fronds. In heavy infestations a gnawing sound can sometimes be heard from inside the trunk.' ],
          ar: [
            'سوسة النخيل الحمراء خنفساء تتغذى يرقاتها داخل جذع النخلة. ولأن الضرر مخفي، قد تبدو النخلة المصابة سليمة لفترة طويلة.',
            'ابحث عن ثقوب صغيرة في الجذع أو عند قواعد السعف، وسائل بني لزج يسيل منها، وألياف ممضوغة تخرج من الثقوب.',
            'من العلامات المتأخرة اصفرار أو ذبول السعف الوسطي، وفي الإصابات الشديدة قد يُسمع صوت قرض من داخل الجذع.' ] },
        { id: 'guard-alert', title: 'What to do when GUARD alerts you', ar_title: 'ماذا تفعل عند تنبيه GUARD',
          body: [
            'Go to the flagged palm and inspect it and its neighbours carefully for the signs above.',
            'Do not move offshoots, fronds or cut material out of the block until the inspection is complete, to avoid spreading the pest.',
            'If you confirm an infestation, report it to your local agriculture authority. In Abu Dhabi this is ADAFSA, which runs the emirate\'s palm pest management programme.',
            'Record what you found in the app so GUARD readings can be compared with real results.' ],
          ar: [
            'توجه إلى النخلة المحددة وافحصها هي والنخيل المجاور بعناية بحثًا عن العلامات السابقة.',
            'لا تنقل الفسائل أو السعف أو المخلفات خارج القطعة حتى ينتهي الفحص، لتجنب نشر الآفة.',
            'إذا تأكدت الإصابة فأبلغ جهة الزراعة المحلية. في أبوظبي هي هيئة أبوظبي للزراعة والسلامة الغذائية (ADAFSA) التي تدير برنامج مكافحة آفات النخيل في الإمارة.',
            'سجّل ما وجدته في التطبيق حتى تُقارن قراءات GUARD بالنتائج الفعلية.' ] },
        { id: 'prevent', title: 'Prevention on the farm', ar_title: 'الوقاية في المزرعة',
          body: [
            'Use pheromone traps to monitor weevil numbers and service them regularly. ADAFSA reports more than 124,000 traps deployed across about 21,000 farms in Abu Dhabi.',
            'Avoid wounding the trunk. Fresh cuts from pruning or offshoot removal attract weevils, so protect them.',
            'Inspect new offshoots before planting and keep the farm clean of dead fronds and plant waste.' ],
          ar: [
            'استخدم مصائد الفيرومون لمراقبة أعداد السوسة واعتنِ بها بانتظام. تفيد هيئة أبوظبي للزراعة والسلامة الغذائية بنشر أكثر من 124 ألف مصيدة في نحو 21 ألف مزرعة في أبوظبي.',
            'تجنب جرح الجذع، فالجروح الحديثة الناتجة عن التقليم أو فصل الفسائل تجذب السوسة، لذا احمها.',
            'افحص الفسائل الجديدة قبل زراعتها، وحافظ على نظافة المزرعة من السعف الميت والمخلفات النباتية.' ] },
      ] },
    { id: 'site', icon: 'layers', mins: 10, title: 'Soil & site selection', level: 'Intermediate', category: 'Planting',
      ar: { title: 'التربة واختيار الموقع' },
      lessons: [
        { id: 'good-site', title: 'What makes a good site', ar_title: 'ما الذي يجعل الموقع جيدًا',
          body: [
            'Date palms are among the most salt-tolerant fruit crops, but they grow best in well-drained soil with access to good-quality water.',
            'FAO data puts the date palm soil salinity threshold at about 4 dS/m. Above that, yield falls by roughly 3.6% for every extra 1 dS/m. Salty soil may need leaching with good water before planting.',
            'Sandy soils drain well but hold little water, so they need careful irrigation planning.' ],
          ar: [
            'يُعد نخيل التمر من أكثر أشجار الفاكهة تحملًا للملوحة، لكنه ينمو أفضل في تربة جيدة الصرف مع ماء جيد النوعية.',
            'تضع بيانات منظمة الفاو حد تحمّل ملوحة التربة للنخيل عند نحو 4 ديسي سيمنز/م، وفوق ذلك ينخفض الإنتاج بنحو 3.6% لكل 1 ديسي سيمنز/م إضافي. قد تحتاج التربة المالحة إلى غسيل بماء جيد قبل الزراعة.',
            'التربة الرملية جيدة الصرف لكنها تحتفظ بقليل من الماء، لذا تحتاج إلى تخطيط دقيق للري.' ] },
        { id: 'terra', title: 'Using TERRA suitability scores', ar_title: 'استخدام درجات ملاءمة TERRA',
          body: [
            'TERRA combines soil salinity, temperature, water access and drainage into a single suitability score for each surveyed area. The salinity part uses the FAO yield formula for date palm.',
            'A low score does not always mean "never plant here". It shows what needs to be fixed first, such as leaching salty soil or extending an irrigation line.',
            'The scoring model will be improved with expert input and field data.' ],
          ar: [
            'يجمع TERRA ملوحة التربة ودرجة الحرارة والوصول إلى الماء والصرف في درجة ملاءمة واحدة لكل منطقة مسوحة، ويستخدم جزء الملوحة معادلة الفاو لإنتاجية النخيل.',
            'الدرجة المنخفضة لا تعني دائمًا عدم الزراعة أبدًا، بل توضح ما يجب إصلاحه أولًا، مثل غسيل التربة المالحة أو مد خط ري.',
            'سيتم تحسين نموذج التقييم بمساعدة الخبراء والبيانات الميدانية.' ] },
      ] },
    { id: 'harvest', icon: 'sun', mins: 8, title: 'Harvest & quality', level: 'Intermediate', category: 'Harvest',
      ar: { title: 'الحصاد والجودة' },
      lessons: [
        { id: 'stages', title: 'Picking at the right stage', ar_title: 'القطف في المرحلة المناسبة',
          body: [
            'Dates sold fresh are often picked at the Rutab stage, while dates for storage are usually picked at the Tamr stage. Some varieties, such as Barhi, are also eaten at the crunchy Khalal stage.',
            'Picking at the right stage for your market improves both quality and price.' ],
          ar: [
            'التمور التي تُباع طازجة تُقطف غالبًا في مرحلة الرطب، بينما تُقطف تمور التخزين عادة في مرحلة التمر. وبعض الأصناف مثل البرحي تؤكل أيضًا في مرحلة الخلال المقرمشة.',
            'القطف في المرحلة المناسبة لسوقك يحسن الجودة والسعر معًا.' ] },
        { id: 'handling', title: 'Handling and storage', ar_title: 'التداول والتخزين',
          body: [
            'Handle dates gently and keep them clean, cool and dry after harvest.',
            'Sort by size, colour and condition into grades. Consistent grading builds trust with buyers.' ],
          ar: [
            'تعامل مع التمور بلطف وحافظ عليها نظيفة وباردة وجافة بعد الحصاد.',
            'صنّفها حسب الحجم واللون والحالة إلى درجات، فالتصنيف الثابت يبني الثقة مع المشترين.' ] },
      ] },
    { id: 'selling', icon: 'store', mins: 6, title: 'Selling with NakhLink Market', level: 'Beginner', category: 'Market',
      ar: { title: 'البيع عبر سوق نخلينك' },
      lessons: [
        { id: 'listing', title: 'Creating a good listing', ar_title: 'إنشاء إعلان جيد',
          body: [
            'Use a clear photo of your own dates, the correct variety and an honest grade.',
            'State the quantity you can supply and how buyers can collect or receive their order.' ],
          ar: [
            'استخدم صورة واضحة لتمورك، واذكر الصنف الصحيح ودرجة الجودة بأمانة.',
            'حدد الكمية التي يمكنك توفيرها وكيف يستلم المشترون طلباتهم.' ] },
        { id: 'pricing', title: 'Pricing your dates', ar_title: 'تسعير تمورك',
          body: [
            'Check the price guide in the Market. It shows real UAE prices: for example, fresh Khalas and Barhi sold for about AED 20 per kg at the Sharjah date festival, and Khenaizi for about AED 25.',
            'Premium varieties, careful grading and good packaging can justify a higher price.' ],
          ar: [
            'راجع دليل الأسعار في السوق، فهو يعرض أسعارًا حقيقية في الإمارات: مثلًا بيع الخلاص والبرحي الطازج بنحو 20 درهمًا للكيلو في مهرجان الرطب بالشارقة، والخنيزي بنحو 25 درهمًا.',
            'الأصناف الممتازة والتصنيف الدقيق والتغليف الجيد تبرر سعرًا أعلى.' ] },
      ] },
  ];
  // Language-aware accessors
  NL.cTitle = (c) => (NL.lang() === 'ar' && c.ar ? c.ar.title : c.title);
  NL.lTitle = (l) => (NL.lang() === 'ar' && l.ar_title ? l.ar_title : l.title);
  NL.lBody = (l) => (NL.lang() === 'ar' && l.ar ? l.ar : l.body);

  /* ---------- Vision simulated fallback ---------- */
  function strHash(s) { let h = 0; for (let i = 0; i < s.length; i += 97) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  const HEALTH = [
    { label: 'Healthy', tone: 'good', summary: 'No visible signs of stress, disease or pest damage.',
      signs: ['Green, upright fronds', 'Even crown shape', 'No visible holes or oozing on the trunk'],
      actions: ['Continue regular irrigation and monitoring', 'Re-check in your next routine inspection'] },
    { label: 'Possible nutrient deficiency', tone: 'warn', summary: 'Yellowing on older fronds may indicate a nutrient shortage.',
      signs: ['Yellowing at frond tips', 'Older fronds paler than new growth'],
      actions: ['Compare with TERRA soil readings for this block', 'Ask an agricultural advisor about a soil or leaf test', 'Review fertiliser schedule'] },
    { label: 'Possible pest damage', tone: 'bad', summary: 'Visible signs that could be linked to pest activity, including red palm weevil.',
      signs: ['Drooping central fronds', 'Possible damage near frond bases'],
      actions: ['Inspect the trunk for holes, oozing brown fluid and chewed fibres', 'Check GUARD readings for this block', 'Report confirmed infestations to the local agriculture authority'] },
    { label: 'Possible leaf spot', tone: 'warn', summary: 'Spots on the fronds may indicate a fungal leaf disease.',
      signs: ['Small brown or dark spots on leaflets'],
      actions: ['Remove badly affected fronds and dispose of them away from the farm', 'Avoid wetting fronds during irrigation', 'Ask an advisor to confirm the cause'] },
  ];
  NL.vision = {
    analyze(dataUrl, mode) {
      return new Promise((resolve) => {
        setTimeout(() => {
          const h = strHash(dataUrl + mode);
          if (mode === 'variety') {
            const i = h % NL.varieties.length;
            const conf = 72 + (h % 24);
            const alts = NL.varieties.filter((_, j) => j !== i).slice(0, 2).map((v, k) => ({ name: v, conf: Math.max(3, Math.round((100 - conf) * (k ? 0.35 : 0.55))) }));
            resolve({ mode, isDates: true, variety: NL.varieties[i], confidence: conf, alternatives: alts, translate: true });
          } else {
            const r = HEALTH[h % HEALTH.length];
            resolve(Object.assign({ mode, isPalm: true, confidence: 70 + (h % 25), translate: true }, r));
          }
        }, 2000);
      });
    },
    history: [],
  };
})();
