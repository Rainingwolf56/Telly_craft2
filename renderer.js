let appState = null;
let currentPage = 'home';
let versionCache = [];
let versionSource = 'official';
let versionLoadPromise = null;
let headPreviewCache = new Map();
let versionCategory = 'telly';
let versionSearch = '';
let expandedVersionGroup = 'telly-release-1.21';
let resourceResults = [];
let modResults = [];
let studioStatus = null;
let searchTimers = {};
let systemInfo = { totalMemoryGB: 8, availableMemoryGB: 4 };
let skinViewer = null;
let skinWalkActive = false;
let previewSkinId = null;
let skinLoadSequence = 0;
let themeFxFrame = 0;
let themeFxName = '';
let themeFxParticles = [];
let themeFxResizeBound = false;
let ambienceContext = null;
let ambienceMaster = null;
let ambienceNoiseGain = null;
let ambienceNoiseFilter = null;
let ambienceNoiseSource = null;
let ambienceThemeOscillators = [];
let ambienceThemeTimer = null;
let ambienceActiveTheme = '';
let ambienceUnlocked = false;
let cursorFxFrame = 0;
let cursorFxParticles = [];
let cursorFxLastPoint = null;
let cursorFxResizeBound = false;
let visualInteractionBound = false;
let launchProgressValue = 0;
let gameLaunchPending = false;
let gameHasLaunched = false;
let lastLaunchInfo = null;
let lastLaunchError = '';
let consoleHistory = [];
let consoleLoaded = false;
let consoleFilter = 'all';
let consoleSearch = '';
let consoleAutoScroll = true;
let consoleLogPaths = { launcher: '', minecraft: '', directory: '' };
let downloadLogBuckets = new Map();
const TELLY_FULL_CLIENT_VERSIONS = new Set(['1.21.1']); // Native TELLY core build target.
const TELLY_LEGACY_SERVER_VERSIONS = new Set(['1.8.9']); // Runs the 1.21.1 core with ViaFabricPlus protocol translation.
let crosshairUndoStack = [];
let crosshairDrawing = false;
let crosshairLastPoint = null;
let crosshairTool = 'pen';
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const area = $('#page-area');

const TELLY_LANGUAGES = [
  {code:'en',name:'English',country:'United States',flag:'🇺🇸',minecraft:'en_us'},
  {code:'fa',name:'فارسی',country:'Iran',flag:'🇮🇷',minecraft:'fa_ir'},
  {code:'tr',name:'Türkçe',country:'Türkiye',flag:'🇹🇷',minecraft:'tr_tr'},
  {code:'es',name:'Español',country:'Spain',flag:'🇪🇸',minecraft:'es_es'},
  {code:'de',name:'Deutsch',country:'Germany',flag:'🇩🇪',minecraft:'de_de'},
  {code:'fr',name:'Français',country:'France',flag:'🇫🇷',minecraft:'fr_fr'},
  {code:'ru',name:'Русский',country:'Russia',flag:'🇷🇺',minecraft:'ru_ru'},
  {code:'ar',name:'العربية',country:'Saudi Arabia',flag:'🇸🇦',minecraft:'ar_sa'},
  {code:'zh',name:'简体中文',country:'China',flag:'🇨🇳',minecraft:'zh_cn'},
  {code:'ja',name:'日本語',country:'Japan',flag:'🇯🇵',minecraft:'ja_jp'}
];

const TELLY_TRANSLATIONS = {
  fa: {
    'Home':'خانه','Versions':'نسخه‌ها','Servers':'سرورها','Accounts':'حساب‌ها','Skins':'اسکین‌ها','Cosmetics':'تزئینات','Resource Packs':'بسته‌های منابع','Profiles':'پروفایل‌ها','FPS Boost':'افزایش FPS','Record & Stream':'ضبط و استریم','Shop':'فروشگاه','Settings':'تنظیمات','About TELLY':'درباره TELLY','Console':'کنسول','Launcher ready':'لانچر آماده است','Welcome to your client!':'به کلاینت خودتان خوش آمدید!','Welcome back':'خوش برگشتید','Your Minecraft setup is ready.':'ماینکرفت شما آمادهٔ اجراست.','Choose account':'انتخاب حساب','No active account':'حساب فعالی انتخاب نشده','READY TO PLAY':'آمادهٔ بازی','Java Edition':'نسخه جاوا','SELECTED VERSION':'نسخه انتخاب‌شده','LAUNCH MINECRAFT':'اجرای ماینکرفت','FEATURED SERVER':'سرور پیشنهادی','Copy IP':'کپی آدرس','Manage servers':'مدیریت سرورها','GAME STATUS':'وضعیت بازی','Launcher activity':'فعالیت لانچر','PREFERENCES':'ترجیحات','Language':'زبان','Choose your preferred TELLY interface language.':'زبان دلخواه رابط TELLY را انتخاب کنید.','Search by language or country':'جست‌وجوی زبان یا کشور','Also change Minecraft\'s in-game language':'تغییر زبان داخل بازی ماینکرفت نیز','Use the same language when Minecraft starts.':'با فعال‌کردن این گزینه، ماینکرفت با همین زبان اجرا می‌شود.','Full interface themes':'پوسته‌های رابط کاربری','Minecraft memory':'حافظه ماینکرفت','Default skin':'اسکین پیش‌فرض','Java runtime and folders':'جاوا و پوشه‌ها','Recording and streaming defaults':'تنظیمات ضبط و استریم','OBS WebSocket connection':'اتصال OBS WebSocket','Save RAM allocation':'ذخیره حافظه اختصاص‌یافته','Save default skin':'ذخیره اسکین پیش‌فرض','Choose version':'انتخاب نسخه','Change':'تغییر','Copy IP':'کپی IP','No account selected':'حسابی انتخاب نشده','Add a TELLY account to play':'برای بازی یک حساب TELLY اضافه کنید'
  },
  tr: {'Home':'Ana Sayfa','Versions':'Sürümler','Servers':'Sunucular','Accounts':'Hesaplar','Skins':'Skinler','Cosmetics':'Kozmetikler','Resource Packs':'Kaynak Paketleri','Profiles':'Profiller','FPS Boost':'FPS Artışı','Record & Stream':'Kayıt ve Yayın','Shop':'Mağaza','Settings':'Ayarlar','About TELLY':'TELLY Hakkında','Launcher ready':'Başlatıcı hazır','Welcome to your client!':'İstemcinize hoş geldiniz!','Welcome back':'Tekrar hoş geldiniz','Your Minecraft setup is ready.':'Minecraft kurulumunuz hazır.','Language':'Dil','Choose your preferred TELLY interface language.':'TELLY arayüzü için tercih ettiğiniz dili seçin.','Search by language or country':'Dil veya ülke ara','Also change Minecraft\'s in-game language':'Minecraft oyun dilini de değiştir','Use the same language when Minecraft starts.':'Etkinleştirildiğinde Minecraft bu dille başlar.','Full interface themes':'Arayüz temaları','Minecraft memory':'Minecraft belleği','Default skin':'Varsayılan skin','Java runtime and folders':'Java ve klasörler','Recording and streaming defaults':'Kayıt ve yayın varsayılanları'},
  es: {'Home':'Inicio','Versions':'Versiones','Servers':'Servidores','Accounts':'Cuentas','Skins':'Aspectos','Cosmetics':'Cosméticos','Resource Packs':'Paquetes de recursos','Profiles':'Perfiles','FPS Boost':'Mejorar FPS','Record & Stream':'Grabar y transmitir','Shop':'Tienda','Settings':'Ajustes','About TELLY':'Acerca de TELLY','Launcher ready':'Launcher listo','Welcome to your client!':'¡Te damos la bienvenida a tu cliente!','Welcome back':'Qué bueno verte','Your Minecraft setup is ready.':'Tu Minecraft está listo.','Language':'Idioma','Choose your preferred TELLY interface language.':'Elige el idioma de la interfaz de TELLY.','Search by language or country':'Buscar idioma o país','Also change Minecraft\'s in-game language':'Cambiar también el idioma de Minecraft','Use the same language when Minecraft starts.':'Minecraft se iniciará con este idioma.','Full interface themes':'Temas de la interfaz','Minecraft memory':'Memoria de Minecraft','Default skin':'Aspecto predeterminado','Java runtime and folders':'Java y carpetas','Recording and streaming defaults':'Opciones de grabación y transmisión'},
  de: {'Home':'Startseite','Versions':'Versionen','Servers':'Server','Accounts':'Konten','Skins':'Skins','Cosmetics':'Kosmetik','Resource Packs':'Ressourcenpakete','Profiles':'Profile','FPS Boost':'FPS-Boost','Record & Stream':'Aufnehmen & Streamen','Shop':'Shop','Settings':'Einstellungen','About TELLY':'Über TELLY','Launcher ready':'Launcher bereit','Welcome to your client!':'Willkommen bei deinem Client!','Welcome back':'Willkommen zurück','Your Minecraft setup is ready.':'Dein Minecraft ist startklar.','Language':'Sprache','Choose your preferred TELLY interface language.':'Wähle die Sprache der TELLY-Oberfläche.','Search by language or country':'Sprache oder Land suchen','Also change Minecraft\'s in-game language':'Auch die Minecraft-Spielsprache ändern','Use the same language when Minecraft starts.':'Minecraft startet dann in derselben Sprache.','Full interface themes':'Oberflächendesigns','Minecraft memory':'Minecraft-Speicher','Default skin':'Standard-Skin','Java runtime and folders':'Java und Ordner','Recording and streaming defaults':'Aufnahme- und Streaming-Optionen'},
  fr: {'Home':'Accueil','Versions':'Versions','Servers':'Serveurs','Accounts':'Comptes','Skins':'Skins','Cosmetics':'Cosmétiques','Resource Packs':'Packs de ressources','Profiles':'Profils','FPS Boost':'Boost FPS','Record & Stream':'Enregistrer et diffuser','Shop':'Boutique','Settings':'Paramètres','About TELLY':'À propos de TELLY','Launcher ready':'Launcher prêt','Welcome to your client!':'Bienvenue sur votre client !','Welcome back':'Bon retour','Your Minecraft setup is ready.':'Votre Minecraft est prêt.','Language':'Langue','Choose your preferred TELLY interface language.':'Choisissez la langue de l’interface TELLY.','Search by language or country':'Rechercher une langue ou un pays','Also change Minecraft\'s in-game language':'Changer aussi la langue de Minecraft','Use the same language when Minecraft starts.':'Minecraft démarrera dans cette langue.','Full interface themes':'Thèmes de l’interface','Minecraft memory':'Mémoire Minecraft','Default skin':'Skin par défaut','Java runtime and folders':'Java et dossiers','Recording and streaming defaults':'Options d’enregistrement et de diffusion'},
  ru: {'Home':'Главная','Versions':'Версии','Servers':'Серверы','Accounts':'Аккаунты','Skins':'Скины','Cosmetics':'Косметика','Resource Packs':'Пакеты ресурсов','Profiles':'Профили','FPS Boost':'Ускорение FPS','Record & Stream':'Запись и трансляция','Shop':'Магазин','Settings':'Настройки','About TELLY':'О TELLY','Launcher ready':'Лаунчер готов','Welcome to your client!':'Добро пожаловать в ваш клиент!','Welcome back':'С возвращением','Your Minecraft setup is ready.':'Minecraft готов к запуску.','Language':'Язык','Choose your preferred TELLY interface language.':'Выберите язык интерфейса TELLY.','Search by language or country':'Поиск языка или страны','Also change Minecraft\'s in-game language':'Также изменить язык Minecraft','Use the same language when Minecraft starts.':'Minecraft будет запускаться на этом языке.','Full interface themes':'Темы интерфейса','Minecraft memory':'Память Minecraft','Default skin':'Скин по умолчанию','Java runtime and folders':'Java и папки','Recording and streaming defaults':'Настройки записи и трансляции'},
  ar: {'Home':'الرئيسية','Versions':'الإصدارات','Servers':'الخوادم','Accounts':'الحسابات','Skins':'المظاهر','Cosmetics':'الإضافات','Resource Packs':'حزم الموارد','Profiles':'الملفات الشخصية','FPS Boost':'تحسين FPS','Record & Stream':'التسجيل والبث','Shop':'المتجر','Settings':'الإعدادات','About TELLY':'حول TELLY','Launcher ready':'المشغّل جاهز','Welcome to your client!':'مرحباً بك في عميلك!','Welcome back':'مرحباً بعودتك','Your Minecraft setup is ready.':'ماينكرافت جاهزة للتشغيل.','Language':'اللغة','Choose your preferred TELLY interface language.':'اختر لغة واجهة TELLY المفضلة.','Search by language or country':'ابحث عن اللغة أو الدولة','Also change Minecraft\'s in-game language':'تغيير لغة لعبة ماينكرافت أيضاً','Use the same language when Minecraft starts.':'ستبدأ ماينكرافت باللغة نفسها.','Full interface themes':'سمات الواجهة','Minecraft memory':'ذاكرة ماينكرافت','Default skin':'المظهر الافتراضي','Java runtime and folders':'جافا والمجلدات','Recording and streaming defaults':'إعدادات التسجيل والبث'},
  zh: {'Home':'主页','Versions':'版本','Servers':'服务器','Accounts':'账户','Skins':'皮肤','Cosmetics':'装饰','Resource Packs':'资源包','Profiles':'配置档','FPS Boost':'提升 FPS','Record & Stream':'录制与直播','Shop':'商店','Settings':'设置','About TELLY':'关于 TELLY','Launcher ready':'启动器已就绪','Welcome to your client!':'欢迎使用你的客户端！','Welcome back':'欢迎回来','Your Minecraft setup is ready.':'Minecraft 已准备就绪。','Language':'语言','Choose your preferred TELLY interface language.':'选择你偏好的 TELLY 界面语言。','Search by language or country':'搜索语言或国家','Also change Minecraft\'s in-game language':'同时更改 Minecraft 游戏语言','Use the same language when Minecraft starts.':'Minecraft 启动时将使用相同语言。','Full interface themes':'界面主题','Minecraft memory':'Minecraft 内存','Default skin':'默认皮肤','Java runtime and folders':'Java 运行环境和文件夹','Recording and streaming defaults':'录制与直播默认设置'},
  ja: {'Home':'ホーム','Versions':'バージョン','Servers':'サーバー','Accounts':'アカウント','Skins':'スキン','Cosmetics':'コスメ','Resource Packs':'リソースパック','Profiles':'プロフィール','FPS Boost':'FPS 向上','Record & Stream':'録画と配信','Shop':'ショップ','Settings':'設定','About TELLY':'TELLY について','Launcher ready':'ランチャー準備完了','Welcome to your client!':'クライアントへようこそ！','Welcome back':'おかえりなさい','Your Minecraft setup is ready.':'Minecraft の準備ができました。','Language':'言語','Choose your preferred TELLY interface language.':'TELLY の表示言語を選択してください。','Search by language or country':'言語または国を検索','Also change Minecraft\'s in-game language':'Minecraft 内の言語も変更する','Use the same language when Minecraft starts.':'Minecraft は同じ言語で起動します。','Full interface themes':'インターフェーステーマ','Minecraft memory':'Minecraft メモリ','Default skin':'デフォルトスキン','Java runtime and folders':'Java とフォルダー','Recording and streaming defaults':'録画・配信の初期設定'}
};
function currentLanguage(){return TELLY_LANGUAGES.find(x=>x.code===appState?.uiLanguage)||TELLY_LANGUAGES[0];}
function t(value){const code=appState?.uiLanguage||'en';return TELLY_TRANSLATIONS[code]?.[value]||value;}
function applyInterfaceLanguage(){
  const lang=currentLanguage();
  document.documentElement.lang=({en:'en-US',fa:'fa-IR',tr:'tr-TR',es:'es-ES',de:'de-DE',fr:'fr-FR',ru:'ru-RU',ar:'ar-SA',zh:'zh-CN',ja:'ja-JP'})[lang.code]||'en-US';
  document.documentElement.dir=['fa','ar'].includes(lang.code)?'rtl':'ltr';
  const dict=TELLY_TRANSLATIONS[lang.code]||{};
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  const textNodes=[];while(walker.nextNode())textNodes.push(walker.currentNode);
  for(const node of textNodes){
    const raw=node.nodeValue||'';
    if(node.__tellyOriginalText===undefined)node.__tellyOriginalText=raw;
    const original=node.__tellyOriginalText;
    const key=original.trim();
    node.nodeValue=key&&dict[key]?original.replace(key,dict[key]):original;
  }
  for(const el of document.querySelectorAll('[placeholder],[title],[aria-label]')){
    for(const attr of ['placeholder','title','aria-label']){
      if(!el.hasAttribute(attr))continue;
      const storeKey=`__tellyOriginal_${attr}`;
      if(el[storeKey]===undefined)el[storeKey]=el.getAttribute(attr);
      const original=el[storeKey];
      el.setAttribute(attr,dict[original]||original);
    }
  }
}


const VERSION_ART = {
  alpha: 'assets/alpha-scene.svg', beta: 'assets/beta-scene.svg',
  mid: 'assets/village-scene.svg', mountains: 'assets/mountains-scene.svg',
  modern: 'assets/modern-scene.svg', nether: 'assets/nether-scene.svg'
};
// Online-first version art. Each major update gets a distinct real Minecraft screenshot/artwork;
// local vector scenes remain as offline fallbacks if a host is unavailable.
const VERSION_ONLINE_ART = {};
const VERSION_UPDATE_NAMES = {
  '1.0':'Adventure Update · Official launch', '1.1':'Language & Spawn Eggs', '1.2':'Jungle Update',
  '1.3':'Adventure Update', '1.4':'Pretty Scary Update', '1.5':'Redstone Update',
  '1.6':'Horse Update', '1.7':'The Update that Changed the World', '1.8':'Bountiful Update',
  '1.9':'Combat Update', '1.10':'Frostburn Update', '1.11':'Exploration Update',
  '1.12':'World of Color', '1.13':'Update Aquatic', '1.14':'Village & Pillage',
  '1.15':'Buzzy Bees', '1.16':'Nether Update', '1.17':'Caves & Cliffs I',
  '1.18':'Caves & Cliffs II', '1.19':'The Wild Update', '1.20':'Trails & Tales', '1.21':'Tricky Trials'
};

const VERSION_FALLBACK_ART = {
  '1.0':'assets/1.0-release-scene.svg','1.1':'assets/1.1-language-scene.svg','1.2':'assets/jungle-scene-scene.svg',
  '1.3':'assets/1.3-adventure-scene.svg','1.4':'assets/1.4-pretty-scary-scene.svg','1.5':'assets/redstone-scene-scene.svg',
  '1.6':'assets/horse-scene-scene.svg','1.7':'assets/skylands-scene-scene.svg','1.8':'assets/bountiful-scene-scene.svg',
  '1.9':'assets/combat-scene-scene.svg','1.10':'assets/frostburn-scene-scene.svg','1.11':'assets/exploration-scene-scene.svg',
  '1.12':'assets/1.12-world-color-scene.svg','1.13':'assets/1.13-aquatic-scene.svg','1.14':'assets/1.14-village-scene.svg',
  '1.15':'assets/1.15-bees-scene.svg','1.16':'assets/1.16-nether-scene.svg','1.17':'assets/1.17-caves-scene.svg',
  '1.18':'assets/1.18-mountains-scene.svg','1.19':'assets/1.19-wild-scene.svg','1.20':'assets/1.20-trails-scene.svg',
  '1.21':'assets/1.21-trials-scene.svg'
};

const DEFAULT_SERVER_ART = VERSION_ART.modern;


