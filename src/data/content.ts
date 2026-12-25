// Every sentence of the site, in both languages. Facts are the same ones the first version
// published: identity, areas of work, tools. No clients, product names or invented numbers.

export type Lang = 'en' | 'ar';

export const links = {
  discord: 'https://discord.gg/cx3',
  website: 'https://cx3dev.com',
  github: 'https://github.com/Izoo-dev',
};

export const siteUrl = 'https://izoo-dev.github.io';

const code = {
  client: `RegisterCommand('shop_buy', function()
    TriggerServerEvent('shop:buy', 'water', 1)
end, false)

RegisterKeyMapping('shop_buy', 'Buy', 'keyboard', 'E')`,
  server: `RegisterNetEvent('shop:buy', function(item, amount)
    if tooFast(source) then return end
    local product = Products[item]
    if not product then return end
    if math.type(amount) ~= 'integer' then return end
    if amount < 1 or amount > product.max then return end

    local here = GetEntityCoords(GetPlayerPed(source))
    if #(here - product.shop) > 3.0 then return end

    charge(source, product, amount)
end)`,
  database: `local total = product.price * amount

local paid = MySQL.update.await([[
    UPDATE accounts SET cash = cash - ?
    WHERE citizenid = ? AND cash >= ?
]], { total, citizenid, total })

if paid ~= 1 then return end`,
  screen: `window.addEventListener('message', ({ data }) => {
  if (data.action !== 'receipt') return

  label.textContent = \`\${data.amount} × \${data.item}\`
  receipt.hidden = false
})`,
  log: `app.post('/purchases', requireKey, async (req, res) => {
  const { player, item, amount } = parse(req.body)

  await channel.send(\`\${player} bought \${amount} × \${item}\`)
  res.sendStatus(204)
})`,
};

const files = { client: 'client.lua', server: 'server.lua', database: 'server.lua', screen: 'receipt.js', log: 'log-service.js' };