function randomBetween(min,max){return min+Math.random()*(max-min);}
function themeParticleColor(theme){
  return ({winter:['#dff7ff','#a7ddff','#ffffff'],spring:['#e8ffc9','#b6e4a0','#fff1ad'],summer:['#ffe3a1','#fff4c7','#ffbd65'],autumn:['#db884f','#f1b86a','#b95f37'],sakura:['#ffd6e7','#f1a8c8','#fff2f7'],aurora:['#70f3d1','#a88bff','#80cfff'],'violet-night':['#cbb5ff','#9d7cff','#e1d5ff'],dark:['#9ba8c3','#7b86a0','#c5cce0'],light:['#8b72ce','#9cb7e9','#c2acd9']})[theme]||['#b9a6ff','#9dc8ff','#d5c7ff'];
}
function startCursorEffects(){
  const canvas=$('#cursor-effects');if(!canvas)return;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const resize=()=>{const dpr=Math.min(window.devicePixelRatio||1,1.5);canvas.width=Math.floor(innerWidth*dpr);canvas.height=Math.floor(innerHeight*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);};
  resize();
  if(!cursorFxResizeBound){window.addEventListener('resize',resize,{passive:true});cursorFxResizeBound=true;}
  if(reduced){ctx.clearRect(0,0,innerWidth,innerHeight);return;}
  if(!cursorFxFrame){
    const tick=()=>{
      ctx.clearRect(0,0,innerWidth,innerHeight);
      cursorFxParticles=cursorFxParticles.filter(p=>p.life>0);
      for(const p of cursorFxParticles){
        p.life-=1;p.x+=p.vx;p.y+=p.vy;p.vx*=.985;p.vy*=.985;p.rotation+=p.spin;
        const alpha=Math.max(0,p.life/p.maxLife);ctx.save();ctx.globalAlpha=alpha*.88;ctx.translate(p.x,p.y);ctx.rotate(p.rotation);ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=7;
        if(p.kind==='ring'){ctx.lineWidth=Math.max(.7,p.size*.22);ctx.strokeStyle=p.color;ctx.beginPath();ctx.arc(0,0,p.size*(1.2+(1-alpha)*1.8),0,Math.PI*2);ctx.stroke();}
        else if(p.kind==='flake'){ctx.lineWidth=1;ctx.strokeStyle=p.color;ctx.beginPath();ctx.moveTo(-p.size,0);ctx.lineTo(p.size,0);ctx.moveTo(0,-p.size);ctx.lineTo(0,p.size);ctx.moveTo(-p.size*.68,-p.size*.68);ctx.lineTo(p.size*.68,p.size*.68);ctx.stroke();}
        else if(p.kind==='petal'){ctx.beginPath();ctx.ellipse(0,0,p.size*1.25,p.size*.62,0,0,Math.PI*2);ctx.fill();}
        else if(p.kind==='leaf'){ctx.beginPath();ctx.moveTo(-p.size,0);ctx.quadraticCurveTo(0,-p.size*1.5,p.size,0);ctx.quadraticCurveTo(0,p.size*1.5,-p.size,0);ctx.fill();}
        else {ctx.beginPath();ctx.arc(0,0,p.size*.6,0,Math.PI*2);ctx.fill();}
        ctx.restore();
      }
      if(cursorFxParticles.length){cursorFxFrame=requestAnimationFrame(tick);}else{ctx.clearRect(0,0,innerWidth,innerHeight);cursorFxFrame=0;}
    };
    window.__tellyCursorTick=tick;
  }
}
function spawnCursorParticles(x,y,theme){
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
  const colors=themeParticleColor(theme),kind=theme==='winter'?'flake':theme==='autumn'?'leaf':(theme==='spring'||theme==='sakura')?'petal':'dot';
  const amount=theme==='winter'?3:2;
  for(let i=0;i<amount;i++)cursorFxParticles.push({x:x+randomBetween(-5,5),y:y+randomBetween(-5,5),vx:randomBetween(-.75,.75),vy:randomBetween(-1.2,.35),life:randomBetween(22,42),maxLife:42,size:randomBetween(1.7,3.6),rotation:randomBetween(0,6.28),spin:randomBetween(-.08,.08),color:colors[Math.floor(Math.random()*colors.length)],kind});
  if(cursorFxParticles.length>100)cursorFxParticles.splice(0,cursorFxParticles.length-100);
  if(!cursorFxFrame){const tick=window.__tellyCursorTick;if(tick)cursorFxFrame=requestAnimationFrame(tick);}
}
function spawnThemeBurst(x,y,theme){
  if(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
  const colors=themeParticleColor(theme);
  cursorFxParticles.push({x,y,vx:0,vy:0,life:28,maxLife:28,size:4,rotation:0,spin:0,color:colors[0],kind:'ring'});
  const kind=theme==='winter'?'flake':theme==='autumn'?'leaf':(theme==='spring'||theme==='sakura')?'petal':'dot';
  for(let i=0;i<7;i++){
    const angle=(Math.PI*2*i/7)+randomBetween(-.16,.16),speed=randomBetween(1.0,2.5);
    cursorFxParticles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:randomBetween(24,38),maxLife:38,size:randomBetween(1.8,3.4),rotation:randomBetween(0,6.28),spin:randomBetween(-.12,.12),color:colors[i%colors.length],kind});
  }
  if(cursorFxParticles.length>110)cursorFxParticles.splice(0,cursorFxParticles.length-110);
  if(!cursorFxFrame&&window.__tellyCursorTick)cursorFxFrame=requestAnimationFrame(window.__tellyCursorTick);
}
function bindVisualInteractions(){
  if(visualInteractionBound)return;visualInteractionBound=true;
  document.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch')return;
    const theme=appState?.theme||'violet-night';
    if(!cursorFxLastPoint||Math.hypot(event.clientX-cursorFxLastPoint.x,event.clientY-cursorFxLastPoint.y)>7){spawnCursorParticles(event.clientX,event.clientY,theme);cursorFxLastPoint={x:event.clientX,y:event.clientY};}
    const target=event.target.closest('[data-tilt],.catalog-card,.version-group-cover,.home-wallpaper,.home-server-image,.home-brand-emblem,.server-icon,.skin-viewer-stage');
    if(target){
      const r=target.getBoundingClientRect();if(r.width&&r.height){const nx=(event.clientX-r.left)/r.width-.5,ny=(event.clientY-r.top)/r.height-.5;target.style.setProperty('--tilt-x',`${(-ny*7).toFixed(2)}deg`);target.style.setProperty('--tilt-y',`${(nx*9).toFixed(2)}deg`);target.style.setProperty('--pointer-x',`${Math.round((nx+.5)*100)}%`);target.style.setProperty('--pointer-y',`${Math.round((ny+.5)*100)}%`);target.classList.add('is-tilting');}
    }
  },{passive:true});
  document.addEventListener('pointerout',event=>{
    const target=event.target.closest('[data-tilt],.catalog-card,.version-group-cover,.home-wallpaper,.home-server-image,.home-brand-emblem,.server-icon,.skin-viewer-stage');
    if(target&&!target.contains(event.relatedTarget)){target.classList.remove('is-tilting');target.style.setProperty('--tilt-x','0deg');target.style.setProperty('--tilt-y','0deg');}
  },{passive:true});
  document.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch')return;
    const theme=appState?.theme||'violet-night';
    spawnThemeBurst(event.clientX,event.clientY,theme);
    const control=event.target.closest('button,.tile,.theme-choice,.catalog-card');
    if(control){control.classList.remove('telly-click-pop');void control.offsetWidth;control.classList.add('telly-click-pop');setTimeout(()=>control.classList.remove('telly-click-pop'),420);}
  },{passive:true});
}
function startThemeEffects(theme){
  const canvas=$('#theme-effects');if(!canvas)return;
  if(themeFxName===theme&&themeFxFrame)return;
  themeFxName=theme;
  if(themeFxFrame)cancelAnimationFrame(themeFxFrame);
  const ctx=canvas.getContext('2d');
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const resize=()=>{const dpr=Math.min(window.devicePixelRatio||1,1.5);canvas.width=Math.floor(innerWidth*dpr);canvas.height=Math.floor(innerHeight*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);};
  resize();
  if(!themeFxResizeBound){window.addEventListener('resize',resize,{passive:true});themeFxResizeBound=true;}
  const count=reduced?0:({winter:88,spring:44,summer:42,autumn:42,sakura:50,aurora:32,'violet-night':32,dark:20,light:18}[theme]||24);
  const h=innerHeight,w=innerWidth;
  themeFxParticles=Array.from({length:count},()=>({x:randomBetween(0,w),y:randomBetween(-h,h),size:randomBetween(1.1,theme==='winter'?3.4:4.2),speed:randomBetween(.25,theme==='winter'?1.5:1.0),drift:randomBetween(-.45,.45),phase:randomBetween(0,Math.PI*2),spin:randomBetween(-.025,.025),angle:randomBetween(0,Math.PI*2),hue:randomBetween(0,1)}));
  if(reduced){ctx.clearRect(0,0,innerWidth,innerHeight);themeFxFrame=0;return;}
  const draw=(time)=>{
    ctx.clearRect(0,0,innerWidth,innerHeight);
    if(theme==='aurora'){
      const bands=[['rgba(41,255,190,.05)','rgba(41,255,190,0)'],['rgba(112,91,255,.07)','rgba(112,91,255,0)'],['rgba(65,180,255,.04)','rgba(65,180,255,0)']];
      bands.forEach((colors,i)=>{const y=innerHeight*(.16+i*.09)+Math.sin(time*.00022+i*1.7)*25;const g=ctx.createLinearGradient(0,y-130,0,y+170);g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]);ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,y);for(let x=0;x<=innerWidth+20;x+=20)ctx.lineTo(x,y+Math.sin(x*.006+time*.00024+i)*32);ctx.lineTo(innerWidth,innerHeight*.72);ctx.lineTo(0,innerHeight*.72);ctx.closePath();ctx.fill();});
    }
    for(const p of themeFxParticles){
      p.phase+=.012;p.angle+=p.spin;
      if(theme==='winter'){
        p.y+=p.speed;p.x+=p.drift+Math.sin(p.phase)*.28;
        ctx.save();ctx.globalAlpha=.28+Math.min(.6,p.size/4);ctx.fillStyle='#e6f7ff';ctx.shadowColor='#9edfff';ctx.shadowBlur=9*p.size/2;ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();ctx.restore();
      }else if(theme==='autumn'){
        p.y+=p.speed*.85;p.x+=p.drift+Math.sin(p.phase)*.7;
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.fillStyle=['#d78649','#b95f37','#e0a34e','#8d543c'][Math.floor(p.hue*4)];ctx.globalAlpha=.62;ctx.beginPath();ctx.ellipse(0,0,p.size*1.6,p.size*.72,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#6b3f2a';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(-p.size,0);ctx.lineTo(p.size,0);ctx.stroke();ctx.restore();
      }else if(theme==='spring'||theme==='sakura'){
        p.y+=p.speed*.68;p.x+=p.drift+Math.sin(p.phase)*.55;
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.fillStyle=theme==='sakura'?['#ffd6e5','#f6aeca','#fff1f6','#e8a4cb'][Math.floor(p.hue*4)]:['#a8e0a4','#d4eaa0','#fff0ad'][Math.floor(p.hue*3)];ctx.globalAlpha=.72;ctx.beginPath();ctx.ellipse(0,0,p.size*1.35,p.size*.68,0,0,Math.PI*2);ctx.fill();ctx.restore();
      }else if(theme==='summer'){
        p.y-=p.speed*.42;p.x+=p.drift*.4+Math.sin(p.phase)*.25;
        const glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.size*4);glow.addColorStop(0,'rgba(255,218,137,.7)');glow.addColorStop(1,'rgba(255,191,83,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(p.x,p.y,p.size*4,0,Math.PI*2);ctx.fill();
      }else{
        p.y+=p.speed*.3;p.x+=p.drift*.35+Math.sin(p.phase)*.2;
        ctx.save();ctx.globalAlpha=.35+Math.sin(p.phase)*.2;ctx.fillStyle=theme==='dark'?'#9caec9':theme==='aurora'?'#aafce4':'#c3a9ff';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;ctx.fillRect(p.x,p.y,p.size,p.size);ctx.restore();
      }
      if(p.y>innerHeight+15){p.y=-15;p.x=randomBetween(0,innerWidth);}if(p.y<-20){p.y=innerHeight+10;p.x=randomBetween(0,innerWidth);}if(p.x< -20)p.x=innerWidth+10;if(p.x>innerWidth+20)p.x=-10;
    }
    themeFxFrame=requestAnimationFrame(draw);
  };
  themeFxFrame=requestAnimationFrame(draw);
}
function updateThemeSoundButton(){
  const btn=$('#theme-audio-toggle');if(!btn)return;
  const enabled=appState?.seasonalSound!==false;
  btn.innerHTML=`♫ <small>${enabled?'ON':'OFF'}</small>`;
  btn.classList.toggle('active',enabled);
  btn.title=enabled?`${themeLabel(appState?.theme||'violet-night')} ambience enabled`:'Theme ambience muted';
  btn.setAttribute('aria-pressed',String(enabled));
}
function stopThemeAmbience(fade=true){
  if(!ambienceContext||!ambienceMaster)return;
  try{
    ambienceMaster.gain.cancelScheduledValues(ambienceContext.currentTime);
    ambienceMaster.gain.setTargetAtTime(0,ambienceContext.currentTime,fade?.22:.01);
  }catch{}
  if(ambienceThemeTimer){clearInterval(ambienceThemeTimer);ambienceThemeTimer=null;}
  ambienceThemeOscillators.forEach(node=>{try{node.stop?.();}catch{}try{node.disconnect?.();}catch{}});
  ambienceThemeOscillators=[];ambienceActiveTheme='';
}
const THEME_SOUND_PROFILES={
  winter:{lowpass:780,highpass:105,noise:.155,bed:[110,164],bedWave:'sine',bedGain:.010,interval:6900,accent:'chime'},
  spring:{lowpass:2600,highpass:430,noise:.105,bed:[196,293],bedWave:'sine',bedGain:.007,interval:5100,accent:'birds'},
  summer:{lowpass:1850,highpass:75,noise:.145,bed:[130,196],bedWave:'triangle',bedGain:.009,interval:5900,accent:'waves'},
  autumn:{lowpass:960,highpass:85,noise:.145,bed:[82,123],bedWave:'triangle',bedGain:.010,interval:7600,accent:'wood'},
  sakura:{lowpass:3100,highpass:620,noise:.075,bed:[220,330],bedWave:'sine',bedGain:.006,interval:4800,accent:'bells'},
  aurora:{lowpass:2200,highpass:160,noise:.095,bed:[110,165],bedWave:'sine',bedGain:.010,interval:6200,accent:'shimmer'},
  'violet-night':{lowpass:1250,highpass:100,noise:.095,bed:[110,164],bedWave:'triangle',bedGain:.009,interval:7200,accent:'cosmic'},
  dark:{lowpass:430,highpass:45,noise:.105,bed:[55,82],bedWave:'sine',bedGain:.012,interval:8400,accent:'low-pulse'},
  light:{lowpass:3000,highpass:520,noise:.055,bed:[174,261],bedWave:'sine',bedGain:.006,interval:5600,accent:'soft-bells'}
};
function playThemeAccent(theme){
  if(!ambienceContext||!ambienceMaster||ambienceContext.state!=='running'||appState?.seasonalSound===false)return;
  const ctx=ambienceContext,base=ctx.currentTime+.08,vol=Math.max(0,Math.min(100,Number(appState?.ambienceVolume??35)))/100;
  const profile=THEME_SOUND_PROFILES[theme]||THEME_SOUND_PROFILES['violet-night'];
  const sequences={
    chime:[784,988,1175],birds:[1397,1760,1568],waves:[392,523,659],wood:[294,392,330],
    bells:[880,1175,1397],shimmer:[440,659,988],cosmic:[330,440,659],'low-pulse':[82,110,164],'soft-bells':[659,784,988]
  };
  const notes=sequences[profile.accent]||sequences.cosmic;
  const count=profile.accent==='birds'?2:3;
  for(let i=0;i<count;i++){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
    const when=base+i*(profile.accent==='birds'?.24:.18);
    const hz=notes[i%notes.length]*(.985+Math.random()*.03);
    const duration=profile.accent==='birds'?.27:profile.accent==='low-pulse'?.72:1.15;
    let wave='sine';
    if(profile.accent==='wood'||profile.accent==='waves'||profile.accent==='cosmic')wave='triangle';
    if(profile.accent==='low-pulse')wave='sine';
    osc.type=wave;osc.frequency.setValueAtTime(hz,when);
    if(profile.accent==='birds'){
      osc.frequency.exponentialRampToValueAtTime(hz*1.28,when+.07);
      osc.frequency.exponentialRampToValueAtTime(hz*.92,when+duration);
    }else if(profile.accent==='shimmer'){
      osc.detune.setValueAtTime(-18,when);osc.detune.linearRampToValueAtTime(22,when+duration);
    }else if(profile.accent==='waves'){
      osc.frequency.exponentialRampToValueAtTime(hz*.72,when+duration);
    }else if(profile.accent==='low-pulse'){
      osc.frequency.exponentialRampToValueAtTime(hz*.72,when+duration);
    }
    filter.type='lowpass';filter.frequency.value=profile.accent==='birds'?3200:profile.accent==='low-pulse'?300:profile.accent==='wood'?1200:profile.accent==='chime'||profile.accent==='bells'||profile.accent==='soft-bells'?2800:1900;
    const peak=Math.max(.0001,(profile.accent==='birds'?.014:profile.accent==='low-pulse'?.018:.021)*vol);
    gain.gain.setValueAtTime(.0001,when);gain.gain.exponentialRampToValueAtTime(peak,when+.045);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0001,peak*.38),when+duration*.42);
    gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
    osc.connect(filter);filter.connect(gain);gain.connect(ambienceMaster);
    osc.onended=()=>{try{osc.disconnect();filter.disconnect();gain.disconnect();}catch{}};
    osc.start(when);osc.stop(when+duration+.03);
  }
}
async function startThemeAmbience(theme=appState?.theme||'violet-night'){
  if(!ambienceUnlocked||appState?.seasonalSound===false)return;
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;
  try{
    if(!ambienceContext){
      ambienceContext=new AudioContextClass();
      const ctx=ambienceContext,buffer=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate),data=buffer.getChannelData(0);let brown=0;
      // A loopable soft noise bed; its filter and gain are tuned per theme below.
      for(let i=0;i<data.length;i++){const white=Math.random()*2-1;brown=(brown+.035*white)/1.035;data[i]=brown*2.4;}
      ambienceNoiseSource=ctx.createBufferSource();ambienceNoiseSource.buffer=buffer;ambienceNoiseSource.loop=true;
      ambienceNoiseFilter=ctx.createBiquadFilter();ambienceNoiseFilter.type='lowpass';ambienceNoiseFilter.frequency.value=1400;
      const high=ctx.createBiquadFilter();high.type='highpass';high.frequency.value=100;
      ambienceNoiseGain=ctx.createGain();ambienceNoiseGain.gain.value=0;
      ambienceMaster=ctx.createGain();ambienceMaster.gain.value=0;
      ambienceNoiseSource.connect(ambienceNoiseFilter);ambienceNoiseFilter.connect(high);high.connect(ambienceNoiseGain);ambienceNoiseGain.connect(ambienceMaster);ambienceMaster.connect(ctx.destination);
      ambienceNoiseSource.start();
    }
    await ambienceContext.resume();
    const ctx=ambienceContext,profile=THEME_SOUND_PROFILES[theme]||THEME_SOUND_PROFILES['violet-night'];
    const vol=Math.max(0,Math.min(100,Number(appState?.ambienceVolume??35)))/100;
    if(ambienceActiveTheme!==theme){
      ambienceThemeOscillators.forEach(node=>{try{node.stop?.();}catch{}try{node.disconnect?.();}catch{}});ambienceThemeOscillators=[];
      ambienceActiveTheme=theme;
      if(ambienceNoiseFilter){ambienceNoiseFilter.frequency.setTargetAtTime(profile.lowpass,ctx.currentTime,.55);}
      if(ambienceNoiseGain){ambienceNoiseGain.gain.setTargetAtTime(profile.noise,ctx.currentTime,.7);}
      if(ambienceThemeTimer){clearInterval(ambienceThemeTimer);ambienceThemeTimer=null;}
      ambienceMaster.gain.setTargetAtTime(vol,ctx.currentTime,.65);
      // Each theme has its own harmonic bed and a distinct repeating sound accent.
      profile.bed.forEach((hz,index)=>{
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type=profile.bedWave;osc.frequency.value=hz;
        gain.gain.value=profile.bedGain*(index===0?1:.58)*vol;
        osc.connect(gain);gain.connect(ambienceMaster);osc.start();ambienceThemeOscillators.push(osc,gain);
      });
      if(theme==='summer'||theme==='spring'||theme==='autumn'){
        const lfo=ctx.createOscillator(),lfoGain=ctx.createGain();lfo.type='sine';lfo.frequency.value=theme==='summer'?.11:theme==='spring'?.07:.045;
        lfoGain.gain.value=theme==='summer'?.018:theme==='spring'?.010:.012;
        lfo.connect(lfoGain);lfoGain.connect(ambienceNoiseGain.gain);lfo.start();ambienceThemeOscillators.push(lfo,lfoGain);
      }
      // Play once shortly after switching, then repeat at a relaxed interval.
      setTimeout(()=>{if(ambienceActiveTheme===theme)playThemeAccent(theme);},450);
      ambienceThemeTimer=setInterval(()=>playThemeAccent(ambienceActiveTheme),profile.interval);
    }else{
      ambienceMaster.gain.setTargetAtTime(vol,ctx.currentTime,.2);
      profile.bedGain && ambienceThemeOscillators.forEach((node,index)=>{if(node?.gain&&typeof node.gain.value==='number')node.gain.setTargetAtTime(profile.bedGain*(index%2===0?1:.58)*vol,ctx.currentTime,.2);});
    }
  }catch(error){console.warn('Theme ambience is unavailable:',error);}
}
function updateAmbienceVolume(value){
  if(!ambienceContext||!ambienceMaster)return;
  const volume=Math.max(0,Math.min(100,Number(value)||0))/100;
  ambienceMaster.gain.setTargetAtTime(appState?.seasonalSound===false?0:volume,ambienceContext.currentTime,.12);
}
function toggleSeasonalSound(){
  const enabled=appState?.seasonalSound===false;
  appState={...appState,seasonalSound:enabled};
  if(enabled){ambienceUnlocked=true;startThemeAmbience(appState?.theme);}else stopThemeAmbience();
  save({seasonalSound:enabled}).then(()=>{updateThemeSoundButton();notify(`Theme ambience ${enabled?'enabled':'muted'}.`);}).catch(e=>notify(e.message||String(e)));
}

function notify(message) {
  const t=$('#toast'); t.textContent=String(message); t.classList.add('show');
  clearTimeout(notify.timer); notify.timer=setTimeout(()=>t.classList.remove('show'),3000);
}
function activeAccount(){return appState?.accounts?.find(a=>a.id===appState.activeAccountId)||null;}
function applyTheme(){
  const theme=appState?.theme||'violet-night';
  document.body.className=`theme-${theme}`;
  document.documentElement.style.setProperty('--ui-brightness',String(Math.max(.6,Math.min(1.3,Number(appState?.brightness||100)/100))));
  document.documentElement.style.setProperty('--ui-saturation',String(Math.max(.4,Math.min(1.8,Number(appState?.saturation??110)/100))));
  startThemeEffects(theme);
  startCursorEffects();
  if(ambienceUnlocked&&appState?.seasonalSound!==false)startThemeAmbience(theme);
  updateThemeSoundButton();
}

function fallbackHeadVariant(account){
  const model=account?.model||appState?.defaultSkinModel||'steve';
  return model==='alex'?'alex':'steve';
}
function accountHeadMarkup(account, size='normal'){
  const variant=fallbackHeadVariant(account);
  const skinId=appState?.activeSkinId&&appState?.skins?.some(s=>s.id===appState.activeSkinId)?appState.activeSkinId:'';
  return `<div class="account-head ${size==='large'?'account-head-large':''}" data-head-preview data-head-variant="${variant}" ${skinId?`data-head-skin="${esc(skinId)}"`:''}><canvas class="head-canvas" width="64" height="64" aria-label="${variant==='alex'?'Alex':'Steve'} Minecraft player head"></canvas><span class="head-loading" aria-hidden="true"></span></div>`;
}
async function hydrateAccountHeads(){
  const nodes=$$('[data-head-preview]');
  for(const node of nodes){
    const canvas=$('canvas',node); if(!canvas)continue;
    const skinId=node.dataset.headSkin||'';
    const variant=node.dataset.headVariant==='alex'?'alex':'steve';
    const cacheKey=skinId?`skin:${skinId}`:`default:${variant}`;
    let src=headPreviewCache.get(cacheKey);
    if(!src){
      try{src=skinId?await window.telly.getSkinPreview(skinId):await window.telly.getDefaultSkin(variant);if(src)headPreviewCache.set(cacheKey,src);}
      catch{continue;}
    }
    if(!src||!canvas.isConnected)continue;
    const img=new Image();
    img.onload=()=>{
      if(!canvas.isConnected)return;
      const ctx=canvas.getContext('2d');ctx.clearRect(0,0,64,64);ctx.imageSmoothingEnabled=false;
      // Java skin UV: front face of the base head, then the transparent hat/outer layer.
      ctx.drawImage(img,8,8,8,8,0,0,64,64);
      if(img.naturalWidth>=64&&img.naturalHeight>=64)ctx.drawImage(img,40,8,8,8,0,0,64,64);
      canvas.classList.add('ready');node.classList.add('head-loaded');
    };
    img.src=src;
  }
}
async function loadSkinViewer(){
  const canvas=$('#skin-viewer');if(!canvas)return;
  const seq=++skinLoadSequence;
  try{
    if(!window.skinview3d?.SkinViewer)throw new Error('3D skin viewer is not installed yet. Run INSTALL-DEPENDENCIES.cmd.');
    const skinId=previewSkinId&&appState.skins.some(s=>s.id===previewSkinId)?previewSkinId:'';
    const account=activeAccount();
    const variant=fallbackHeadVariant(account);
    const src=skinId?await window.telly.getSkinPreview(skinId):await window.telly.getDefaultSkin(variant);
    if(seq!==skinLoadSequence||!canvas.isConnected)return;
    if(canvas._tellyResizeObserver){try{canvas._tellyResizeObserver.disconnect();}catch{}canvas._tellyResizeObserver=null;}
    if(skinViewer){try{skinViewer.dispose?.();}catch{}skinViewer=null;}
    const width=Math.max(300,Math.floor(canvas.parentElement.clientWidth||380));
    skinViewer=new window.skinview3d.SkinViewer({canvas,width,height:500,fov:48,zoom:0.72,enableControls:true,model:'auto-detect'});
    await skinViewer.loadSkin(src);
    if(seq!==skinLoadSequence||!canvas.isConnected)return;
    skinViewer.background=0x171421;
    skinViewer.fov=48;
    skinViewer.zoom=0.72; // extra framing margin keeps the whole player visible
    skinViewer.autoRotate=false;
    skinViewer.animation=skinWalkActive?new window.skinview3d.WalkingAnimation():null;
    if(skinWalkActive&&skinViewer.animation)skinViewer.animation.speed=1.2;
    skinViewer.globalLight.intensity=2.2;
    skinViewer.cameraLight.intensity=0.7;
    const skinObject=skinViewer.playerObject?.skin;
    if(skinObject?.setInnerLayerVisible)skinObject.setInnerLayerVisible(true);
    if(skinObject?.setOuterLayerVisible)skinObject.setOuterLayerVisible(true);
    // Explicitly enable both UV layers for all six parts, including head hat and clothing overlays.
    for(const partName of ['head','body','rightArm','leftArm','rightLeg','leftLeg']){
      const part=skinObject?.[partName];
      if(part?.innerLayer)part.innerLayer.visible=true;
      if(part?.outerLayer)part.outerLayer.visible=true;
    }
    // skinview3d 3.x initializes OrbitControls on the viewer by default.
    const controls=skinViewer.controls;
    if(controls){controls.enableRotate=true;controls.enableZoom=true;controls.enablePan=false;}
    const resize=()=>{if(!canvas.isConnected||!skinViewer)return;const w=Math.max(300,Math.floor(canvas.parentElement.clientWidth||380));skinViewer.width=w;skinViewer.height=500;};
    const ro=window.ResizeObserver?new ResizeObserver(resize):null;
    if(ro){ro.observe(canvas.parentElement);canvas._tellyResizeObserver=ro;}
  }catch(error){const hint=$('#skin-viewer-error');if(hint)hint.textContent=error.message||'Could not load the 3D preview.';}
}

function setNav(){
  const titles={home:'Home',versions:'Versions',servers:'Servers',accounts:'Accounts',skins:'Skins',cosmetics:'Cosmetics',resources:'Resource Packs',profiles:'Profiles',performance:'FPS Boost',console:'Console',studio:'Record & Stream',shop:'Shop',settings:'Settings',about:'About TELLY'};
  const pageName=$('#page-name');if(pageName)pageName.textContent=titles[currentPage]||'Home';
  $$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===currentPage));
  const a=activeAccount(),mini=$('#account-mini');
  if(mini)mini.innerHTML=a?`${accountHeadMarkup(a)}<div class="grow"><b>${esc(a.name)}</b><small>${a.type==='offline'?'TELLY Account · Offline':'Microsoft Account'}</small></div><button type="button" class="open-accounts" data-page="accounts" aria-label="Manage account">⌄</button>`:`${accountHeadMarkup(null)}<div class="grow"><b>No account selected</b><small>Add a TELLY account to play</small></div><button type="button" class="open-accounts" data-page="accounts" aria-label="Add account">+</button>`;
  applyTheme();
  hydrateAccountHeads();
}
function heading(tag,title,subtitle){return `<div class="eyebrow">${tag}</div><h1 class="page-title">${title}</h1><p class="subtitle">${subtitle}</p>`;}
function card(title,body,extra=''){return `<section class="card ${extra}"><h3>${title}</h3>${body}</section>`;}
function empty(title,desc){return `<div class="empty"><b>${title}</b><br>${desc}</div>`;}
async function save(patch){appState=await window.telly.patchState(patch);setNav();}
async function go(page){currentPage=page;setNav();await render();}
function formatNumber(n){return Number(n||0).toLocaleString();}
function themeLabel(id){return ({'violet-night':'Violet Night',spring:'Spring',summer:'Summer',autumn:'Autumn',winter:'Winter',light:'Light',dark:'Dark',aurora:'Aurora',sakura:'Cherry Blossom'})[id]||id;}

async function render(){
  if(!appState)appState=await window.telly.getState();
  setNav();
  const routes={home:renderHome,versions:renderVersions,servers:renderServers,accounts:renderAccounts,skins:renderSkins,cosmetics:renderCosmetics,resources:renderResources,profiles:renderProfiles,performance:renderPerformance,console:renderConsole,studio:renderStudio,shop:renderShop,settings:renderSettings,about:renderAbout};
  await (routes[currentPage]||renderHome)();
  applyInterfaceLanguage();
  area.classList.remove('page-enter');void area.offsetWidth;area.classList.add('page-enter');
}

function renderHome(){
  const account=activeAccount();
  const selected=appState.selectedVersion||'';
  const selectedModeLabel=appState.versionType==='telly'&&TELLY_LEGACY_SERVER_VERSIONS.has(selected)?'TELLY LEGACY SERVER MODE · 1.21.1 RUNTIME':(appState.versionType==='telly'?'TELLY EDITION':(appState.versionType||'Release').toUpperCase());
  const canLaunch=!!account&&!!selected&&appState.versionType!=='old_alpha';
  const server=appState.servers?.find(s=>s.isDefault)||appState.servers?.[0]||{name:'TellyCraft',address:'play.telycraft.ir'};
  area.innerHTML=`<div class="home-page">
    <div class="home-welcome-row">
      <div class="home-brand-intro"><div class="home-brand-emblem" data-tilt aria-label="TELLY voxel emblem"><div class="voxel-emblem"><svg viewBox="0 0 120 120" role="img" aria-label="A cyan and violet isometric Minecraft-style crystal"><defs><linearGradient id="cubeTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#54e8ff"/><stop offset=".52" stop-color="#26364a"/><stop offset="1" stop-color="#a85cff"/></linearGradient><linearGradient id="cubeLeft" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#25d9f5"/><stop offset="1" stop-color="#126b9b"/></linearGradient><linearGradient id="cubeRight" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8d49f3"/><stop offset="1" stop-color="#31244f"/></linearGradient><linearGradient id="crystalCore" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#d8fbff"/><stop offset=".45" stop-color="#4bdcf3"/><stop offset="1" stop-color="#8552f0"/></linearGradient></defs><g class="voxel-float"><path d="M60 14 98 36 60 58 22 36Z" fill="url(#cubeTop)" stroke="#c5f8ff" stroke-opacity=".42" stroke-width="1.4"/><path d="M22 36 60 58 60 103 22 81Z" fill="url(#cubeLeft)" stroke="#64eaff" stroke-opacity=".5" stroke-width="1.3"/><path d="M98 36 60 58 60 103 98 81Z" fill="url(#cubeRight)" stroke="#d2a5ff" stroke-opacity=".48" stroke-width="1.3"/><path d="M60 30 80 41.5 60 53 40 41.5Z" fill="#101723" stroke="#d4faff" stroke-opacity=".52"/><path d="M40 42 60 53.5 60 83 40 71.5Z" fill="#142b3b"/><path d="M80 42 60 53.5 60 83 80 71.5Z" fill="#211b36"/><path d="M60 53 69 58.2 60 82 51 58.2Z" fill="url(#crystalCore)" opacity=".94"/><path d="M60 14V57M22 36l38 22 38-22M22 81l38 22 38-22" fill="none" stroke="#e4fbff" stroke-opacity=".22" stroke-width="1"/></g><g class="voxel-particles"><path d="M10 27h9v9h-9z" fill="#26d8f4"/><path d="M103 20h7v7h-7z" fill="#a954ff"/><path d="M105 88h8v8h-8z" fill="#a954ff"/><path d="M12 91h6v6h-6z" fill="#27d7f3"/></g><path class="voxel-sweep" d="M22 36 60 58 98 36" fill="none" stroke="#ecfbff" stroke-width="1.4" stroke-linecap="round"/></svg></div></div><div><div class="eyebrow">TELLY CLIENT <span class="build-chip">1.0.9 · LAUNCHER</span></div><h1 class="home-welcome-title">${t('Welcome to your client!')}</h1><p class="subtitle">${t('Welcome back')}${account?`, ${esc(account.name)}`:''} · ${t('Your Minecraft setup is ready.')}</p></div></div>
      <button type="button" class="home-profile-button" data-page="accounts">${accountHeadMarkup(account,'large')}<span><b>${account?esc(account.name):'Choose account'}</b><small>${account?(account.type==='offline'?'TELLY Offline':'Microsoft'):'No active account'}</small></span><i>⌄</i></button>
    </div>
    <div class="home-wallpaper" data-tilt role="img" aria-label="A quiet blocky Minecraft landscape at sunset"></div>
    <div class="home-dashboard-grid">
      <section class="home-launch-panel">
        <div class="home-panel-heading"><div><span class="home-label">READY TO PLAY</span><h2>Java Edition</h2></div><span class="ready-pill"><i></i> Launcher ready</span></div>
        <div class="home-version-row"><div class="version-cube version-cube-telly"><img src="assets/telly-mark.png" alt="TellyCraft"></div><div class="home-version-copy"><small>SELECTED VERSION</small><b>${esc(selected||'No version selected')}</b><span>${esc(selectedModeLabel)}</span></div><button type="button" class="btn btn-secondary" data-page="versions">${selected?'Change':'Choose version'}</button></div>
        <div class="home-launch-footer"><div class="home-launch-facts"><span>${account?`Signed in as <b>${esc(account.name)}</b>`:'Add an account before launching'}</span><span>Memory allocation <b>${Number(appState.memoryMax)||4} GB</b></span></div><button type="button" class="btn btn-primary home-launch-button" data-action="launch-home" ${canLaunch&&!gameLaunchPending&&!gameHasLaunched?'':'disabled'}>${gameHasLaunched?'✓  LAUNCHED':gameLaunchPending?'LAUNCHING…':'▶  LAUNCH MINECRAFT'}</button></div>
        ${!canLaunch?`<p class="home-hint">${!account?'Add or select an account to continue.':!selected?'Choose a version first.':'Select another available version.'}</p>`:''}
        ${appState.versionType==='telly'&&TELLY_LEGACY_SERVER_VERSIONS.has(selected)?'<p class="home-hint">This starts Minecraft 1.21.1 with the full TELLY HUD. After launch, open Multiplayer → ViaFabricPlus and select protocol 1.8.9 for your old server.</p>':''}
        ${appState.versionType==='telly'&&selected&&!TELLY_FULL_CLIENT_VERSIONS.has(selected)&&!TELLY_LEGACY_SERVER_VERSIONS.has(selected)?'<p class="home-hint">This saved TELLY selection has no matching client profile. Choose TELLY 1.21.1 or TELLY 1.8.9 Server Mode.</p>':''}
      </section>
      <section class="home-server-panel">
        <div class="home-server-image" data-tilt></div>
        <div class="home-server-content"><div class="home-server-top"><span class="home-label">FEATURED SERVER</span><span class="ready-pill"><i></i> Java</span></div><h3>${esc(server.name||'TellyCraft')}</h3><div class="home-server-address">${esc(server.address||'play.telycraft.ir')}</div><div class="home-server-actions"><button type="button" class="btn btn-secondary" data-action="copy-server" data-address="${esc(server.address||'play.telycraft.ir')}">Copy IP</button><button type="button" class="text-link" data-page="servers">Manage servers →</button></div></div>
      </section>
    </div>
    <div class="home-status-panel"><div class="home-status-top"><div><span class="home-label">GAME STATUS</span><b id="game-status">${gameHasLaunched?'Launched':gameLaunchPending?'Launching':'Ready · No game process running'}</b></div><span class="home-memory">TELLY ${esc(window.tellyBuild||'CLIENT')}</span></div><div class="download-monitor" id="download-monitor"><div class="download-monitor-top"><b id="download-label">Download monitor · waiting</b><strong id="download-percent">0%</strong></div><div class="download-monitor-track"><div id="download-monitor-fill"></div></div><div class="download-monitor-stats"><span id="download-amount">Downloaded: 0 MB / Unknown size</span><span id="download-speed">Speed: 0 KB/s</span><span id="download-eta">Time left: calculating…</span><span id="download-file">No active file</span></div></div><details class="home-log"><summary>Launcher activity</summary><div class="console" id="game-console">TELLY is ready. Choose a version and launch from this page.</div></details></div>
  </div>`;
  hydrateAccountHeads();
}