const en = {
  dir: 'ltr' as const,
  title: 'IZOO, FiveM and server developer at CX3 Development',
  description:
    'IZOO builds FiveM and QBCore resources in Lua, the Node.js and Python services behind them, Discord bots and desktop tools at CX3 Development.',
  skip: 'Skip to content',
  nav: { label: 'Main', how: 'How it works', try: 'Try it', work: 'Work', tools: 'Tools', contact: 'Contact', other: 'العربية', otherLabel: 'العربية, Arabic version' },
  hero: {
    h1: ['I build the part', 'players never see.'],
    text: 'FiveM servers in Lua, the Node.js and Python services behind them, and the tools that keep both running. I work as IZOO at CX3 Development.',
    main: 'Talk to me on Discord',
    second: 'See what runs',
    hint: 'Move the light',
    hintTouch: 'Drag to move the light',
    picture: 'The name IZOO milled from aluminium blocks on a black granite plate, with the slash of the Z in blue, lit by one lamp.',
  },
  trace: {
    title: ['A player presses E.', 'This is what runs.'],
    text: 'One purchase in a shop, from the key to the log. Follow the light.',
    note: 'Sample code, written for this page.',
    steps: [
      { id: 'client', where: 'Client, Lua', h: 'The key only asks', p: 'The player’s own game never decides a price or an amount. It sends a request and waits.' },
      { id: 'server', where: 'Server, Lua', h: 'The server checks everything', p: 'Did this player just ask three times? Is the item real? Is the amount allowed? Is the player really standing at the shop? One wrong answer and nothing happens.' },
      { id: 'database', where: 'MySQL', h: 'The money moves once, or not at all', p: 'Taking the cash and checking for it is a single statement, so two quick presses cannot spend the same money twice.' },
      { id: 'screen', where: 'Interface, JavaScript', h: 'The screen answers', p: 'The result reaches the player’s screen. It draws when something changed and rests the remaining time.' },
      { id: 'log', where: 'Node.js, Discord.js', h: 'The staff can look it up', p: 'The purchase lands in a Discord log, so a complaint starts from a record and not from memory.' },
    ],
  },
  gate: {
    title: 'Now try to cheat it',
    text: 'Every steel ball is one request, and the trapdoor is the server code you just read. Ask for more than the shop allows, stand too far away, or press too fast.',
    amount: 'Amount', less: 'Less', more: 'More', distance: 'Distance from the shop', metres: 'm',
    send: 'Send the request', spam: 'Send 12 at once',
    ready: 'The shop sells up to 5 at a time, within 3 metres.',
    ok: (n: number) => `Accepted. ${n} × water, paid.`,
    badAmount: (n: number) => `Refused. You asked for ${n}, the limit is 5.`,
    badNegative: (n: number) => `Refused. ${n} is not an amount.`,
    badDistance: (d: string) => `Refused. You are ${d} m away, the limit is 3.`,
    badRate: 'Refused. Too many requests at once.',
    accepted: 'Accepted', refused: 'Refused',
    scene: 'A rail with a trapdoor. Accepted requests roll across into the right tray, refused ones fall into the bin below.',
    note: 'Runs in your browser with the same rules as the code above.',
  },
  work: {
    title: 'What I build',
    items: [
      { icon: 'fivem', h: 'FiveM resources', p: 'Client and server scripts in Lua on QBCore: gameplay systems, framework integration, event design and NUI screens in HTML, CSS and JavaScript.', tags: 'Lua, QBCore, NUI' },
      { icon: 'backend', h: 'Backends and APIs', p: 'Node.js and Python services, REST APIs and MySQL schemas that connect game servers, websites and community tools.', tags: 'Node.js, Python, MySQL' },
      { icon: 'automation', h: 'Discord bots', p: 'Bots for onboarding, moderation, server status and the bridge between the game server and its community.', tags: 'Discord.js' },
      { icon: 'desktop', h: 'Desktop tools', p: 'Programs and scripts for deployment, backups, logs and the other repeated work that comes with running a server.', tags: 'Desktop, automation' },
      { icon: 'performance', h: 'Servers that stay fast', p: 'Profiling resources, cutting tick and query cost, and making failures visible before players notice them.', tags: 'Profiling, operations' },
    ],
  },
  tools: {
    title: 'What it is made with',
    text: 'Point at a plate to light it.',
    textTouch: 'Tap a plate to light it.',
    items: {
      lua: ['Lua', 'Client and server resources for FiveM. Most days start here.'],
      javascript: ['JavaScript', 'The logic of NUI screens and web pages.'],
      nodejs: ['Node.js', 'APIs, web services and the process a bot lives in.'],
      python: ['Python', 'Automation, file processing and desktop tools.'],
      mysql: ['MySQL', 'Schemas, queries and the migrations between them.'],
      html: ['HTML', 'The structure of NUI screens and sites.'],
      css: ['CSS', 'Their layout and their movement.'],
      fivem: ['FiveM', 'The platform most of this code runs on.'],
      qbcore: ['QBCore', 'The framework my resources plug into.'],
      discordjs: ['Discord.js', 'Bots for staff, logs and community.'],
    },
  },
  activity: { title: 'Public work on GitHub', total: (n: string, d: string) => `${n} public contributions on ${d} days in the last 12 months.`, updated: 'Updated' },
  contact: {
    title: ['Lights on.', 'Tell me what your server needs.'],
    text: 'Discord is the quickest way to reach me. Say what you run, what is missing or broken, and I will tell you if I can help.',
    main: 'Open the CX3 Discord',
    website: 'cx3dev.com', github: 'GitHub',
  },
  footer: { made: 'Rendered, written and coded for this site. No trackers, no cookies.' },
  notFound: { title: 'Page not found, IZOO', h1: 'Nothing lit up here', p: 'This address does not exist. Everything is on the main page.', back: 'Back to the main page' },
};