function bundledVersionCatalog(){
  // Offline fallback only. Online refresh uses Mojang's complete official manifest.
  // All entries below are stable releases (no snapshots, pre-releases, alpha or beta).
  const releases=[
    ['26.4','2026-12-08'],['26.3','2026-09-15'],['26.2','2026-06-16'],['26.1.2','2026-04-09'],['26.1.1','2026-04-01'],['26.1','2026-03-24'],
    ['1.21.11','2025-12-09'],['1.21.10','2025-10-07'],['1.21.9','2025-09-30'],['1.21.8','2025-07-17'],['1.21.7','2025-06-30'],['1.21.6','2025-05-27'],['1.21.5','2025-03-25'],['1.21.4','2024-12-03'],['1.21.3','2024-10-23'],['1.21.2','2024-10-22'],['1.21.1','2024-08-08'],['1.21','2024-06-13'],
    ['1.20.6','2024-04-29'],['1.20.5','2024-04-23'],['1.20.4','2023-12-07'],['1.20.3','2023-12-05'],['1.20.2','2023-09-21'],['1.20.1','2023-06-12'],['1.20','2023-06-07'],
    ['1.19.4','2023-03-14'],['1.19.3','2022-12-07'],['1.19.2','2022-08-05'],['1.19.1','2022-07-27'],['1.19','2022-06-07'],['1.18.2','2022-02-28'],['1.18.1','2021-12-10'],['1.18','2021-11-30'],
    ['1.17.1','2021-07-06'],['1.17','2021-06-08'],['1.16.5','2021-01-15'],['1.16.4','2020-11-02'],['1.16.3','2020-09-10'],['1.16.2','2020-08-11'],['1.16.1','2020-06-24'],['1.16','2020-06-23'],
    ['1.15.2','2020-01-21'],['1.15.1','2019-12-17'],['1.15','2019-12-10'],['1.14.4','2019-07-19'],['1.14.3','2019-06-24'],['1.14.2','2019-05-27'],['1.14.1','2019-05-13'],['1.14','2019-04-23'],
    ['1.13.2','2018-10-22'],['1.13.1','2018-08-22'],['1.13','2018-07-18'],['1.12.2','2017-09-18'],['1.12.1','2017-08-03'],['1.12','2017-06-07'],['1.11.2','2017-01-18'],['1.11.1','2016-12-20'],['1.11','2016-11-14'],
    ['1.10.2','2016-06-23'],['1.10.1','2016-06-22'],['1.10','2016-06-08'],['1.9.4','2016-05-10'],['1.9.3','2016-05-10'],['1.9.2','2016-03-30'],['1.9.1','2016-03-30'],['1.9','2016-02-29'],
    ['1.8.9','2015-12-09'],['1.8.8','2015-09-02'],['1.8.7','2015-06-05'],['1.8.6','2015-05-25'],['1.8.5','2015-05-22'],['1.8.4','2015-04-17'],['1.8.3','2015-02-20'],['1.8.2','2015-02-19'],['1.8.1','2014-11-24'],['1.8','2014-09-02']
  ].map(([id,date])=>({id,type:'release',releaseTime:`${date}T00:00:00+00:00`}));
  return releases;
}
function isSupportedStableRelease(version){
  if(!version || version.type!=='release' || !/^\d+(?:\.\d+){1,2}$/.test(String(version.id)))return false;
  return compareMinecraftVersions(version.id,'1.8')>=0;
}
async function ensureVersions(force=false){
  // Always render a usable built-in catalogue immediately; never leave the page on an endless spinner.
  if(!versionCache.length){versionCache=bundledVersionCatalog();versionSource='bundled';}
  if(currentPage==='versions'){if(versionCategory==='telly')renderTellyVersionGroups();else renderVersionGroups();}
  if(versionLoadPromise&&!force)return versionLoadPromise;
  if(versionSource==='official'&&!force)return;
  versionLoadPromise=(async()=>{
    const status=$('#version-status');if(status)status.textContent='Refreshing the official Minecraft version list…';
    try{
      const received=await window.telly.listVersions();
      if(!Array.isArray(received)||received.length<5)throw new Error('The official version manifest returned an empty list.');
      versionCache=received.filter(isSupportedStableRelease);if(!versionCache.length)throw new Error('No stable Minecraft releases from 1.8 onward were found.');versionSource='official';
    }catch(error){
      versionSource='bundled';
      if(status)status.textContent=`Using the built-in version list. Online refresh failed: ${error.message}`;
    }finally{versionLoadPromise=null;}
    const selectedIsTellyVersion=TELLY_FULL_CLIENT_VERSIONS.has(appState.selectedVersion)||TELLY_LEGACY_SERVER_VERSIONS.has(appState.selectedVersion);
    const selectedIsSupportedRelease=versionCache.some(v=>v.id===appState.selectedVersion&&isSupportedStableRelease(v));
    if(!appState.selectedVersion || !selectedIsSupportedRelease || (appState.versionType==='telly'&&!selectedIsTellyVersion)){
      const preferred=versionCache.find(v=>v.id==='1.21.1')||versionCache.slice().sort((a,b)=>compareMinecraftVersions(b.id,a.id))[0];
      if(preferred)await save({selectedVersion:preferred.id,versionType:preferred.id==='1.21.1'?'telly':'release',modLoader:preferred.id==='1.21.1'?'fabric':'vanilla'});
    }
    if(currentPage==='versions'){if(versionCategory==='telly')renderTellyVersionGroups();else renderVersionGroups();}
    if(currentPage==='home')renderHome();
  })();
  return versionLoadPromise;
}

function versionArt(group,type){
  const key=String(group||'');
  let fallback=VERSION_FALLBACK_ART[key]||VERSION_ART.beta;
  if(type==='old_alpha'||key==='Alpha')fallback=VERSION_ART.alpha;
  else if(type==='old_beta'||key==='Beta')fallback=VERSION_ART.beta;
  else if(/^20\d{2}$/.test(key)){const year=Number(key);fallback=year>=2022?VERSION_ART.modern:year>=2021?VERSION_ART.mountains:year>=2019?VERSION_ART.mid:VERSION_ART.beta;}
  return {image:VERSION_ONLINE_ART[key]||null,fallback};
}
function compareMinecraftVersions(a,b){
  const pa=String(a).split(/[.-]/).map(x=>/^\d+$/.test(x)?Number(x):x),pb=String(b).split(/[.-]/).map(x=>/^\d+$/.test(x)?Number(x):x);
  for(let i=0;i<Math.max(pa.length,pb.length);i++){const x=pa[i]??0,y=pb[i]??0;if(x===y)continue;if(typeof x==='number'&&typeof y==='number')return x-y;return String(x).localeCompare(String(y),undefined,{numeric:true});}return 0;
}
function renderTellyVersionGroups(){
  const list=$('#version-groups');if(!list)return;
  const query=versionSearch.trim().toLowerCase();
  const rows=versionCache.filter(isSupportedStableRelease).filter(v=>!query||v.id.toLowerCase().includes(query));
  if(!rows.length){list.innerHTML=empty('No stable releases found',"Refresh Mojang's official release manifest and try again.");return;}
  const sections=[];
  const groupBy=(items,keyFn)=>{const groups=new Map();for(const v of items){const key=keyFn(v);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(v);}return [...groups.entries()];};
  const renderGroup=(key,label,items)=>{
    const id=`telly-release-${key}`;const expanded=expandedVersionGroup===id;const art=versionArt(key,'release');
    const sorted=[...items].sort((a,b)=>compareMinecraftVersions(b.id,a.id));
    return `<section class="version-group ${expanded?'expanded':''}"><button class="version-group-cover" data-toggle-telly-group="release-${esc(key)}" style="background-image:linear-gradient(0deg,rgba(10,11,16,.91),rgba(10,11,16,.05) 80%),url('${art.image||art.fallback}'),url('${art.fallback}')"><span class="version-group-info"><b>${esc(label)}</b><small>${sorted.length} stable release(s)</small></span><span class="version-group-action">${expanded?'Close':'View versions'}　⌄</span></button>${expanded?`<div class="version-patches">${sorted.map(v=>{
      const full=TELLY_FULL_CLIENT_VERSIONS.has(v.id);const legacyBridge=TELLY_LEGACY_SERVER_VERSIONS.has(v.id);
      const detail=full?'Full TELLY PvP core · HUD + combat modules':legacyBridge?'TELLY legacy server profile · 1.21.1 runtime + 1.8.9 protocol bridge':'Stable Minecraft release · native TELLY core is not yet built for this version';
      const selected=appState.selectedVersion===v.id&&((full||legacyBridge)?appState.versionType==='telly':appState.versionType==='release');
      const label=full?'Select TELLY Core':legacyBridge?'Select 1.8.9 Server Mode':'Use stable Minecraft';
      return `<div class="patch-row ${selected?'selected':''}"><div><b>${esc(v.id)}</b><small>Release · ${esc(detail)} · ${esc((v.releaseTime||'').slice(0,10))}</small></div>${selected?`<span class="badge green">${full?'TELLY Core selected':legacyBridge?'Legacy server mode selected':'Selected'}</span>`:`<button class="btn btn-secondary" data-action="select-telly-version" data-version="${esc(v.id)}" data-version-type="release">${label}</button>`}</div>`;
    }).join('')}</div>`:''}</section>`;
  };
  for(const [key,items] of groupBy(rows,v=>{const m=v.id.match(/^(\d+\.\d+)/);return m?m[1]:v.id.split('.').slice(0,2).join('.');}).sort((a,b)=>compareMinecraftVersions(a[0],b[0])))
    sections.push(renderGroup(key,`Minecraft ${key} · Stable Releases`,items));
  list.innerHTML=sections.join('');
  const fullCount=rows.filter(v=>TELLY_FULL_CLIENT_VERSIONS.has(v.id)).length;
  $('#version-status').textContent=`${formatNumber(rows.length)} stable releases from 1.8 onward · ${versionSource==='official'?'Official Mojang manifest':'Offline fallback catalogue'} · Full native TELLY core currently built for 1.21.1 only.`;
}
function versionGroupData(){
  let arr=versionCache.filter(isSupportedStableRelease);
  if(versionSearch.trim())arr=arr.filter(v=>v.id.toLowerCase().includes(versionSearch.trim().toLowerCase()));
  const groups=new Map();
  for(const v of arr){const match=v.id.match(/^(\d+\.\d+)/);const key=match?match[1]:v.id;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(v);}
  return [...groups.entries()].map(([key,versions])=>({key,versions:[...versions].sort((a,b)=>compareMinecraftVersions(b.id,a.id))})).sort((a,b)=>compareMinecraftVersions(a.key,b.key));
}
function renderVersionGroups(){
  const list=$('#version-groups');if(!list)return;
  const groups=versionGroupData();const selected=appState.selectedVersion;
  if(!groups.length){list.innerHTML=empty('No stable releases found','Try another version number or refresh the official list.');return;}
  list.innerHTML=groups.map(({key,versions})=>{
    const expanded=expandedVersionGroup===key;const art=versionArt(key,'release');const current=versions.some(v=>v.id===selected);
    return `<section class="version-group ${expanded?'expanded':''}"><button class="version-group-cover" data-tilt data-toggle-version-group="${esc(key)}" style="background-image:linear-gradient(0deg,rgba(10,11,16,.91),rgba(10,11,16,.05) 80%),url('${art.image||art.fallback}'),url('${art.fallback}')"><span class="version-group-info"><b>${esc(key)}</b><small>${versions.length} stable releases</small></span><span class="version-group-action">${expanded?'Close':'View versions'}　⌄</span>${current?'<span class="version-selected-flag">Selected</span>':''}</button>${expanded?`<div class="version-patches">${versions.map(v=>`<div class="patch-row ${selected===v.id?'selected':''}"><div><b>${esc(v.id)}</b><small>Release · ${esc((v.releaseTime||'').slice(0,10))}</small></div>${selected===v.id?'<span class="badge green">Selected</span>':`<button class="btn btn-secondary" data-action="select-version" data-version="${esc(v.id)}" data-type="release">Select</button>`}</div>`).join('')}</div>`:''}</section>`;
  }).join('');
  const count=groups.reduce((n,g)=>n+g.versions.length,0);
  $('#version-status').textContent=`${formatNumber(count)} stable releases available · ${versionSource==='official'?'Official Mojang manifest':'Offline fallback catalogue'}`;
}
function renderVersions(){
  area.innerHTML=`${heading('MINECRAFT LIBRARY','Choose a version','Only official stable Java releases from 1.8 onward are shown. Snapshots, pre-releases, Alpha and Beta are excluded.')}
    <div class="version-toolbar"><div class="tabs"><button type="button" class="tab ${versionCategory==='telly'?'active':''}" data-version-category="telly">TELLY</button><button type="button" class="tab ${versionCategory==='release'?'active':''}" data-version-category="release">All stable releases</button></div><div class="version-tools"><div class="selected-version-pill">Selected: <b id="selected-version-name">${esc(appState.selectedVersion||'None')}</b></div><button type="button" class="btn btn-secondary" data-action="reload-versions">↻ Refresh list</button></div></div>
    <div class="grid2" style="margin:14px 0"><div class="field"><label>SEARCH VERSIONS</label><input id="version-search" class="input" placeholder="Search 1.21.1 or 1.20.4…" value="${esc(versionSearch)}"></div><div class="field"><label>MOD LOADER FOR SELECTED RELEASE</label><select id="mod-loader-select" class="select" ${versionCategory==='telly'?'disabled':''}><option value="vanilla" ${versionCategory!=='telly'&&(appState.modLoader||'vanilla')==='vanilla'?'selected':''}>Vanilla (no loader)</option><option value="fabric" ${versionCategory==='telly'||appState.modLoader==='fabric'?'selected':''}>Fabric${versionCategory==='telly'?' (required by TELLY)':''}</option><option value="forge" ${versionCategory!=='telly'&&appState.modLoader==='forge'?'selected':''}>Forge</option><option value="neoforge" ${versionCategory!=='telly'&&appState.modLoader==='neoforge'?'selected':''}>NeoForge</option><option value="quilt" ${versionCategory!=='telly'&&appState.modLoader==='quilt'?'selected':''}>Quilt</option></select><small>${versionCategory==='telly'?'The full native TELLY in-game core is currently built for Minecraft 1.21.1 only. Other stable versions launch as their selected vanilla/loader profile until their own compatible core is built.':'Loader files are installed automatically on the first launch of the selected stable Minecraft release.'}</small></div></div>
    <div id="version-status" class="muted">Preparing version catalogue…</div>
    <div id="version-groups" class="version-groups">${empty('Preparing versions','The version catalogue will appear here shortly.')}</div>
    <div class="section-head" style="margin-top:24px"><h3>Installed Minecraft versions</h3><button type="button" class="btn btn-secondary" data-action="refresh-installed-versions">↻ Refresh</button></div><div id="installed-versions-list">${empty('Checking local game files…','Reading TELLY version storage.')}</div>`;
  if(versionCache.length){if(versionCategory==='telly')renderTellyVersionGroups();else renderVersionGroups();}
  renderInstalledVersions();
  ensureVersions();
}

function renderServers(){
  area.innerHTML=`${heading('MULTIPLAYER','Server library','Add Minecraft Java servers, check the live ping and copy an address in one click.')}
    <div class="card server-add"><div class="form-grid"><div class="field"><label>SERVER NAME · OPTIONAL</label><input id="server-name" class="input" placeholder="My Minecraft Server"><small id="server-name-error" class="error-text"></small></div><div class="field"><label>SERVER ADDRESS</label><input id="server-address" class="input" placeholder="play.example.net"></div></div><button class="btn btn-primary" data-action="add-server">＋ Add server</button></div>
    <div class="section-head"><h3>Saved servers</h3><span class="muted">${appState.servers.length} entries</span></div><div class="server-grid">${appState.servers.map(s=>`<article class="server-card" data-server-card="${esc(s.id)}"><div class="server-icon-row"><img class="server-icon" data-server-favicon="${esc(s.id)}" src="assets/default-server-icon.svg" alt="${esc(s.name)} server icon"><div class="server-icon-copy"><span class="server-top"><b>${esc(s.name)}</b>${s.isDefault?'<span class="badge">DEFAULT</span>':''}</span><div class="server-address">${esc(s.address)}</div><div class="server-status" id="server-status-${esc(s.id)}">Checking ping…</div></div></div><div class="server-actions"><button class="btn btn-secondary" data-action="copy-server" data-address="${esc(s.address)}">Copy IP</button><button class="btn btn-ghost" data-action="ping-server" data-id="${esc(s.id)}">Refresh ping</button>${s.isDefault?'':`<button class="btn btn-danger" data-action="remove-server" data-id="${esc(s.id)}">Remove</button>`}</div></article>`).join('')||empty('No servers yet','Add an address above to save a server.')}</div>`;
  appState.servers.forEach(s=>pingServerCard(s));
}
async function pingServerCard(server){
  const target=$(`#server-status-${CSS.escape(server.id)}`);if(!target)return;
  target.textContent='Checking server status…';
  try{
    const result=await window.telly.pingServer(server.address);
    if(!$('#server-status-'+CSS.escape(server.id)))return;
    if(result.online){target.textContent=`Online · Ping ${Number.isFinite(result.latencyMs)?result.latencyMs+' ms':'available'} · ${result.players?.online??'?'} / ${result.players?.max??'?'} players · ${result.version||'Java server'}`;target.classList.add('online');if(result.favicon){const img=$(`[data-server-favicon="${CSS.escape(server.id)}"]`);if(img){img.src=result.favicon;img.classList.add('real-favicon');}}}
    else {target.textContent=`Offline · No ping response · ${result.error||'Server unavailable'}`;target.classList.remove('online');}
  }catch(e){target.textContent='Status check failed';}
}

function renderAccounts(){
  const current=activeAccount();
  const cosmeticProfile=appState.tellyProfile||{name:'Telly Player',level:1,xp:0,cosmetics:[]};
  area.innerHTML=`${heading('IDENTITY','Accounts','Minecraft login and your TELLY cosmetic identity are separate profiles.')}
    <div class="card telly-cosmetic-profile"><div class="eyebrow">TELLY COSMETIC PROFILE · LOCAL PREVIEW</div><h3>${esc(cosmeticProfile.name||'Telly Player')}</h3><p class="muted">This identity is separate from Microsoft and Offline Minecraft accounts. It is reserved for TELLY levels and cosmetics; online account sync requires the TELLY account service to be deployed.</p><div class="row"><span class="muted">Level</span><b>${Number(cosmeticProfile.level)||1}</b><span class="muted">XP</span><b>${Number(cosmeticProfile.xp)||0}</b><span class="muted">Cosmetics</span><b>${(cosmeticProfile.cosmetics||[]).length}</b></div><div class="form-grid"><div class="field"><label>TELLY DISPLAY NAME</label><input id="telly-profile-name" class="input" maxlength="24" value="${esc(cosmeticProfile.name||'Telly Player')}"></div><div class="field" style="justify-content:end"><button class="btn btn-secondary" data-action="save-telly-profile">Save cosmetic profile name</button></div></div></div>
    <div class="grid2 account-cards"><div class="card"><div class="eyebrow">OFFLINE / CRACKED LOGIN</div><h3>Use a local Minecraft player name</h3><p class="muted">Creates a local Minecraft offline identity and UUID. It does not create a TELLY cosmetic account.</p><div class="field"><label>PLAYER NAME</label><input id="offline-username" class="input" maxlength="16" placeholder="3–16 English letters, numbers or _"></div><button class="btn btn-primary" data-action="add-offline-account">Add offline account</button></div>
    <div class="card"><div class="eyebrow">MICROSOFT</div><h3>Microsoft account</h3><p class="muted">Sign in through the official Microsoft authentication window. TELLY stores the session using Windows secure storage.</p><button class="btn btn-primary" data-action="add-microsoft-account">Continue with Microsoft</button><div class="note" style="margin-top:14px">Offline accounts work only on servers that permit offline-mode authentication. Premium servers require a licensed Microsoft account.</div></div></div>
    <div class="section-head"><h3>Minecraft login accounts</h3><span class="muted">${appState.accounts.length} accounts</span></div>
    <div class="list">${appState.accounts.map(a=>`<div class="list-item">${accountHeadMarkup(a)}<div class="grow"><b>${esc(a.name)}</b><small>${a.type==='microsoft'?'Microsoft-authenticated account':'Offline / Cracked Minecraft login'} · ${esc((a.createdAt||'').slice(0,10))}</small></div>${current?.id===a.id?'<span class="badge green">Active</span>':`<button class="btn btn-secondary" data-action="activate-account" data-id="${esc(a.id)}">Use account</button>`}<button class="btn btn-danger" data-action="remove-account" data-id="${esc(a.id)}">Remove</button></div>`).join('')||empty('No TELLY accounts','Create one using the form above.')}</div>`;
  hydrateAccountHeads();
}
async function renderSkins(){
  if(!previewSkinId||!appState.skins.some(s=>s.id===previewSkinId))previewSkinId=appState.activeSkinId||appState.skins[0]?.id||'';
  const selected=appState.skins.find(s=>s.id===previewSkinId);
  area.innerHTML=`${heading('PLAYER IDENTITY','Skins','A full 3D Minecraft player preview. Drag to rotate and use the mouse wheel to zoom.')}
    <div class="skin-studio-layout">
      <section class="skin-viewer-card"><div class="skin-viewer-head"><div><span class="eyebrow">IN-GAME PREVIEW</span><h3>${esc(selected?.name|| (fallbackHeadVariant(activeAccount())==='alex'?'Alex':'Steve'))}</h3><small class="muted">Full-body model · both base and outer layers are enabled.</small></div><span class="skin-live-pill">3D · DRAG TO ROTATE</span></div>
        <div class="skin-viewer-stage"><canvas id="skin-viewer" aria-label="Rotatable Minecraft skin preview"></canvas></div><div class="skin-viewer-controls"><button type="button" class="btn btn-primary" id="skin-walk-toggle" data-action="skin-walk-toggle">${skinWalkActive?'■ Stop walking':'▶ Walk animation'}</button><span class="muted">Natural arm and leg movement · animation preview only</span></div><div class="skin-viewer-hint">Hold left mouse button and drag to turn the player · Scroll to zoom</div><div id="skin-viewer-error" class="error-text" role="status"></div>
      </section>
      <section class="skin-library-card"><div class="skin-library-head"><div><h3>Your skins</h3><small class="muted">PNG · 64×64 or legacy 64×32</small></div><button class="btn btn-primary" data-action="import-skin">＋ Import PNG</button></div>
        <div class="skin-library-list">${appState.skins.map(s=>`<div class="skin-library-row ${previewSkinId===s.id?'selected':''}"><button type="button" class="skin-row-select" data-action="select-skin-preview" data-id="${esc(s.id)}"><span class="skin-row-thumb" id="skin-thumb-${esc(s.id)}"></span><span class="grow"><b>${esc(s.name)}</b><small>${appState.activeSkinId===s.id?'Current account avatar':'Minecraft skin'}</small></span></button><button type="button" class="btn ${appState.activeSkinId===s.id?'btn-primary':'btn-secondary'}" data-action="set-avatar-skin" data-id="${esc(s.id)}">${appState.activeSkinId===s.id?'Avatar ✓':'Use avatar'}</button><button type="button" class="btn btn-danger" data-action="remove-skin" data-id="${esc(s.id)}" title="Remove this skin">Remove</button></div>`).join('')||empty('No custom skins','The actual default Steve/Alex skin is shown in the 3D preview. Import a PNG to add your own.')}</div>
      </section>
    </div>
    <div class="note" style="margin-top:14px">Custom skin files stay on this PC. Changing your public Microsoft skin is separate and requires an authenticated Minecraft profile.</div>`;
  await loadSkinViewer();
  for(const skin of appState.skins){
    try{const src=await window.telly.getSkinPreview(skin.id);const el=$(`#skin-thumb-${CSS.escape(skin.id)}`);if(el&&src){const image=new Image();image.onload=()=>{const c=document.createElement('canvas');c.width=64;c.height=64;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(image,8,8,8,8,0,0,64,64);x.drawImage(image,40,8,8,8,0,0,64,64);el.replaceChildren(c);};image.src=src;}}catch{}
  }
}
function renderCosmetics(){area.innerHTML=`${heading('PERSONALIZATION','Cosmetics','This section is reserved for TELLY cosmetic items.')}<div class="empty cosmetics-empty"><div class="empty-gem">✧</div><b>Cosmetics are coming later</b><br>This page is intentionally empty for now.</div>`;}

function renderResources(){
  area.innerHTML=`${heading('CUSTOMIZATION','Resource Packs','Search Modrinth for popular resource packs, download one, or import your own ZIP file.')}
    <div class="resource-toolbar"><div class="grow"><input id="resource-search" class="input" placeholder="Search resource packs: Faithful, Stay True, Bare Bones…"></div><button class="btn btn-primary" data-action="search-resources">Search</button><button class="btn btn-secondary" data-action="import-resource">Import ZIP</button></div>
    <div class="section-head"><h3>Discover resource packs</h3><span class="muted" id="resource-count">Popular projects from Modrinth</span></div><div id="resource-results" class="catalog-grid">${empty('Loading recommendations','TELLY is looking up popular resource packs.')}</div>
    <div class="section-head"><h3>Installed in TELLY</h3><button class="btn btn-ghost" data-action="open-resource-folder">Open folder</button></div>
    <div class="list">${appState.resourcePacks.map(p=>`<div class="list-item"><div class="avatar">▧</div><div class="grow"><b>${esc(p.name)}</b><small>${p.source==='modrinth'?'Downloaded from Modrinth':'Imported local ZIP'}</small></div><label class="switch-label"><input class="switch" type="checkbox" data-pack-toggle="${esc(p.id)}" ${p.enabled?'checked':''}> Enabled</label></div>`).join('')||empty('No packs installed','Downloaded and imported packs will appear here.')}</div>`;
  searchResources('');
}
async function searchResources(query){
  const box=$('#resource-results');if(!box)return;box.innerHTML=empty('Searching…','Checking the Modrinth resource pack catalog.');
  try{resourceResults=await window.telly.searchResourcePacks(query||'');if(!$('#resource-results'))return;renderResourceCards();}catch(e){if(box)box.innerHTML=empty('Catalog unavailable',esc(e.message));}
}
function renderResourceCards(){
  const box=$('#resource-results');if(!box)return;
  $('#resource-count').textContent=`${resourceResults.length} results · Modrinth`;
  box.innerHTML=resourceResults.map(p=>`<article class="catalog-card" data-tilt><div class="catalog-art-wrap"><img data-catalog-image data-fallback="${esc(p.icon||DEFAULT_SERVER_ART)}" data-fallback-alt="${esc(DEFAULT_SERVER_ART)}" src="${esc(p.gallery||p.icon||DEFAULT_SERVER_ART)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="${esc(p.title)}"><span class="catalog-art-shimmer"></span></div><div class="catalog-content"><b>${esc(p.title)}</b><small>by ${esc(p.author)} · ${formatNumber(p.downloads)} downloads</small><p>${esc(p.description||'Minecraft resource pack')}</p><button class="btn btn-primary" data-action="download-resource" data-id="${esc(p.id)}">Download</button><button class="text-link" data-action="open-url" data-url="${esc(p.url)}">Project page ↗</button></div></article>`).join('')||empty('No resource packs found','Try another search term.');
}

function renderProfiles(){
  area.innerHTML=`${heading('SHARE YOUR SETUP','Profiles','Export your TELLY settings into a shareable .tellyprofile file or import a profile someone sent you.')}
    <div class="grid2" style="margin-top:20px"><div class="card"><div class="eyebrow">EXPORT</div><h3>Share your profile</h3><p class="muted">Includes theme, brightness, memory and FPS preferences. It does not include passwords, stream keys or account tokens.</p><div class="field"><label>PROFILE NAME</label><input id="profile-name" class="input" placeholder="My TELLY setup" value="TELLY Profile"></div><button class="btn btn-primary" data-action="export-profile">Export profile file</button></div><div class="card"><div class="eyebrow">IMPORT</div><h3>Use a shared profile</h3><p class="muted">Open a .tellyprofile file from another player. TELLY validates the file before applying supported settings.</p><button class="btn btn-secondary" data-action="import-profile">Import profile</button></div></div>
    <div class="section-head"><h3>Imported profiles</h3><span class="muted">${appState.profiles.length} profiles</span></div><div class="list">${appState.profiles.map(p=>`<div class="list-item"><div class="avatar">▣</div><div class="grow"><b>${esc(p.name)}</b><small>Imported · ${esc((p.createdAt||'').slice(0,10))}</small></div><span class="badge">TELLY PROFILE</span></div>`).join('')||empty('No imported profiles','Profiles you import will be listed here.')}</div>`;
}

const perfToggles=[
  ['entityShadows','Entity shadows','Reduce extra shadow rendering.'],['smoothLighting','Smooth lighting','Simplify block lighting.'],['clouds','Clouds','Disable clouds for a lighter scene.'],['vSync','VSync','Synchronize frames with your display.'],['fullscreen','Fullscreen','Start Minecraft in fullscreen mode.'],['autoJump','Auto jump','Automatically jump when moving into a block.'],['viewBobbing','View bobbing','Toggle camera movement while walking.'],['dynamicFps','Dynamic FPS','Reduce FPS while the game is unfocused.'],['reducedDebugInfo','Reduced debug info','Limit debug overlay detail.'],['lazyChunkLoading','Lazy chunk loading','Reduce background chunk work where supported.'],['entityCulling','Entity culling preference','Optimization mod setting; requires a compatible mod.'],['textureAnimations','Texture animations','Disable animated textures in compatible mod environments.'],['weather','Weather effects','Keep weather visual effects enabled.'],['fog','Fog effects','Toggle fog preference for supported client mods.'],['blockFaces','Block face culling','Optimization preference for compatible mods.'],['useNativeMemory','Native memory optimization','Preference for compatible JVM/client setup.']
];
async function renderPerformance(){
  const p=appState.performance||{};
  area.innerHTML=`${heading('OPTIMIZATION','FPS Boost','Tune Minecraft options and discover popular performance mods. Results depend on hardware, version and mod loader; TELLY does not promise a fixed FPS gain.')}
    <div class="grid2 performance-grid"><div class="card"><h3>Video profile</h3>
      <div class="field"><label>RENDER DISTANCE · <b id="rd-value">${p.renderDistance||8} CHUNKS</b></label><input class="range" id="perf-render" type="range" min="2" max="32" value="${p.renderDistance||8}"></div>
      <div class="field"><label>SIMULATION DISTANCE · <b id="sd-value">${p.simulationDistance||6} CHUNKS</b></label><input class="range" id="perf-simulation" type="range" min="2" max="16" value="${p.simulationDistance||6}"></div>
      <div class="field"><label>MAX FPS · <b id="fps-value">${Number(p.maxFps)||120}</b></label><input class="range" id="perf-fps-range" type="range" min="30" max="500" step="1" value="${Math.max(30,Math.min(500,Number(p.maxFps)||120))}"></div><div class="field"><label>ENTER FPS MANUALLY</label><input id="perf-fps" type="number" class="input" min="30" max="500" step="1" value="${Math.max(30,Math.min(500,Number(p.maxFps)||120))}"></div>
      <div class="field"><label>FIELD OF VIEW · <b id="fov-value">${Math.max(30,Math.min(110,Number(p.fov)||90))}°</b></label><input class="range" id="perf-fov" type="range" min="30" max="110" step="1" value="${Math.max(30,Math.min(110,Number(p.fov)||90))}"></div>
      <div class="field"><label>MOUSE SENSITIVITY · <b id="sensitivity-value">${Math.max(0,Math.min(100,Number.isFinite(Number(p.mouseSensitivity))?Number(p.mouseSensitivity):50))}%</b></label><input class="range" id="perf-sensitivity" type="range" min="0" max="100" step="1" value="${Math.max(0,Math.min(100,Number.isFinite(Number(p.mouseSensitivity))?Number(p.mouseSensitivity):50))}"></div>
      <div class="field"><label>BRIGHTNESS · <b id="gamma-value">${Math.max(0,Math.min(100,Number.isFinite(Number(p.gamma))?Number(p.gamma):100))}%</b></label><input class="range" id="perf-gamma" type="range" min="0" max="100" step="1" value="${Math.max(0,Math.min(100,Number.isFinite(Number(p.gamma))?Number(p.gamma):100))}"></div>
      <div class="field"><label>ATTACK INDICATOR</label><select class="select" id="perf-attack-indicator"><option value="1" ${Number(p.attackIndicator??1)===1?'selected':''}>Crosshair</option><option value="2" ${Number(p.attackIndicator??1)===2?'selected':''}>Hotbar</option><option value="0" ${Number(p.attackIndicator??1)===0?'selected':''}>Off</option></select></div>
      <div class="field"><label>GUI SCALE</label><select class="select" id="perf-gui-scale"><option value="0" ${Number(p.guiScale)===0?'selected':''}>Auto</option><option value="1" ${Number(p.guiScale)===1?'selected':''}>1</option><option value="2" ${Number(p.guiScale)===2?'selected':''}>2</option><option value="3" ${Number(p.guiScale)===3?'selected':''}>3</option><option value="4" ${Number(p.guiScale)===4?'selected':''}>4</option></select></div>
      <div class="field"><label>GRAPHICS</label><select class="select" id="perf-graphics"><option value="fast" ${p.graphics==='fast'?'selected':''}>Fast</option><option value="fancy" ${p.graphics==='fancy'?'selected':''}>Fancy</option></select></div>
      <div class="field"><label>PARTICLES</label><select class="select" id="perf-particles"><option value="minimal" ${p.particles==='minimal'?'selected':''}>Minimal</option><option value="decreased" ${p.particles==='decreased'?'selected':''}>Decreased</option><option value="all" ${p.particles==='all'?'selected':''}>All</option></select></div>
      <div class="field"><label>ENTITY DISTANCE · <b id="entity-value">${p.entityDistance||75}%</b></label><input class="range" id="perf-entity" type="range" min="50" max="500" step="10" value="${p.entityDistance||75}"></div>
      <button class="btn btn-primary" data-action="save-performance">Save and apply on next launch</button></div>
      <div class="card"><h3>Advanced toggles</h3>${perfToggles.map(([key,name,desc])=>`<div class="switch-row"><div><b>${name}</b><small>${desc}</small></div><input class="switch" type="checkbox" data-perf="${key}" ${p[key]?'checked':''}></div>`).join('')}<div class="field"><label>MIPMAP LEVELS</label><select class="select" id="perf-mipmap"><option value="0" ${p.mipmapLevels===0?'selected':''}>0</option><option value="2" ${p.mipmapLevels===2?'selected':''}>2</option><option value="4" ${p.mipmapLevels===4?'selected':''}>4</option></select></div><div class="field"><label>BIOME BLEND</label><select class="select" id="perf-biome"><option value="0" ${p.biomeBlend===0?'selected':''}>0</option><option value="3" ${p.biomeBlend===3?'selected':''}>3</option><option value="5" ${p.biomeBlend===5?'selected':''}>5</option></select></div></div></div>
    <div class="card crosshair-editor-card"><div class="section-head"><h3>Crosshair Studio</h3><span class="badge">16 × 16 PIXEL GRID</span></div><p class="muted">Create and save a pixel-perfect crosshair design for the launcher profile. The current in-game Crosshair module draws the built-in TELLY crosshair; syncing this custom pixel design into Minecraft is a separate integration step.</p><div class="crosshair-editor-layout"><div class="crosshair-grid-wrap"><canvas id="crosshair-canvas" width="16" height="16" aria-label="16 by 16 pixel crosshair editor"></canvas><div class="crosshair-preview-shell"><div id="crosshair-preview" class="crosshair-preview" aria-label="Crosshair preview"></div></div></div><div class="crosshair-tools"><div class="field"><label>PRESETS</label><div class="crosshair-presets"><button type="button" class="btn btn-secondary" data-action="crosshair-preset" data-preset="plus">Plus</button><button type="button" class="btn btn-secondary" data-action="crosshair-preset" data-preset="dot">Dot</button><button type="button" class="btn btn-secondary" data-action="crosshair-preset" data-preset="cross">Cross</button><button type="button" class="btn btn-secondary" data-action="crosshair-preset" data-preset="circle">Circle</button><button type="button" class="btn btn-secondary" data-action="crosshair-preset" data-preset="brackets">Brackets</button><button type="button" class="btn btn-secondary" data-action="crosshair-preset" data-preset="gap">Gap</button></div></div><div class="field"><label>COLOR · RGB</label><div class="crosshair-color-row"><input id="crosshair-color" type="color" value="${esc(p.crosshairColor||'#ffffff')}"><div class="crosshair-rgb-inputs"><label>R<input id="crosshair-r" class="input" type="number" min="0" max="255" value="${Number.isFinite(parseInt((p.crosshairColor||'#ffffff').slice(1,3),16))?parseInt((p.crosshairColor||'#ffffff').slice(1,3),16):255}"></label><label>G<input id="crosshair-g" class="input" type="number" min="0" max="255" value="${Number.isFinite(parseInt((p.crosshairColor||'#ffffff').slice(3,5),16))?parseInt((p.crosshairColor||'#ffffff').slice(3,5),16):255}"></label><label>B<input id="crosshair-b" class="input" type="number" min="0" max="255" value="${Number.isFinite(parseInt((p.crosshairColor||'#ffffff').slice(5,7),16))?parseInt((p.crosshairColor||'#ffffff').slice(5,7),16):255}"></label></div></div></div><div class="field"><label>BRUSH SIZE · <b id="crosshair-size-value">${Number(p.crosshairSize)||1}px</b></label><input id="crosshair-size" class="range" type="range" min="1" max="5" value="${Math.max(1,Math.min(5,Number(p.crosshairSize)||1))}"></div><div class="field"><label>ERASER SIZE · <b id="crosshair-eraser-value">${Number(p.crosshairEraserSize)||2}px</b></label><input id="crosshair-eraser-size" class="range" type="range" min="1" max="8" value="${Math.max(1,Math.min(8,Number(p.crosshairEraserSize)||2))}"></div><div class="field"><label>PREVIEW SIZE · <b id="crosshair-display-value">${Number(p.crosshairDisplaySize)||64}px</b></label><input id="crosshair-display-size" class="range" type="range" min="16" max="128" step="4" value="${Math.max(16,Math.min(128,Number(p.crosshairDisplaySize)||64))}"></div><div class="field"><label>PULSE SPEED · <b id="crosshair-speed-value">${Number(p.crosshairSpeed)||100}%</b></label><input id="crosshair-speed" class="range" type="range" min="0" max="200" step="5" value="${Math.max(0,Math.min(200,Number(p.crosshairSpeed)||100))}"></div><div class="actions"><button type="button" class="btn btn-secondary" data-action="crosshair-pen">✎ Pen</button><button type="button" class="btn btn-secondary" data-action="crosshair-eraser">⌫ Eraser</button><button type="button" class="btn btn-secondary" data-action="crosshair-undo">↶ Undo</button><button type="button" class="btn btn-ghost" data-action="crosshair-clear">Clear</button></div><button type="button" class="btn btn-primary" data-action="crosshair-save">Save crosshair design</button></div></div></div>
    <div class="section-head"><h3>Performance mod catalog</h3><span class="muted">Search Modrinth · filtered by selected loader when available</span></div>
    <div class="resource-toolbar"><input class="input grow" id="mod-search" placeholder="Search Sodium, Lithium, FerriteCore, Entity Culling…"><button class="btn btn-primary" data-action="search-mods">Search mods</button></div><div class="catalog-grid" id="mod-results">${empty('Popular optimizations','Search for a performance mod to view its versions and downloads.')}</div>
    <div class="section-head" style="margin-top:24px"><h3>Installed mods</h3><button class="btn btn-secondary" data-action="refresh-installed-mods">↻ Refresh</button></div><div id="installed-mods-list" class="installed-mods-list">${empty('Loading installed mods…','Reading your TELLY mods folder.')}</div>
    <div class="note" style="margin-top:14px">The version picker contains official stable releases from 1.8 onward only. Snapshot, pre-release, Alpha and Beta builds are excluded. The full native TELLY PvP core is currently built for 1.21.1; other Minecraft releases can be launched with their selected loader but do not yet include the native TELLY in-game core. Separately downloaded mods still require a compatible loader and dependencies. Create a backup before changing mods.</div>`;
  setupCrosshairEditor();
  searchMods('');
  renderInstalledMods();
}
async function searchMods(query){
  const box=$('#mod-results');if(!box)return;box.innerHTML=empty('Searching…','Checking Modrinth for client-side mods.');
  try{modResults=await window.telly.searchMods(query||'');if(!$('#mod-results'))return;box.innerHTML=modResults.map(m=>`<article class="catalog-card" data-tilt><div class="catalog-art-wrap"><img data-catalog-image data-fallback="${esc(m.icon||DEFAULT_SERVER_ART)}" data-fallback-alt="${esc(DEFAULT_SERVER_ART)}" src="${esc(m.icon||DEFAULT_SERVER_ART)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="${esc(m.title)}"></div><div class="catalog-content"><b>${esc(m.title)}</b><small>by ${esc(m.author)} · ${formatNumber(m.downloads)} downloads</small><p>${esc(m.description||'Minecraft mod')}</p><button class="btn btn-primary" data-action="download-mod" data-id="${esc(m.id)}">Download JAR</button><button class="text-link" data-action="open-url" data-url="${esc(m.url)}">Project page ↗</button></div></article>`).join('')||empty('No mods found','Try searching for Sodium, Lithium or FerriteCore.');}catch(e){box.innerHTML=empty('Mod catalog unavailable',esc(e.message));}
}

async function renderInstalledVersions(){
  const box=$('#installed-versions-list');if(!box)return;
  try{const rows=await window.telly.listInstalledVersions();if(!$('#installed-versions-list'))return;box.innerHTML=rows.length?rows.map(v=>`<div class="patch-row"><div class="grow"><b>${esc(v.id)}</b><small>${v.hasJar?'Client JAR present':'Metadata present'}${v.size?` · ${(v.size/1024/1024).toFixed(1)} MB`:''}</small></div>${appState.selectedVersion===v.id?'<span class="badge green">Selected</span>':`<button class="btn btn-danger" data-action="remove-installed-version" data-version="${esc(v.id)}">Remove</button>`}</div>`).join(''):empty('No installed versions detected','Choose a Minecraft version and launch it once to download the game files.');}catch(e){box.innerHTML=empty('Could not read installed versions',esc(e.message));}
}