const ar: typeof en = {
  dir: 'rtl' as unknown as 'ltr',
  title: 'IZOO مطور سيرفرات FiveM في CX3 Development',
  description: 'IZOO يبني سكربتات FiveM و QBCore بلغة Lua، والخدمات اللي وراها بـ Node.js و Python، وبوتات ديسكورد وبرامج سطح مكتب في CX3 Development.',
  skip: 'انتقل للمحتوى',
  nav: { label: 'الرئيسية', how: 'كيف يشتغل', try: 'جرّب', work: 'شغلي', tools: 'أدواتي', contact: 'تواصل', other: 'English', otherLabel: 'English version' },
  hero: {
    h1: ['أبني الجزء', 'اللي ما يشوفه اللاعب.'],
    text: 'سيرفرات FiveM بلغة Lua، والخدمات اللي وراها بـ Node.js و Python، والأدوات اللي تخليها شغالة. أنا IZOO من CX3 Development.',
    main: 'كلمني على ديسكورد',
    second: 'شوف وش يشتغل',
    hint: 'حرّك اللمبة',
    hintTouch: 'اسحب وحرّك اللمبة',
    picture: 'اسم IZOO مقطوع من ألمنيوم على طاولة غرانيت سوداء، وخط حرف Z المايل باللون الأزرق، وتضويه لمبة وحدة.',
  },
  trace: {
    title: ['لاعب يضغط E.', 'هذا اللي يشتغل وراها.'],
    text: 'عملية شراء وحدة من المحل، من الزر إلى السجل. امش مع الضوء.',
    note: 'كود مثال، مكتوب لهذي الصفحة.',
    steps: [
      { id: 'client', where: 'جهاز اللاعب، Lua', h: 'الزر يطلب بس', p: 'اللعبة عند اللاعب ما تقرر سعر ولا كمية. ترسل طلب وتنتظر.' },
      { id: 'server', where: 'السيرفر، Lua', h: 'السيرفر يتأكد من كل شي', p: 'هذا اللاعب طلب ثلاث مرات قبل شوي؟ المنتج موجود؟ الكمية مسموحة؟ اللاعب فعلاً واقف عند المحل؟ جواب واحد غلط وما يصير شي.' },
      { id: 'database', where: 'MySQL', h: 'المبلغ ينخصم مرة، أو ما ينخصم', p: 'الخصم والتأكد من الرصيد أمر واحد، فلو ضغط مرتين بسرعة ما يصرف نفس الفلوس مرتين.' },
      { id: 'screen', where: 'الواجهة، JavaScript', h: 'الشاشة ترد', p: 'النتيجة توصل شاشة اللاعب. ترسم وقت التغيير بس، وباقي الوقت مرتاحة.' },
      { id: 'log', where: 'Node.js و Discord.js', h: 'والإدارة عندها سجل', p: 'العملية تنكتب في ديسكورد، فأي شكوى تبدأ من سجل مو من الذاكرة.' },
    ],
  },
  gate: {
    title: 'الحين جرّب تغشّه',
    text: 'كل كرة حديد طلب من لاعب، والباب هو كود السيرفر اللي قريته فوق. اطلب أكثر من المسموح، أو وقّف بعيد عن المحل، أو اضغط بسرعة.',
    amount: 'الكمية', less: 'أقل', more: 'أكثر', distance: 'المسافة عن المحل', metres: 'م',
    send: 'أرسل الطلب', spam: 'أرسل 12 مرة وحدة',
    ready: 'المحل يبيع إلى 5 حبات في الطلب، وأنت على بعد 3 أمتار أو أقل.',
    ok: (n: number) => `انقبل. ${n} × ماء، مدفوع.`,
    badAmount: (n: number) => `انرفض. طلبت ${n}، والحد 5.`,
    badNegative: (n: number) => `انرفض. ${n} مو كمية.`,
    badDistance: (d: string) => `انرفض. أنت بعيد ${d} متر، والحد 3.`,
    badRate: 'انرفض. طلبات كثيرة مرة وحدة.',
    accepted: 'المقبول', refused: 'المرفوض',
    scene: 'سكة فيها باب أرضي. الطلب المقبول يعدي للصينية اليمين، والمرفوض يطيح في الصندوق تحت.',
    note: 'تشتغل في متصفحك بنفس قواعد الكود اللي فوق.',
  },
  work: {
    title: 'وش أبني',
    items: [
      { icon: 'fivem', h: 'سكربتات FiveM', p: 'سكربتات للاعب وللسيرفر بلغة Lua على QBCore: أنظمة لعب، وربط مع الفريم وورك، وتصميم الأحداث، وواجهات NUI بـ HTML و CSS و JavaScript.', tags: 'Lua, QBCore, NUI' },
      { icon: 'backend', h: 'خدمات و API', p: 'خدمات بـ Node.js و Python، وواجهات REST، وجداول MySQL تربط سيرفر اللعبة بالموقع وأدوات المجتمع.', tags: 'Node.js, Python, MySQL' },
      { icon: 'automation', h: 'بوتات ديسكورد', p: 'بوتات للترحيب والإشراف وحالة السيرفر، والربط بين اللعبة ومجتمعها.', tags: 'Discord.js' },
      { icon: 'desktop', h: 'برامج سطح المكتب', p: 'برامج وسكربتات للنشر والنسخ الاحتياطي والسجلات، وكل شغل يتكرر مع تشغيل السيرفر.', tags: 'Desktop, automation' },
      { icon: 'performance', h: 'سيرفر يبقى سريع', p: 'أقيس السكربتات، وأخفف حملها وحمل الاستعلامات، وأخلي الأعطال تبان قبل ما يلاحظها اللاعب.', tags: 'Profiling, operations' },
    ],
  },
  tools: {
    title: 'وش أستخدم',
    text: 'أشّر على لوحة وتضوي.',
    textTouch: 'اضغط على لوحة وتضوي.',
    items: {
      lua: ['Lua', 'سكربتات FiveM للاعب وللسيرفر. أغلب الأيام تبدأ من هنا.'],
      javascript: ['JavaScript', 'منطق واجهات NUI وصفحات الويب.'],
      nodejs: ['Node.js', 'الـ API وخدمات الويب والبوت نفسه.'],
      python: ['Python', 'أتمتة ومعالجة ملفات وبرامج سطح مكتب.'],
      mysql: ['MySQL', 'الجداول والاستعلامات ونقل البيانات بينها.'],
      html: ['HTML', 'هيكل واجهات NUI والمواقع.'],
      css: ['CSS', 'ترتيبها وحركتها.'],
      fivem: ['FiveM', 'المنصة اللي يشتغل عليها أغلب هالكود.'],
      qbcore: ['QBCore', 'الفريم وورك اللي أركّب عليه سكربتاتي.'],
      discordjs: ['Discord.js', 'بوتات للإدارة والسجلات والمجتمع.'],
    },
  },
  activity: { title: 'شغلي العام على GitHub', total: (n: string, d: string) => `${n} مساهمة عامة في ${d} يوم خلال آخر 12 شهر.`, updated: 'آخر تحديث' },
  contact: {
    title: ['نوّرت.', 'قل لي وش يحتاج سيرفرك.'],
    text: 'ديسكورد أسرع طريقة توصلني. قل لي وش تشغّل، ووش الناقص أو الخربان، وأقول لك إذا أقدر أساعدك.',
    main: 'افتح ديسكورد CX3',
    website: 'cx3dev.com', github: 'GitHub',
  },
  footer: { made: 'الصور والنصوص والكود مسواة لهذا الموقع. بدون تتبع وبدون كوكيز.' },
  notFound: { title: 'الصفحة غير موجودة، IZOO', h1: 'ما فيه شي هنا', p: 'هذا العنوان مو موجود. كل شي في الصفحة الرئيسية.', back: 'ارجع للصفحة الرئيسية' },
};

export const content = { en, ar };
export const samples = { code, files };

// Approved public projects only. The section stays hidden while this is empty.
export type Project = { name: string; summary: Record<Lang, string>; url: string; license: string };
export const projects: Project[] = [];