async function renderInstalledMods(){
  const box=$('#installed-mods-list'); if(!box)return;
  try{
    const mods=await window.telly.listMods(); if(!$('#installed-mods-list'))return;
    box.innerHTML=mods.length?mods.map(m=>`<div class="patch-row"><div class="grow"><b>${esc(m.name)}</b><small>${(m.size/1024/1024).toFixed(2)} MB · ${m.enabled?'Enabled':'Disabled'}</small></div><button class="btn btn-secondary" data-action="toggle-installed-mod" data-name="${esc(m.name)}">${m.enabled?'Disable':'Enable'}</button><button class="btn btn-danger" data-action="remove-installed-mod" data-name="${esc(m.name)}">Remove</button></div>`).join(''):empty('No mods installed','Download a compatible mod above or copy a JAR into the TELLY mods folder.');
  }catch(e){box.innerHTML=empty('Could not read mods folder',esc(e.message));}
}

function paintCrosshairPreview(){
  const canvas=$('#crosshair-canvas'),preview=$('#crosshair-preview');if(!canvas||!preview)return;
  const size=Math.max(16,Math.min(128,Number($('#crosshair-display-size')?.value)||64));
  preview.style.width=`${size}px`;preview.style.height=`${size}px`;preview.style.backgroundImage=`url("${canvas.toDataURL('image/png')}")`;
  const speed=Math.max(0,Math.min(200,Number($('#crosshair-speed')?.value)||0));
  preview.style.animationDuration=speed?`${Math.max(.45,3-(speed/100)*1.8)}s`:'0s';preview.classList.toggle('pulse-enabled',speed>0);
}
function setupCrosshairEditor(){
  const canvas=$('#crosshair-canvas');if(!canvas)return;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});crosshairUndoStack=[];crosshairTool='pen';
  ctx.clearRect(0,0,16,16);
  const saved=appState.performance?.crosshairPng;
  if(saved){const image=new Image();image.onload=()=>{if(canvas.isConnected){ctx.clearRect(0,0,16,16);ctx.drawImage(image,0,0,16,16);paintCrosshairPreview();}};image.src=saved;}
  const color=$('#crosshair-color'),rgbFields=[$('#crosshair-r'),$('#crosshair-g'),$('#crosshair-b')];
  const syncRgbFromColor=()=>{const hex=(color?.value||'#ffffff').slice(1);rgbFields.forEach((field,index)=>{if(field)field.value=parseInt(hex.slice(index*2,index*2+2),16)||0;});};
  const syncColorFromRgb=()=>{if(!color)return;const values=rgbFields.map(field=>Math.max(0,Math.min(255,Number(field?.value)||0)));color.value='#'+values.map(v=>v.toString(16).padStart(2,'0')).join('');paintCrosshairPreview();};
  if(color){syncRgbFromColor();color.addEventListener('input',()=>{syncRgbFromColor();paintCrosshairPreview();});rgbFields.forEach(field=>field?.addEventListener('input',syncColorFromRgb));}
  const point=event=>{const rect=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(15,Math.floor((event.clientX-rect.left)*16/rect.width))),y:Math.max(0,Math.min(15,Math.floor((event.clientY-rect.top)*16/rect.height)))};};
  const snapshot=()=>{crosshairUndoStack.push(ctx.getImageData(0,0,16,16));if(crosshairUndoStack.length>40)crosshairUndoStack.shift();};
  const pixel=(pt)=>{const erasing=crosshairTool==='eraser',brush=Math.max(1,Math.min(8,Number(erasing?$('#crosshair-eraser-size')?.value:$('#crosshair-size')?.value)||1));const x=Math.max(0,Math.min(15,pt.x-Math.floor((brush-1)/2))),y=Math.max(0,Math.min(15,pt.y-Math.floor((brush-1)/2)));ctx.globalCompositeOperation=erasing?'destination-out':'source-over';ctx.fillStyle=color?.value||'#ffffff';ctx.fillRect(x,y,Math.min(brush,16-x),Math.min(brush,16-y));ctx.globalCompositeOperation='source-over';};
  canvas.addEventListener('pointerdown',event=>{event.preventDefault();snapshot();crosshairDrawing=true;crosshairLastPoint=point(event);canvas.setPointerCapture(event.pointerId);pixel(crosshairLastPoint);paintCrosshairPreview();});
  canvas.addEventListener('pointermove',event=>{if(!crosshairDrawing)return;const next=point(event);const dx=next.x-crosshairLastPoint.x,dy=next.y-crosshairLastPoint.y,steps=Math.max(Math.abs(dx),Math.abs(dy),1);for(let i=1;i<=steps;i++)pixel({x:Math.round(crosshairLastPoint.x+dx*i/steps),y:Math.round(crosshairLastPoint.y+dy*i/steps)});crosshairLastPoint=next;paintCrosshairPreview();});
  const stop=()=>{crosshairDrawing=false;crosshairLastPoint=null;};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);
  $('#crosshair-display-size')?.addEventListener('input',paintCrosshairPreview);$('#crosshair-speed')?.addEventListener('input',paintCrosshairPreview);paintCrosshairPreview();
}
function drawCrosshairPreset(name){
  const canvas=$('#crosshair-canvas');if(!canvas)return;const ctx=canvas.getContext('2d');crosshairUndoStack.push(ctx.getImageData(0,0,16,16));if(crosshairUndoStack.length>40)crosshairUndoStack.shift();ctx.clearRect(0,0,16,16);ctx.fillStyle=$('#crosshair-color')?.value||'#ffffff';
  const set=(x,y)=>{if(x>=0&&x<16&&y>=0&&y<16)ctx.fillRect(x,y,1,1);};
  if(name==='dot'){set(7,7);set(8,7);set(7,8);set(8,8);}
  else if(name==='plus'){for(let i=3;i<=12;i++){set(i,7);set(i,8);set(7,i);set(8,i);}}
  else if(name==='cross'){for(let i=4;i<=11;i++){set(i,i);set(15-i,i);}}
  else if(name==='circle'){for(const [x,y] of [[7,2],[8,2],[4,3],[5,3],[10,3],[11,3],[3,4],[12,4],[2,7],[13,7],[2,8],[13,8],[3,11],[12,11],[4,12],[11,12],[5,13],[10,13],[7,14],[8,14]])set(x,y);}
  else if(name==='brackets'){for(let y=5;y<=10;y++){set(3,y);set(4,y);set(11,y);set(12,y);}for(let x=3;x<=5;x++){set(x,4);set(x,11);}for(let x=10;x<=12;x++){set(x,4);set(x,11);}}
  else {for(let i=2;i<=5;i++){set(7,i);set(8,i);set(7,10+i);set(8,10+i);set(i,7);set(i,8);set(10+i,7);set(10+i,8);}}
  paintCrosshairPreview();
}

function renderStudio(){
  const obs=appState.obs||{};const hk=appState.hotkeys||{};
  area.innerHTML=`${heading('CREATOR STUDIO','Record & Stream','Control OBS Studio from TELLY using its built-in WebSocket server. OBS must be installed and running on this PC.')}
    <div class="studio-status-row"><div><span class="status-dot" id="obs-dot"></span><b id="obs-status">${studioStatus?.connected?'Connected to OBS':'OBS not connected'}</b><small id="obs-version">OBS WebSocket · default port 4455</small></div><button class="btn btn-secondary" data-action="obs-refresh">Refresh status</button></div>
    <div class="grid2 studio-grid"><div class="card"><h3>OBS connection</h3><div class="form-grid"><div class="field"><label>HOST</label><input id="obs-host" class="input" value="${esc(obs.host||'127.0.0.1')}"></div><div class="field"><label>PORT</label><input id="obs-port" class="input" type="number" value="${Number(obs.port)||4455}"></div></div><div class="field"><label>WEBSOCKET PASSWORD</label><input id="obs-password" class="input" type="password" placeholder="Stored securely after connecting"></div><button class="btn btn-primary" data-action="obs-connect">Connect to OBS</button><button class="btn btn-secondary" data-action="obs-disconnect">Disconnect</button><div class="note" style="margin-top:12px">In OBS, enable Tools → WebSocket Server Settings. Use the same port and password here.</div></div>
      <div class="card"><h3>Recording controls</h3><div class="row"><div><b>Recording</b><small id="record-state">${studioStatus?.record?.outputActive?'Recording':'Stopped'}</small></div><span class="badge" id="record-timer">${studioStatus?.record?.outputTimecode||'00:00:00'}</span></div><div class="actions"><button class="btn btn-primary" data-action="record-start">● Start recording</button><button class="btn btn-danger" data-action="record-stop">■ Stop recording</button></div><div class="row"><span class="muted">Save directory</span><button class="btn btn-secondary" data-action="record-folder">Choose folder</button></div><small class="muted" id="record-path">${esc(obs.recordPath||'OBS default directory')}</small></div>
      <div class="card"><h3>Stream setup</h3><div class="field"><label>PLATFORM</label><select id="stream-platform" class="select"><option ${obs.platform==='Twitch'?'selected':''}>Twitch</option><option ${obs.platform==='YouTube'?'selected':''}>YouTube</option><option ${obs.platform==='Kick'?'selected':''}>Kick</option><option ${obs.platform==='Aparat'?'selected':''}>Aparat</option><option ${(!obs.platform||obs.platform==='Custom RTMP')?'selected':''}>Custom RTMP</option></select></div><div class="field"><label>RTMP SERVER / STREAM URL</label><input id="stream-server" class="input" value="${esc(obs.serverUrl||'') }" placeholder="rtmp://... "></div><div id="aparat-stream-help" class="note aparat-stream-help" hidden>Aparat is supported through OBS custom RTMP. TELLY pre-fills the default ingest URL from OBS's service directory; paste your private Stream Key from Aparat Live → Playback Settings. If Aparat shows a different Stream URL for your account, replace the pre-filled address with that value. <button type="button" class="text-link" data-action="aparat-help">Open Aparat streaming guide ↗</button></div><div class="field"><label>STREAM KEY</label><input id="stream-key" class="input" type="password" placeholder="Stream key is stored encrypted"></div><button class="btn btn-secondary" data-action="stream-configure">Save stream destination securely</button><div class="actions" style="margin-top:12px"><button class="btn btn-primary" data-action="stream-start">▶ Start stream</button><button class="btn btn-danger" data-action="stream-stop">■ Stop stream</button></div><small class="muted" id="stream-state">${studioStatus?.stream?.outputActive?'Streaming':'Not streaming'}</small></div>
      <div class="card"><h3>Video and audio</h3><div class="form-grid"><div class="field"><label>OUTPUT RESOLUTION</label><select id="obs-resolution" class="select"><option value="1920x1080">1920 × 1080</option><option value="1600x900">1600 × 900</option><option value="1280x720">1280 × 720</option></select></div><div class="field"><label>FPS</label><select id="obs-fps" class="select"><option>30</option><option>60</option><option>120</option></select></div><div class="field"><label>STREAM BITRATE (KBPS)</label><select id="obs-bitrate" class="select"><option>2500</option><option>4500</option><option>6000</option><option>8000</option><option>10000</option><option>12000</option></select></div><div class="field"><label>RECORD QUALITY</label><select id="obs-quality" class="select"><option value="high">High quality</option><option value="balanced">Balanced</option><option value="compact">Smaller files</option></select></div></div><button class="btn btn-primary" data-action="obs-apply-video">Apply video settings to OBS</button><p class="muted">Resolution and FPS are sent to OBS. TELLY tries to update the stream output bitrate when OBS exposes a stream output; check the OBS Output page if the output type does not allow remote changes.</p></div>
      <div class="card"><h3>OBS scene</h3><div class="field"><label>ACTIVE SCENE</label><select id="obs-scene-select" class="select">${(studioStatus?.scenes||[]).map(sc=>`<option value="${esc(sc.sceneName)}" ${studioStatus?.currentScene===sc.sceneName?'selected':''}>${esc(sc.sceneName)}</option>`).join('')}</select></div><button class="btn btn-secondary" data-action="set-obs-scene" data-scene="${esc(studioStatus?.currentScene||'')}" id="apply-obs-scene" ${!(studioStatus?.scenes||[]).length?'disabled':''}>Switch scene</button><p class="muted">Scene switching is handled by OBS; TELLY does not capture or composite video itself.</p></div>
      <div class="card"><h3>Microphone and desktop audio</h3><p class="muted">Control mute and volume for audio sources already configured in OBS.</p><div class="list">${(studioStatus?.inputs||[]).filter(i=>/audio|mic|desktop|wasapi|pulse|coreaudio/i.test(`${i.inputKind||''} ${i.inputName||''}`)).map(i=>`<div class="list-item audio-item"><div class="grow"><b>${esc(i.inputName)}</b><small>${esc(i.inputKind||'OBS input')} · ${Math.round((Number(i.inputVolumeMul)||1)*100)}%</small><input type="range" min="0" max="200" step="5" value="${Math.round((Number(i.inputVolumeMul)||1)*100)}" class="range audio-volume" data-audio-volume="${esc(i.inputName)}"></div><label class="switch-label"><input type="checkbox" class="switch" data-audio-mute="${esc(i.inputName)}" ${i.inputMuted?'checked':''}> Muted</label></div>`).join('')||empty('No audio sources returned','Add a microphone and desktop audio source in OBS, then refresh status.')}</div></div>
    </div>`;
  const pl=$('#stream-platform');if(pl){pl.value=obs.platform||'Custom RTMP';if(pl.value==='Aparat'&&!$('#stream-server').value.trim())$('#stream-server').value='rtmp://rtmp.cdn.asset.aparat.com:443/event';updateStreamPlatformUI();}
  const res=$('#obs-resolution');if(res&&obs.width&&obs.height)res.value=`${obs.width}x${obs.height}`;
  if($('#obs-fps'))$('#obs-fps').value=String(obs.fps||60);
  if($('#obs-bitrate'))$('#obs-bitrate').value=String(obs.bitrate||6000);
  if($('#obs-quality'))$('#obs-quality').value=obs.recordQuality||'high';
  if(studioStatus?.connected)updateObsStatusUI();
}
function updateStreamPlatformUI(){
  const platform=$('#stream-platform')?.value||'Custom RTMP';
  const help=$('#aparat-stream-help');if(help)help.hidden=platform!=='Aparat';
  const server=$('#stream-server');if(server){server.placeholder=platform==='Aparat'?'Paste the personal Stream URL from Aparat dashboard':'rtmp://...';}
}

function updateObsStatusUI(){
  const status=$('#obs-status');if(status)status.textContent='Connected to OBS';
  const version=$('#obs-version');if(version&&studioStatus?.obsVersion)version.textContent=`OBS ${studioStatus.obsVersion}`;
  $('#obs-dot')?.classList.add('connected');
  const r=$('#record-state');if(r)r.textContent=studioStatus?.record?.outputActive?'Recording':'Stopped';
  const rt=$('#record-timer');if(rt)rt.textContent=studioStatus?.record?.outputTimecode||'00:00:00';
  const ss=$('#stream-state');if(ss)ss.textContent=studioStatus?.stream?.outputActive?'Streaming':'Not streaming';
}


function pushConsoleLine(value, level='info') {
  const raw = String(value ?? '');
  for (const line of raw.split(/\r?\n/).filter(part => part.length || raw.length === 0)) {
    consoleHistory.push({ time: new Date().toLocaleTimeString(), text: line, level });
  }
  if (consoleHistory.length > 6000) consoleHistory.splice(0, consoleHistory.length - 6000);
  const homeBox = $('#game-console');
  if (homeBox) { homeBox.textContent += `\n${raw}`; if (homeBox.textContent.length > 50000) homeBox.textContent = homeBox.textContent.slice(-50000); homeBox.scrollTop = homeBox.scrollHeight; }
  if (currentPage === 'console') renderConsoleOutput();
}
function renderConsoleOutput() {
  const output = $('#telly-console-output'); if (!output) return;
  const query = consoleSearch.trim().toLowerCase();
  const filtered = consoleHistory.filter(entry => {
    const text = entry.text.toLowerCase();
    if (consoleFilter === 'errors' && !/(error|failed|exception|fatal|crash|retry exhausted)/i.test(entry.text)) return false;
    if (consoleFilter === 'downloads' && !/(download|asset|library|fabric|gradle|retry|patch)/i.test(entry.text)) return false;
    if (query && !text.includes(query)) return false;
    return true;
  });
  output.textContent = filtered.map(entry => `[${entry.time}] ${entry.text}`).join('\n') || 'No console output matches this filter yet.';
  const count = $('#console-line-count'); if (count) count.textContent = `${filtered.length.toLocaleString()} / ${consoleHistory.length.toLocaleString()} lines`;
  if (consoleAutoScroll) output.scrollTop = output.scrollHeight;
}
async function loadConsoleHistory() {
  if (consoleLoaded) return;
  consoleLoaded = true;
  try {
    const logs = await window.telly.readLaunchLogs();
    consoleLogPaths = { launcher: logs.launcherPath || '', minecraft: logs.minecraftPath || '', directory: logs.directory || '' };
    if (logs.launcherLog) {
      consoleHistory.push({ time: 'saved', text: '===== SAVED TELLY LAUNCHER LOG =====', level: 'info' });
      for (const line of String(logs.launcherLog).split(/\r?\n/).filter(Boolean)) consoleHistory.push({ time: 'saved', text: line, level: /ERROR|FAILED|CRASH|EXCEPTION/i.test(line) ? 'error' : 'info' });
    }
    if (logs.minecraftLog) {
      consoleHistory.push({ time: 'saved', text: '===== SAVED MINECRAFT latest.log =====', level: 'info' });
      for (const line of String(logs.minecraftLog).split(/\r?\n/).filter(Boolean)) consoleHistory.push({ time: 'saved', text: line, level: /ERROR|FAILED|CRASH|EXCEPTION|FATAL/i.test(line) ? 'error' : 'info' });
    }
    if (!consoleHistory.length) consoleHistory.push({ time: new Date().toLocaleTimeString(), text: 'TELLY Console ready. Launch a Minecraft version to stream diagnostic output here.', level: 'info' });
  } catch (error) {
    consoleHistory.push({ time: new Date().toLocaleTimeString(), text: `Could not read saved logs: ${error.message || error}`, level: 'error' });
  }
  if (consoleHistory.length > 6000) consoleHistory = consoleHistory.slice(-6000);
}
async function renderConsole() {
  await loadConsoleHistory();
  area.innerHTML = `${heading('DIAGNOSTICS / LIVE OUTPUT','Console','Live launch output, downloads, Minecraft logs and crash diagnostics.')}
    <section class="console-toolbar-card card">
      <div class="console-toolbar-top"><div><span class="console-live-dot"></span><b>LIVE CONSOLE</b><small id="console-line-count">0 lines</small></div><label class="console-autoscroll"><input id="console-autoscroll" type="checkbox" ${consoleAutoScroll?'checked':''}> Auto-scroll</label></div>
      <div class="console-toolbar-actions">
        <select id="console-filter" class="select console-filter"><option value="all" ${consoleFilter==='all'?'selected':''}>All output</option><option value="errors" ${consoleFilter==='errors'?'selected':''}>Errors only</option><option value="downloads" ${consoleFilter==='downloads'?'selected':''}>Downloads</option></select>
        <input id="console-search" class="input console-search" type="search" placeholder="Search console output…" value="${esc(consoleSearch)}">
        <button class="btn btn-secondary" data-action="console-copy">Copy</button>
        <button class="btn btn-secondary" data-action="console-export">Export logs</button>
        <button class="btn btn-secondary" data-action="console-open-folder">Open log folder</button>
        <button class="btn btn-ghost" data-action="console-clear">Clear view</button>
      </div>
      <pre id="telly-console-output" class="console telly-console-output" role="log" aria-live="polite"></pre>
      <div class="console-footnote"><span>Launcher: <code>${esc(consoleLogPaths.launcher || '%APPDATA%\\.telly\\logs\\telly-launch.log')}</code></span><span>${consoleLogPaths.minecraft ? `Minecraft: ${esc(consoleLogPaths.minecraft)}` : 'Minecraft latest.log appears after the game starts.'}</span></div>
    </section>
    ${lastLaunchError ? `<section class="card console-error-card"><b>Last launch error</b><pre>${esc(lastLaunchError)}</pre></section>` : ''}`;
  $('#console-filter')?.addEventListener('change', event => { consoleFilter = event.target.value; renderConsoleOutput(); });
  $('#console-search')?.addEventListener('input', event => { consoleSearch = event.target.value; renderConsoleOutput(); });
  $('#console-autoscroll')?.addEventListener('change', event => { consoleAutoScroll = event.target.checked; renderConsoleOutput(); });
  renderConsoleOutput();
}

function renderShop(){area.innerHTML=`${heading('TELLY STORE','Shop','The shop is intentionally empty. Items and pricing will be added later.')}<div class="empty shop-empty"><div class="empty-gem">◇</div><b>Nothing here yet</b><br>The TELLY Shop is empty by design for now.</div>`;}
function renderSettings(){
  const themes=[['violet-night','Violet Night','TELLY signature purple','linear-gradient(120deg,#171421,#a276ff)'],['spring','Spring','Soft leaf green','linear-gradient(120deg,#173b2b,#8bcf9a)'],['summer','Summer','Warm sun gold','linear-gradient(120deg,#44331c,#e9bf63)'],['autumn','Autumn','Copper and amber','linear-gradient(120deg,#43271e,#d98555)'],['winter','Winter','Snowfall, icy light and wind chimes','linear-gradient(120deg,#172e42,#79c7e9)'],['aurora','Aurora','Northern lights and star shimmer','linear-gradient(120deg,#081b28,#41d9b2,#8665fa)'],['sakura','Cherry Blossom','Floating sakura petals','linear-gradient(120deg,#32202f,#f0aaca)'],['dark','Dark','Neutral charcoal','linear-gradient(120deg,#0d1016,#485166)'],['light','Light','Bright slate and white','linear-gradient(120deg,#e9edf4,#8a72d8)']];
  const hk=appState.hotkeys||{};const obs=appState.obs||{};
  const maxAllocRam=Math.max(2,Math.min(64,Math.floor((Number(systemInfo.totalMemoryGB)||8)-2)));
  const selectedRam=Math.min(maxAllocRam,Math.max(2,Number(appState.memoryMax)||4));
  const activeLang=currentLanguage();
  const languageButtons=TELLY_LANGUAGES.map(lang=>`<button type="button" class="language-option ${lang.code===activeLang.code?'selected':''}" data-language-code="${lang.code}" data-search="${esc((lang.name+' '+lang.country+' '+lang.code).toLowerCase())}" role="option" aria-selected="${lang.code===activeLang.code?'true':'false'}"><span class="language-flag">${lang.flag}</span><span class="language-option-name">${esc(lang.name)}</span><small>${esc(lang.country)}</small><span class="language-check">✓</span></button>`).join('');
  area.innerHTML=`${heading('PREFERENCES','Settings','Change the whole TELLY interface, launcher memory, recording preferences and keyboard shortcuts.')}
    <section class="card language-settings-card"><div class="language-title-row"><div><h3>${t('Language')}</h3><p class="muted">${t('Choose your preferred TELLY interface language.')}</p></div><span class="language-current">${activeLang.flag} ${esc(activeLang.name)}</span></div><label class="language-search-label" for="language-search">${t('Search by language or country')}</label><input id="language-search" class="input language-search" type="search" autocomplete="off" placeholder="${t('Search by language or country')}" /><div class="language-options" id="language-options" role="listbox" aria-label="Available languages">${languageButtons}</div><div class="language-game-sync"><label class="language-sync-label"><input id="game-language-sync" type="checkbox" class="switch" ${appState.gameLanguageSync===true?'checked':''}><span><b>${t("Also change Minecraft's in-game language")}</b><small>${t('Use the same language when Minecraft starts.')} <span class="language-version-note">Minecraft uses this locale where the selected version supports it.</span></small></span></label></div></section>
    <div class="card settings-block"><h3>Full interface themes</h3><div class="theme-options">${themes.map(([id,n,d,g])=>`<button class="theme-choice ${appState.theme===id?'selected':''}" data-theme="${id}"><div class="theme-preview" style="background:${g}"></div><b>${n}</b><small>${d}</small></button>`).join('')}</div><div class="theme-ambience-row"><div><b>Animated ambience</b><small>Snow, falling leaves, petals, summer motes and northern lights follow the selected theme.</small></div><label class="switch-label"><input id="seasonal-sound-setting" type="checkbox" class="switch" ${appState.seasonalSound!==false?'checked':''}> Theme-specific ambience and sound effects</label></div><div class="field"><label>CLIENT BRIGHTNESS · <b id="brightness-value">${Number(appState.brightness)||100}%</b></label><input id="brightness-range" class="range" type="range" min="60" max="130" value="${Number(appState.brightness)||100}"></div><button class="btn btn-primary" data-action="save-brightness">Save brightness</button><div class="field"><label>THEME COLOR SATURATION · <b id="saturation-value">${Number(appState.saturation??110)}%</b></label><input id="saturation-range" class="range" type="range" min="40" max="180" step="1" value="${Number(appState.saturation??110)}"></div><button class="btn btn-secondary" data-action="save-saturation">Save color saturation</button><div class="field"><label>BACKGROUND SOUND VOLUME · <b id="ambience-volume-value">${Number(appState.ambienceVolume??35)}%</b></label><input id="ambience-volume-range" class="range" type="range" min="0" max="100" step="1" value="${Number(appState.ambienceVolume??35)}"></div><button class="btn btn-secondary" data-action="save-ambience-volume">Save background volume</button></div>
    <div class="grid2 settings-grid"><div class="card"><h3>Minecraft memory</h3><div class="ram-detected"><span class="muted">Detected system RAM</span><b>${Number(systemInfo.totalMemoryGB||8).toFixed(1)} GB</b></div><div class="field"><label>ALLOCATED RAM · <b id="ram-value">${selectedRam} GB</b></label><input id="ram-max-range" type="range" class="range" min="2" max="${maxAllocRam}" step="1" value="${selectedRam}"></div><div class="field"><label>ENTER VALUE MANUALLY (GB)</label><input id="ram-max" type="number" class="input" min="2" max="${maxAllocRam}" step="1" value="${selectedRam}"></div><small class="muted">Available memory now: ${Number(systemInfo.availableMemoryGB||0).toFixed(1)} GB · TELLY leaves at least 2 GB for Windows where possible.</small><button class="btn btn-primary" data-action="save-ram" style="margin-top:12px">Save RAM allocation</button></div>
    <div class="card"><h3>Default skin</h3><p class="muted">Use the official Mojang Steve or Alex skin whenever an account has no custom avatar skin selected.</p><div class="field"><label>DEFAULT PLAYER MODEL</label><select id="default-skin-model" class="select"><option value="steve" ${appState.defaultSkinModel!=='alex'?'selected':''}>Steve · Classic arms</option><option value="alex" ${appState.defaultSkinModel==='alex'?'selected':''}>Alex · Slim arms</option></select></div><button class="btn btn-secondary" data-action="save-default-skin-model">Save default skin</button></div><div class="card"><h3>Java runtime and folders</h3><div class="row"><div class="grow"><b>Java executable</b><small>${esc(appState.javaPath||'Auto-detect from PATH')}</small></div><button class="btn btn-secondary" data-action="choose-java">Browse</button></div><div class="row"><div class="grow"><b>Minecraft folder</b><small>%APPDATA%\.telly</small></div><button class="btn btn-secondary" data-action="open-game-folder">Open</button></div><div class="row"><div class="grow"><b>Resource packs</b><small>Open the local resourcepacks folder</small></div><button class="btn btn-secondary" data-action="open-resource-folder">Open</button></div></div>
    <div class="card"><h3>Recording and streaming defaults</h3><div class="field"><label>RECORDING QUALITY</label><select id="setting-quality" class="select"><option value="high" ${obs.recordQuality==='high'?'selected':''}>High</option><option value="balanced" ${obs.recordQuality==='balanced'?'selected':''}>Balanced</option><option value="compact" ${obs.recordQuality==='compact'?'selected':''}>Smaller file</option></select></div><div class="field"><label>STREAM BITRATE (KBPS)</label><input id="setting-bitrate" type="number" class="input" min="1000" max="50000" value="${Number(obs.bitrate)||6000}"></div><div class="form-grid"><div class="field"><label>RECORD HOTKEY</label><input id="hotkey-record" class="input" value="${esc(hk.record||'F9')}" placeholder="F9"></div><div class="field"><label>STREAM HOTKEY</label><input id="hotkey-stream" class="input" value="${esc(hk.stream||'F10')}" placeholder="F10"></div></div><button class="btn btn-primary" data-action="save-studio-settings">Save studio settings</button><p class="muted">Hotkeys are global shortcuts while TELLY is open. F9 toggles recording; F10 toggles streaming, after OBS is connected.</p></div>
    <div class="card"><h3>OBS WebSocket connection</h3><div class="row"><span class="muted">Host</span><b>${esc(obs.host||'127.0.0.1')}</b></div><div class="row"><span class="muted">Port</span><b>${Number(obs.port)||4455}</b></div><button class="btn btn-secondary" data-page="studio">Open Record & Stream</button></div></div>`;
  $('#language-search')?.addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();$$('[data-language-code]').forEach(option=>{option.hidden=!!q&&!option.dataset.search.includes(q);});});
}
function renderAbout(){
  area.innerHTML=`${heading('ABOUT TELLY','About TELLY','A Minecraft Java launcher and client environment.')}
    <div class="about-hero"><div class="about-mark"><img src="assets/telly-mark.png" alt="TELLY" /></div><div><h2>Welcome to TELLY CLIENT</h2><p>Welcome to TELLY! We hope you enjoy your time with our client and community.</p></div></div>
    <div class="grid2" style="margin-top:16px">${card('Product information',`<div class="row"><span class="muted">Product</span><b>TELLY Client</b></div><div class="row"><span class="muted">Client version</span><b>1.0.9</b></div><div class="row"><span class="muted">Platform</span><b>Windows 10 / 11 · 64-bit</b></div>`)}${card('Compatibility and credits',`<p class="muted">TELLY is an independent project. Minecraft belongs to Mojang Studios / Microsoft. Screenshots used in the version picker are actual Minecraft gameplay images, not AI-generated illustrations; credits are included in ASSET-CREDITS.md.</p>`)}</div>`;
}

// Delegated click actions. Listen on document so sidebar and topbar buttons work too.
document.addEventListener('click',async e=>{
  const target=e.target instanceof Element?e.target:null;if(!target)return;
  if(target.closest('#theme-audio-toggle')){e.preventDefault();toggleSeasonalSound();return;}
  const languageOption=target.closest('[data-language-code]');
  if(languageOption){
    e.preventDefault();
    const code=languageOption.dataset.languageCode;
    if(TELLY_LANGUAGES.some(x=>x.code===code)&&code!==(appState.uiLanguage||'en')){
      await save({uiLanguage:code});
      await render();
      const chosen=currentLanguage();notify(`TELLY language changed to ${chosen.name}.`);
    }
    return;
  }
  const page=target.closest('[data-page]');if(page){e.preventDefault();try{await go(page.dataset.page);}catch(err){notify(err.message||String(err));}return;}
  const theme=target.closest('[data-theme]');if(theme){
    const nextTheme=theme.dataset.theme;
    appState={...appState,theme:nextTheme};
    if(appState?.seasonalSound!==false){ambienceUnlocked=true;startThemeAmbience(nextTheme);}else stopThemeAmbience();
    await save({theme:nextTheme});renderSettings();notify(`Theme changed to ${themeLabel(nextTheme)}.`);return;
  }
  const cat=target.closest('[data-version-category]');if(cat){versionCategory=cat.dataset.versionCategory==='release'?'release':'telly';renderVersions();return;}
  const tellyGrp=target.closest('[data-toggle-telly-group]');if(tellyGrp){const key=`telly-${tellyGrp.dataset.toggleTellyGroup}`;expandedVersionGroup=expandedVersionGroup===key?'':key;renderTellyVersionGroups();return;}
  const grp=target.closest('[data-toggle-version-group]');if(grp){expandedVersionGroup=expandedVersionGroup===grp.dataset.toggleVersionGroup?'':grp.dataset.toggleVersionGroup;renderVersionGroups();return;}
  const btn=target.closest('[data-action]');if(!btn)return;
  const action=btn.dataset.action;
  try{
    if(action==='skin-walk-toggle'){
      skinWalkActive=!skinWalkActive;
      if(skinViewer) { skinViewer.animation=skinWalkActive?new window.skinview3d.WalkingAnimation():null; if(skinWalkActive&&skinViewer.animation)skinViewer.animation.speed=1.2; }
      btn.textContent=skinWalkActive?'■ Stop walking':'▶ Walk animation';
      notify(skinWalkActive?'Skin walking animation enabled.':'Skin animation stopped.');
    }else if(action==='crosshair-pen'){crosshairTool='pen';notify('Pixel pen selected.')
    }else if(action==='crosshair-eraser'){crosshairTool='eraser';notify('Pixel eraser selected.');
    }else if(action==='crosshair-preset'){drawCrosshairPreset(btn.dataset.preset);notify(`${btn.dataset.preset} preset loaded.`);
    }else if(action==='crosshair-clear'){const c=$('#crosshair-canvas');if(c){const ctx=c.getContext('2d');crosshairUndoStack.push(ctx.getImageData(0,0,16,16));if(crosshairUndoStack.length>40)crosshairUndoStack.shift();ctx.clearRect(0,0,16,16);paintCrosshairPreview();}notify('Crosshair canvas cleared.');
    }else if(action==='crosshair-undo'){const c=$('#crosshair-canvas'),ctx=c?.getContext('2d'),image=crosshairUndoStack.pop();if(ctx&&image){ctx.putImageData(image,0,0);paintCrosshairPreview();}else notify('Nothing to undo.');
    }else if(action==='crosshair-save'){const c=$('#crosshair-canvas');if(!c)throw new Error('Crosshair canvas is not available.');const perf={...appState.performance,crosshairPng:c.toDataURL('image/png'),crosshairColor:$('#crosshair-color').value,crosshairSize:Number($('#crosshair-size').value),crosshairEraserSize:Number($('#crosshair-eraser-size').value),crosshairDisplaySize:Number($('#crosshair-display-size').value),crosshairSpeed:Number($('#crosshair-speed').value)};await save({performance:perf});notify('16×16 crosshair design saved locally.');
    }else if(action==='launch-home'){
      if(!activeAccount())throw new Error('First add a TELLY account in Accounts.');
      if(!appState.selectedVersion)throw new Error('Choose a Minecraft version in Versions first.');
      launchProgressValue=0;gameLaunchPending=true;$('#game-status').textContent='Launching';$('#game-console').textContent+='\nPreparing launch…';$('#game-progress')?.remove();if(btn){btn.disabled=true;btn.textContent='LAUNCHING…';}
      try{await window.telly.launchGame({version:appState.selectedVersion,type:appState.versionType,loader:appState.modLoader||'vanilla'});}catch(error){gameLaunchPending=false;if(btn){btn.disabled=false;btn.textContent='▶  LAUNCH MINECRAFT';}throw error;}
    }else if(action==='console-copy'){
      await window.telly.copyText(consoleHistory.map(entry=>entry.text).join('\n'));notify('Console output copied.');
    }else if(action==='console-export'){
      const result=await window.telly.exportLaunchLogs();if(!result.canceled)notify(`Diagnostic logs exported: ${result.filePath}`);
    }else if(action==='console-open-folder'){
      await window.telly.openLaunchLogFolder();notify('TELLY log folder opened.');
    }else if(action==='console-clear'){
      consoleHistory=[];renderConsoleOutput();notify('Console view cleared. Saved log files were not deleted.');
    }else if(action==='copy-server'){
      await window.telly.copyText(btn.dataset.address);notify('Server address copied.');
    }else if(action==='add-server'){
      const name=$('#server-name').value.trim(),address=$('#server-address').value.trim();const nameError=$('#server-name-error');if(name.length>30){if(nameError){nameError.textContent='Server name cannot be longer than 30 characters.';nameError.classList.add('visible');}throw new Error('Server name cannot be longer than 30 characters.');}if(!address)throw new Error('Enter a server address.');
      const servers=[...appState.servers,{id:`server-${Date.now()}`,name:name||'My Minecraft Server',address}];await save({servers});renderServers();notify('Server added.');
    }else if(action==='remove-server'){
      await save({servers:appState.servers.filter(s=>s.id!==btn.dataset.id)});renderServers();notify('Server removed.');
    }else if(action==='ping-server'){
      const s=appState.servers.find(x=>x.id===btn.dataset.id);if(s)await pingServerCard(s);
    }else if(action==='add-microsoft-account'){
      const result=await window.telly.addMicrosoftAccount();
      if(result?.cancelled){notify('Microsoft sign-in was cancelled.');}
      else{appState=result;setNav();renderAccounts();notify('Microsoft account added and selected.');}
    }else if(action==='add-offline-account'){
      appState=await window.telly.addOfflineAccount($('#offline-username').value.trim());setNav();renderAccounts();notify('Offline Minecraft account added and selected.');
    }else if(action==='save-telly-profile'){
      const name=$('#telly-profile-name').value.trim();if(!name)throw new Error('Enter a TELLY cosmetic profile name.');await save({tellyProfile:{...appState.tellyProfile,name:name.slice(0,24)}});renderAccounts();notify('TELLY cosmetic profile saved separately from Minecraft login.');
    }else if(action==='activate-account'){
      appState=await window.telly.activateAccount(btn.dataset.id);setNav();renderAccounts();notify('Account switched.');
    }else if(action==='remove-account'){
      appState=await window.telly.removeAccount(btn.dataset.id);setNav();renderAccounts();notify('Account removed.');
    }else if(action==='select-telly-version'){
      const full=TELLY_FULL_CLIENT_VERSIONS.has(btn.dataset.version);
      const legacyBridge=TELLY_LEGACY_SERVER_VERSIONS.has(btn.dataset.version);
      if(btn.dataset.versionType!=='release')throw new Error('TELLY only allows official stable Minecraft releases from 1.8 onward.');
      const selection=(full||legacyBridge)
        ? {selectedVersion:btn.dataset.version,versionType:'telly',modLoader:'fabric'}
        : {selectedVersion:btn.dataset.version,versionType:'release',modLoader:'vanilla'};
      await save(selection);$('#selected-version-name').textContent=(full||legacyBridge)?`TELLY ${btn.dataset.version}`:btn.dataset.version;renderTellyVersionGroups();renderInstalledVersions();
      notify(full?`TELLY ${btn.dataset.version} selected. The full in-game PvP core will be installed.`:legacyBridge?'TELLY Legacy Server Mode selected. It runs the full 1.21.1 client and installs the 1.8.9 protocol bridge.':'This Minecraft version is selected in the standard profile; it does not have a native TELLY core.');
    }else if(action==='select-version'){ 
      await save({selectedVersion:btn.dataset.version,versionType:btn.dataset.type});$('#selected-version-name').textContent=btn.dataset.version;renderVersionGroups();renderInstalledVersions();notify(`${btn.dataset.version} selected. Launch it from Home.`);
    }else if(action==='reload-versions'){
      versionCache=[];versionLoadPromise=null;versionSource='official';await ensureVersions(true);notify(versionSource==='official'?'Official version list refreshed.':'Showing the bundled offline version list.');
    }else if(action==='refresh-installed-versions'){
      await renderInstalledVersions();
    }else if(action==='remove-installed-version'){
      if(!confirm(`Permanently remove Minecraft ${btn.dataset.version} files? World saves and resource packs are kept.`))return;await window.telly.removeInstalledVersion(btn.dataset.version);await renderInstalledVersions();notify(`Minecraft ${btn.dataset.version} removed.`);
    }else if(action==='select-skin-preview'){
      previewSkinId=btn.dataset.id;renderSkins();
    }else if(action==='aparat-help'){
      await window.telly.openUrl('https://support.aparat.com/kb/articles/pdf/article-49#page=6');
    }else if(action==='set-avatar-skin'){
      await save({activeSkinId:btn.dataset.id});previewSkinId=btn.dataset.id;renderSkins();setNav();notify('Account avatar updated with this skin.');
    }else if(action==='remove-skin'){
      appState=await window.telly.removeSkin(btn.dataset.id);headPreviewCache.delete(`skin:${btn.dataset.id}`);if(previewSkinId===btn.dataset.id)previewSkinId=appState.skins[0]?.id||'';setNav();renderSkins();notify('Skin removed.');
    }else if(action==='import-skin'){
      appState=await window.telly.importSkin();setNav();renderSkins();notify('Skin imported.');
    }else if(action==='import-resource'){
      appState=await window.telly.importResourcePack();setNav();renderResources();notify('Resource pack imported.');
    }else if(action==='open-game-folder'){
      await window.telly.openFolder('game');
    }else if(action==='open-resource-folder'){
      await window.telly.openFolder('resourcepacks');
    }else if(action==='download-resource'){
      btn.disabled=true;btn.textContent='Downloading…';const result=await window.telly.downloadResourcePack(btn.dataset.id);appState=await window.telly.getState();renderResources();notify(`Downloaded ${result.name}.`);
    }else if(action==='search-resources'){
      await searchResources($('#resource-search').value.trim());
    }else if(action==='search-mods'){
      await searchMods($('#mod-search').value.trim());
    }else if(action==='download-mod'){
      btn.disabled=true;btn.textContent='Downloading…';const result=await window.telly.downloadMod(btn.dataset.id);await renderInstalledMods();notify(`Downloaded ${result.name} to the mods folder.`);
    }else if(action==='refresh-installed-mods'){
      await renderInstalledMods();
    }else if(action==='toggle-installed-mod'){
      await window.telly.toggleMod(btn.dataset.name);await renderInstalledMods();notify('Mod state updated.');
    }else if(action==='remove-installed-mod'){
      if(!confirm(`Remove ${btn.dataset.name} from the TELLY mods folder?`))return;await window.telly.removeMod(btn.dataset.name);await renderInstalledMods();notify('Mod removed.');
    }else if(action==='open-url'){
      await window.telly.openUrl(btn.dataset.url);
    }else if(action==='export-profile'){
      const result=await window.telly.exportProfile({name:$('#profile-name').value.trim()||'TELLY Profile'});if(!result.cancelled)notify(`Profile exported: ${result.name}`);
    }else if(action==='import-profile'){
      const result=await window.telly.importProfile();if(!result.cancelled){appState=result.state;setNav();renderProfiles();notify('Profile imported.');}
    }else if(action==='save-performance'){
      const fpsValue=Number($('#perf-fps').value);if(!Number.isFinite(fpsValue)||fpsValue<30||fpsValue>500)throw new Error('FPS must be between 30 and 500.');const perf={...appState.performance,renderDistance:Number($('#perf-render').value),simulationDistance:Number($('#perf-simulation').value),maxFps:fpsValue,graphics:$('#perf-graphics').value,particles:$('#perf-particles').value,entityDistance:Number($('#perf-entity').value),fov:Number($('#perf-fov').value),mouseSensitivity:Number($('#perf-sensitivity').value),gamma:Number($('#perf-gamma').value),attackIndicator:Number($('#perf-attack-indicator').value),guiScale:Number($('#perf-gui-scale').value),mipmapLevels:Number($('#perf-mipmap').value),biomeBlend:Number($('#perf-biome').value)};
      $$('[data-perf]').forEach(x=>perf[x.dataset.perf]=x.checked);await save({performance:perf});notify('Performance settings saved for next launch.');
    }else if(action==='save-ram'){
      const min=2,maxAllowed=Math.max(2,Math.min(64,Math.floor((Number(systemInfo.totalMemoryGB)||8)-2))),max=Number($('#ram-max').value);if(!Number.isFinite(max)||max<2||max>maxAllowed)throw new Error(`RAM must be between 2 and ${maxAllowed} GB for this PC.`);await save({memoryMin:min,memoryMax:max});notify('RAM allocation saved.');
    }else if(action==='save-default-skin-model'){
      await save({defaultSkinModel:$('#default-skin-model').value==='alex'?'alex':'steve'});setNav();renderSettings();notify('Default Steve/Alex skin saved.');
    }else if(action==='save-brightness'){
      await save({brightness:Number($('#brightness-range').value)});applyTheme();notify('Brightness saved.');
    }else if(action==='save-saturation'){
      await save({saturation:Number($('#saturation-range').value)});applyTheme();notify('Theme color saturation saved.');
    }else if(action==='save-ambience-volume'){
      const value=Number($('#ambience-volume-range').value);await save({ambienceVolume:value});updateAmbienceVolume(value);if(appState.seasonalSound!==false){ambienceUnlocked=true;startThemeAmbience(appState.theme);}notify('Background sound volume saved.');
    }else if(action==='choose-java'){
      const java=await window.telly.chooseJava();if(java){await save({javaPath:java});renderSettings();notify('Java runtime path saved.');}
    }else if(action==='save-studio-settings'){
      const obs={...appState.obs,recordQuality:$('#setting-quality').value,bitrate:Number($('#setting-bitrate').value)};const hotkeys={record:$('#hotkey-record').value.trim(),stream:$('#hotkey-stream').value.trim()};
      await save({obs,hotkeys});const result=await window.telly.registerShortcuts(hotkeys);notify(`Studio settings saved. Hotkeys: record ${result.record?'OK':'unavailable'}, stream ${result.stream?'OK':'unavailable'}.`);
    }else if(action==='obs-connect'){
      const result=await window.telly.obsConnect({host:$('#obs-host').value.trim(),port:Number($('#obs-port').value),password:$('#obs-password').value});studioStatus={connected:true,obsVersion:result.obsVersion};try{studioStatus={...studioStatus,...await window.telly.obsStatus()};}catch{}renderStudio();notify(`Connected to OBS ${result.obsVersion}.`);
    }else if(action==='obs-disconnect'){
      await window.telly.obsDisconnect();studioStatus=null;renderStudio();notify('OBS disconnected.');
    }else if(action==='obs-refresh'){
      studioStatus={connected:true,...await window.telly.obsStatus()};renderStudio();notify('OBS status refreshed.');
    }else if(action==='record-start'||action==='record-stop'){
      const result=await window.telly.obsRecord(action==='record-start'?'start':'stop');studioStatus={...(studioStatus||{}),connected:true,record:result};renderStudio();notify(action==='record-start'?'Recording started.':'Recording stopped.');
    }else if(action==='stream-configure'){
      const result=await window.telly.obsStream({action:'configure',server:$('#stream-server').value.trim(),key:$('#stream-key').value});notify('Stream destination saved in secure storage.');
    }else if(action==='stream-start'||action==='stream-stop'){
      const result=await window.telly.obsStream({action:action==='stream-start'?'start':'stop'});studioStatus={...(studioStatus||{}),connected:true,stream:result};renderStudio();notify(action==='stream-start'?'Stream started.':'Stream stopped.');
    }else if(action==='record-folder'){
      const folder=await window.telly.chooseFolder();if(folder){await window.telly.obsSetRecordDir(folder);await save({obs:{...appState.obs,recordPath:folder}});renderStudio();notify('Recording folder updated in OBS.');}
    }else if(action==='set-obs-scene'){
      await window.telly.obsSetScene(btn.dataset.scene);studioStatus={...studioStatus,currentScene:btn.dataset.scene};notify(`OBS scene changed to ${btn.dataset.scene}.`);
    }else if(action==='obs-apply-video'){
      const [w,h]=$('#obs-resolution').value.split('x').map(Number),fps=Number($('#obs-fps').value),bitrate=Number($('#obs-bitrate').value),quality=$('#obs-quality').value;
      await window.telly.obsSetVideo({baseWidth:w,baseHeight:h,outputWidth:w,outputHeight:h,fpsNumerator:fps,fpsDenominator:1});
      let bitrateResult={applied:false};try{bitrateResult=await window.telly.obsSetBitrate(bitrate);}catch{}
      await save({obs:{...appState.obs,width:w,height:h,fps,bitrate,recordQuality:quality}});
      notify(bitrateResult.applied?'Video settings and stream bitrate sent to OBS.':'Resolution/FPS applied; bitrate saved as a target. Check OBS Output settings if needed.');
    }
  }catch(err){notify(err.message||String(err));}
}, true);

// Search and slider input: debounce remote catalog calls, avoid network work on every keystroke.

document.addEventListener('change',async e=>{if(e.target?.id==='mod-loader-select'){if(versionCategory==='telly'){e.target.value='fabric';return;}try{appState=await window.telly.patchState({modLoader:e.target.value});notify(`Mod loader set to ${e.target.options[e.target.selectedIndex].text}.`);}catch(error){notify(error.message,'error');}}});

document.addEventListener('input',e=>{
  if(e.target.id==='version-search'){versionSearch=e.target.value;if(versionCategory==='telly')renderTellyVersionGroups();else renderVersionGroups();}
  if(e.target.id==='resource-search'){clearTimeout(searchTimers.resources);searchTimers.resources=setTimeout(()=>searchResources(e.target.value.trim()),450);}
  if(e.target.id==='mod-search'){clearTimeout(searchTimers.mods);searchTimers.mods=setTimeout(()=>searchMods(e.target.value.trim()),500);}
  if(e.target.id==='perf-render')$('#rd-value').textContent=`${e.target.value} CHUNKS`;
  if(e.target.id==='perf-simulation')$('#sd-value').textContent=`${e.target.value} CHUNKS`;
  if(e.target.id==='perf-entity')$('#entity-value').textContent=`${e.target.value}%`;
  if(e.target.id==='perf-fov')$('#fov-value').textContent=`${e.target.value}°`;
  if(e.target.id==='perf-sensitivity')$('#sensitivity-value').textContent=`${e.target.value}%`;
  if(e.target.id==='perf-gamma')$('#gamma-value').textContent=`${e.target.value}%`;
  if(e.target.id==='perf-fps-range'){const n=$('#perf-fps');if(n)n.value=e.target.value;$('#fps-value').textContent=e.target.value;}
  if(e.target.id==='perf-fps'){const r=$('#perf-fps-range');const v=Math.max(30,Math.min(500,Number(e.target.value)||30));if(r)r.value=String(v);$('#fps-value').textContent=v;}
  if(e.target.id==='brightness-range')$('#brightness-value').textContent=`${e.target.value}%`;
  if(e.target.id==='saturation-range')$('#saturation-value').textContent=`${e.target.value}%`;
  if(e.target.id==='ambience-volume-range'){$('#ambience-volume-value').textContent=`${e.target.value}%`;updateAmbienceVolume(e.target.value);}
  if(e.target.id==='crosshair-size')$('#crosshair-size-value').textContent=`${e.target.value}px`;
  if(e.target.id==='crosshair-eraser-size')$('#crosshair-eraser-value').textContent=`${e.target.value}px`;
  if(e.target.id==='crosshair-display-size'){$('#crosshair-display-value').textContent=`${e.target.value}px`;paintCrosshairPreview();}
  if(e.target.id==='crosshair-speed'){$('#crosshair-speed-value').textContent=`${e.target.value}%`;paintCrosshairPreview();}
  if(e.target.id==='ram-max-range'){const n=$('#ram-max');if(n)n.value=e.target.value;$('#ram-value').textContent=`${e.target.value} GB`;}
  if(e.target.id==='ram-max'){const r=$('#ram-max-range');const max=Number(r?.max)||64;const v=Math.max(2,Math.min(max,Number(e.target.value)||2));if(r)r.value=String(v);$('#ram-value').textContent=`${v} GB`;}
  if(e.target.id==='server-name'){
    const over=e.target.value.length>30;const hint=$('#server-name-error');
    if(hint){hint.textContent=over?'Server names cannot be longer than 30 characters.':'';hint.classList.toggle('visible',over);}
    e.target.setCustomValidity(over?'Server names cannot be longer than 30 characters.':'');
  }
});

document.addEventListener('change',async e=>{
  try{
    if(e.target.dataset.packToggle){const packs=appState.resourcePacks.map(p=>p.id===e.target.dataset.packToggle?{...p,enabled:e.target.checked}:p);await save({resourcePacks:packs});}
    if(e.target.dataset.audioMute){await window.telly.obsMute({name:e.target.dataset.audioMute,muted:e.target.checked});if(studioStatus?.inputs){studioStatus.inputs=studioStatus.inputs.map(i=>i.inputName===e.target.dataset.audioMute?{...i,inputMuted:e.target.checked}:i);}notify(`${e.target.dataset.audioMute}: ${e.target.checked?'muted':'unmuted'}.`);}
    if(e.target.dataset.audioVolume){const value=Number(e.target.value)/100;await window.telly.obsVolume({name:e.target.dataset.audioVolume,volume:value});if(studioStatus?.inputs){studioStatus.inputs=studioStatus.inputs.map(i=>i.inputName===e.target.dataset.audioVolume?{...i,inputVolumeMul:value}:i);}notify(`${e.target.dataset.audioVolume}: volume ${Math.round(value*100)}%.`);}
    if(e.target.id==='obs-scene-select'){const apply=$('#apply-obs-scene');if(apply)apply.dataset.scene=e.target.value;}
    if(e.target.id==='seasonal-sound-setting'){
      const enabled=e.target.checked;
      appState={...appState,seasonalSound:enabled};
      if(enabled){ambienceUnlocked=true;startThemeAmbience(appState?.theme);}else stopThemeAmbience();
      await save({seasonalSound:enabled});updateThemeSoundButton();notify(`Theme ambience ${enabled?'enabled':'muted'}.`);
    }
    if(e.target.id==='stream-platform'){
      const presets={Twitch:'rtmp://live.twitch.tv/app',YouTube:'rtmp://a.rtmp.youtube.com/live2',Kick:'rtmps://fa723fc1b171.global-contribute.live-video.net/app',Aparat:'rtmp://rtmp.cdn.asset.aparat.com:443/event','Custom RTMP':''};
      if($('#stream-server')){
        const field=$('#stream-server');
        const knownDefaults=Object.values(presets).filter(Boolean);
        if(!field.value.trim()||knownDefaults.includes(field.value.trim()))field.value=presets[e.target.value]||'';
      }
      updateStreamPlatformUI();
      await save({obs:{...appState.obs,platform:e.target.value}});
    }
  }catch(err){notify(err.message||String(err));}
});

window.telly.on('game:log',line=>{const text=String(line??'');pushConsoleLine(text,/(error|failed|exception|fatal|crash)/i.test(text)?'error':'info');});
window.telly.on('game:phase',phase=>{if(gameLaunchPending&&$('#game-status'))$('#game-status').textContent='Launching';const label=phase?.label?`${phase.label}${Number.isFinite(Number(phase.percent))?` · ${Math.round(Number(phase.percent))}%`:''}`:'Launch progress updated';pushConsoleLine(`[PHASE] ${label}`);$('#game-progress')?.remove();if(phase?.reset===true){launchProgressValue=0;downloadLogBuckets.clear();}});
window.telly.on('game:download-status',p=>{
  const percent=Math.max(0,Math.min(100,Math.round(Number(p?.percent)||0)));
  const fmt=n=>{n=Math.max(0,Number(n)||0);if(n>=1073741824)return `${(n/1073741824).toFixed(2)} GB`;if(n>=1048576)return `${(n/1048576).toFixed(1)} MB`;if(n>=1024)return `${(n/1024).toFixed(1)} KB`;return `${Math.round(n)} B`;};
  const monitor=$('#download-monitor'); if(monitor)monitor.classList.add('active');
  const file=$('#download-file'); if(file)file.textContent=p?.filename||'Preparing files';
  if(p?.overall!==false){
    const label=$('#download-label'); if(label)label.textContent=`${p?.type||'Game'} · ${p?.complete?'Complete':'Downloading'}`;
    const pct=$('#download-percent'); if(pct)pct.textContent=`${percent}%`;
    const fill=$('#download-monitor-fill'); if(fill)fill.style.width=`${percent}%`;
    const amount=$('#download-amount'); if(amount)amount.textContent=`Downloaded: ${fmt(p?.downloadedBytes)} / ${Number(p?.totalBytes)>0?fmt(p.totalBytes):'Size unknown'}`;
    const speed=$('#download-speed'); if(speed)speed.textContent=`Speed: ${fmt(p?.speedBytesPerSecond)}/s`;
    const eta=$('#download-eta'); if(eta){const total=Number(p?.totalBytes)||0,done=Number(p?.downloadedBytes)||0,rate=Number(p?.speedBytesPerSecond)||0;const left=Math.max(0,total-done);let label='Time left: estimating…';if(p?.complete||percent>=100||left===0&&total>0)label='Time left: 0s';else if(total>0&&rate>0){let sec=Math.ceil(left/rate);if(sec>=3600)label=`Time left: ${Math.floor(sec/3600)}h ${Math.floor((sec%3600)/60)}m`;else if(sec>=60)label=`Time left: ${Math.floor(sec/60)}m ${sec%60}s`;else label=`Time left: ${sec}s`;}eta.textContent=label;}
  }
  const key=`${p?.type||'game'}:${p?.filename||'file group'}`;const bucket=percent===100?4:Math.floor(percent/25);const previous=downloadLogBuckets.get(key);if(previous!==bucket){downloadLogBuckets.set(key,bucket);if(downloadLogBuckets.size>3000)downloadLogBuckets.clear();pushConsoleLine(`[DOWNLOAD] ${p?.type||'game files'} · ${p?.filename||'file group'} · ${percent}% · ${fmt(p?.speedBytesPerSecond)}/s`);}
});
window.telly.on('game:started',d=>{gameLaunchPending=false;gameHasLaunched=true;lastLaunchError='';lastLaunchInfo=d||null;launchProgressValue=100;$('#game-progress')?.remove();if($('#game-status'))$('#game-status').textContent='Launched';const launchButton=$('[data-action="launch-home"]');if(launchButton){launchButton.disabled=true;launchButton.textContent='✓  LAUNCHED';}pushConsoleLine(`[SUCCESS] Launched Minecraft ${d?.version||''} · ${d?.username||''} · ${d?.loader||'Vanilla'}`);notify('Minecraft launched.');});
window.telly.on('game:closed',code=>{gameLaunchPending=false;gameHasLaunched=false;lastLaunchInfo=null;if($('#game-status'))$('#game-status').textContent=`Closed · exit code ${code}`;const launchButton=$('[data-action="launch-home"]');if(launchButton){launchButton.disabled=false;launchButton.textContent='▶  LAUNCH MINECRAFT';}pushConsoleLine(`[INFO] Minecraft closed normally (exit code ${code}).`);});
window.telly.on('game:error',m=>{gameLaunchPending=false;gameHasLaunched=false;lastLaunchInfo=null;lastLaunchError=String(m??'Unknown launch error');if($('#game-status'))$('#game-status').textContent='Launch failed';const launchButton=$('[data-action="launch-home"]');if(launchButton){launchButton.disabled=false;launchButton.textContent='▶  LAUNCH MINECRAFT';}notify('Launch failed. Opening Console with the diagnostic report.');(async()=>{await loadConsoleHistory();pushConsoleLine(`[ERROR] ${lastLaunchError}`,'error');if(currentPage==='home'){currentPage='console';setNav();}await renderConsole();})().catch(error=>notify(`Could not open Console: ${error.message||error}`));});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(themeFxFrame){cancelAnimationFrame(themeFxFrame);themeFxFrame=0;}if(cursorFxFrame){cancelAnimationFrame(cursorFxFrame);cursorFxFrame=0;}if(ambienceContext?.state==='running')ambienceContext.suspend().catch(()=>{});}else if(appState){startThemeEffects(appState.theme||'violet-night');startCursorEffects();if(ambienceUnlocked&&appState.seasonalSound!==false)startThemeAmbience(appState.theme||'violet-night');}});
function updateTellyClock(){const el=$('#telly-clock');if(!el)return;const now=new Date();const day=new Intl.DateTimeFormat(undefined,{weekday:'short'}).format(now).toUpperCase();const date=new Intl.DateTimeFormat(undefined,{day:'2-digit',month:'short'}).format(now).toUpperCase();const time=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit'}).format(now);el.textContent=`${day} · ${date}  /  ${time}`;}
setInterval(updateTellyClock,30000);updateTellyClock();
document.addEventListener('pointerdown',()=>{if(!ambienceUnlocked){ambienceUnlocked=true;if(appState?.seasonalSound!==false)startThemeAmbience(appState?.theme);}}, {once:true,passive:true});
window.addEventListener('beforeunload',()=>{stopThemeAmbience(false);if(ambienceContext)ambienceContext.close().catch(()=>{});if(themeFxFrame)cancelAnimationFrame(themeFxFrame);if(cursorFxFrame)cancelAnimationFrame(cursorFxFrame);});
bindVisualInteractions();
window.addEventListener('blur',()=>{cursorFxLastPoint=null;});
(async()=>{
  try{appState=await window.telly.getState();try{systemInfo=await window.telly.getSystemInfo();}catch{}await render();ensureVersions();}
  catch(e){notify(`TELLY startup error: ${e.message}`);}
})();
