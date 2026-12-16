/* ============================================================
   墨韵诗心 · 首页「名篇撷英」定时轮换
   ------------------------------------------------------------
   规则：
   1. 一天分三段：清晨（05:00–10:59）、日中（11:00–16:59）、入夜（17:00–次日 04:59）；
   2. 每到一段就整体换一批，同一段里三张卡片的题材与时段相合
      （入夜多为月色、夜泊、怀人之作，例如《静夜思》）；
   3. 同一天内三张卡片互不重复；跨天换新，并把最近出现过的篇目记在
      localStorage 里，尽量不重样，直到池子轮完一轮；
   4. 若当天正好是二十四节气之一，第一张卡片固定为该节气的应景诗。
   ============================================================ */
(function () {
    "use strict";

    var grid = document.getElementById("featuredGrid");
    var metaBox = document.getElementById("featuredMeta");
    if (!grid) return;

    /* ------------------------------------------------------------
       诗词池：times 标记适合的时段（morning / noon / evening）
       ------------------------------------------------------------ */
    var POOL = [
        {
            title: "春晓", author: "孟浩然", dynasty: "唐", genre: "五言绝句",
            times: ["morning"],
            lines: ["春眠不觉晓，处处闻啼鸟。", "夜来风雨声，花落知多少。"],
            bg: "孟浩然隐居鹿门山时所作。春夜风雨、晨起闻鸟，诗人于闲适中写惜春之情，语浅而意远。"
        },
        {
            title: "早发白帝城", author: "李白", dynasty: "唐", genre: "七言绝句",
            times: ["morning"],
            lines: ["朝辞白帝彩云间，千里江陵一日还。", "两岸猿声啼不住，轻舟已过万重山。"],
            bg: "乾元二年（759）李白因永王事流放夜郎，行至白帝城遇赦，旋即放舟东下，写下此诗，轻快之情溢于言表。"
        },
        {
            title: "望天门山", author: "李白", dynasty: "唐", genre: "七言绝句",
            times: ["morning"],
            lines: ["天门中断楚江开，碧水东流至此回。", "两岸青山相对出，孤帆一片日边来。"],
            bg: "开元十三年（725）李白初出蜀东游，舟过当涂天门山，见江流回旋、青山对峙，遂有此作。"
        },
        {
            title: "晓出净慈寺送林子方", author: "杨万里", dynasty: "宋", genre: "七言绝句",
            times: ["morning", "noon"],
            lines: ["毕竟西湖六月中，风光不与四时同。", "接天莲叶无穷碧，映日荷花别样红。"],
            bg: "杨万里送友人林子方赴福州任，清晨出净慈寺，见西湖六月荷色，以诗相赠。"
        },
        {
            title: "早春呈水部张十八员外", author: "韩愈", dynasty: "唐", genre: "七言绝句",
            times: ["morning"],
            lines: ["天街小雨润如酥，草色遥看近却无。", "最是一年春好处，绝胜烟柳满皇都。"],
            bg: "长庆三年（823）韩愈任吏部侍郎，约友人张籍游春未果，遂写此诗相赠，专写早春细雨与初生草色。"
        },
        {
            title: "咏柳", author: "贺知章", dynasty: "唐", genre: "七言绝句",
            times: ["morning"],
            lines: ["碧玉妆成一树高，万条垂下绿丝绦。", "不知细叶谁裁出，二月春风似剪刀。"],
            bg: "贺知章晚年归乡时所作，借柳枝新绿咏早春二月，以“剪刀”喻春风，轻巧传神。"
        },
        {
            title: "清明", author: "杜牧", dynasty: "唐", genre: "七言绝句",
            times: ["morning"],
            lines: ["清明时节雨纷纷，路上行人欲断魂。", "借问酒家何处有，牧童遥指杏花村。"],
            bg: "写清明时节行旅之人的凄迷心绪，以“雨纷纷”起笔，借牧童一指收束，含蓄不尽。"
        },
        {
            title: "春日", author: "朱熹", dynasty: "宋", genre: "七言绝句",
            times: ["morning", "noon"],
            lines: ["胜日寻芳泗水滨，无边光景一时新。", "等闲识得东风面，万紫千红总是春。"],
            bg: "朱熹春日泗水之滨寻芳之作，以万紫千红写春之生机，也暗含其“寻源”的理趣。"
        },
        {
            title: "秋词", author: "刘禹锡", dynasty: "唐", genre: "七言绝句",
            times: ["morning", "noon"],
            lines: ["自古逢秋悲寂寥，我言秋日胜春朝。", "晴空一鹤排云上，便引诗情到碧霄。"],
            bg: "刘禹锡被贬朗州时所作，一反悲秋旧调，以晴空鹤飞写秋日爽朗，见其倔强心气。"
        },
        {
            title: "梅花", author: "王安石", dynasty: "宋", genre: "五言绝句",
            times: ["morning"],
            lines: ["墙角数枝梅，凌寒独自开。", "遥知不是雪，为有暗香来。"],
            bg: "王安石晚年退居钟山时所作，借墙角寒梅写孤高自守，白梅似雪而暗香自见。"
        },
        {
            title: "蒹葭", author: "佚名（《诗经·秦风》）", dynasty: "先秦", genre: "四言诗",
            times: ["morning", "evening"],
            lines: ["蒹葭苍苍，白露为霜。所谓伊人，在水一方。", "溯洄从之，道阻且长。溯游从之，宛在水中央。"],
            bg: "《诗经·秦风》名篇，写秋晨白露中追寻“伊人”而不得，朦胧悠远，是怀人诗的重要源头。"
        },
        {
            title: "山亭夏日", author: "高骈", dynasty: "唐", genre: "七言绝句",
            times: ["noon"],
            lines: ["绿树阴浓夏日长，楼台倒影入池塘。", "水晶帘动微风起，满架蔷薇一院香。"],
            bg: "晚唐高骈夏日山亭纳凉之作，写绿阴、池影、水晶帘与满架蔷薇，静中自有凉意。"
        },
        {
            title: "四时田园杂兴（其二十五）", author: "范成大", dynasty: "宋", genre: "七言绝句",
            times: ["noon"],
            lines: ["梅子金黄杏子肥，麦花雪白菜花稀。", "日长篱落无人过，惟有蜻蜓蛱蝶飞。"],
            bg: "范成大晚年退居石湖，作《四时田园杂兴》六十首，此首写初夏乡村麦黄梅熟、日长人静的景象。"
        },
        {
            title: "四时田园杂兴（其三十一）", author: "范成大", dynasty: "宋", genre: "七言绝句",
            times: ["noon"],
            lines: ["昼出耘田夜绩麻，村庄儿女各当家。", "童孙未解供耕织，也傍桑阴学种瓜。"],
            bg: "写农家昼耕夜织的忙碌与童孙学种瓜的天真，是范成大田园组诗中最著名的一首。"
        },
        {
            title: "小池", author: "杨万里", dynasty: "宋", genre: "七言绝句",
            times: ["noon", "evening"],
            lines: ["泉眼无声惜细流，树阴照水爱晴柔。", "小荷才露尖尖角，早有蜻蜓立上头。"],
            bg: "杨万里写初夏小池，泉眼、树阴、小荷、蜻蜓皆取细微之景，见“诚斋体”的活泼。"
        },
        {
            title: "过故人庄", author: "孟浩然", dynasty: "唐", genre: "五言律诗",
            times: ["noon"],
            lines: ["故人具鸡黍，邀我至田家。绿树村边合，青山郭外斜。", "开轩面场圃，把酒话桑麻。待到重阳日，还来就菊花。"],
            bg: "孟浩然应友人之邀到农家做客，写田家饭菜、村边绿树与把酒闲谈，末句约以重阳再会。"
        },
        {
            title: "六月二十七日望湖楼醉书", author: "苏轼", dynasty: "宋", genre: "七言绝句",
            times: ["noon"],
            lines: ["黑云翻墨未遮山，白雨跳珠乱入船。", "卷地风来忽吹散，望湖楼下水如天。"],
            bg: "熙宁五年（1072）苏轼通判杭州，夏日于望湖楼饮酒，见黑云骤雨、风卷云散，一时兴会而成。"
        },
        {
            title: "赠刘景文", author: "苏轼", dynasty: "宋", genre: "七言绝句",
            times: ["noon"],
            lines: ["荷尽已无擎雨盖，菊残犹有傲霜枝。", "一年好景君须记，最是橙黄橘绿时。"],
            bg: "元祐五年（1090）苏轼知杭州，赠友人刘景文，借荷残菊傲写初冬，末句以橙橘之色相勉。"
        },
        {
            title: "晚春", author: "韩愈", dynasty: "唐", genre: "七言绝句",
            times: ["noon"],
            lines: ["草树知春不久归，百般红紫斗芳菲。", "杨花榆荚无才思，惟解漫天作雪飞。"],
            bg: "韩愈写暮春草木争芳、杨花榆荚漫天飞舞，以“无才思”的戏语，见惜春之意。"
        },
        {
            title: "山行", author: "杜牧", dynasty: "唐", genre: "七言绝句",
            times: ["morning", "noon"],
            lines: ["远上寒山石径斜，白云生处有人家。", "停车坐爱枫林晚，霜叶红于二月花。"],
            bg: "杜牧秋日山行，于寒山石径、白云枫林之间停车赏景，写出秋山明丽的一面。"
        },
        {
            title: "静夜思", author: "李白", dynasty: "唐", genre: "五言绝句",
            times: ["evening"],
            lines: ["床前明月光，疑是地上霜。", "举头望明月，低头思故乡。"],
            bg: "约作于开元十四年（726）秋，李白二十六岁客居扬州旅舍。夜半醒来见月色如霜，举头低头之间乡愁忽至，遂成此二十字。"
        },
        {
            title: "竹里馆", author: "王维", dynasty: "唐", genre: "五言绝句",
            times: ["evening"],
            lines: ["独坐幽篁里，弹琴复长啸。", "深林人不知，明月来相照。"],
            bg: "王维晚年隐居蓝田辋川，此为《辋川集》二十首之一，写月夜独坐竹林弹琴长啸，唯明月相照。"
        },
        {
            title: "枫桥夜泊", author: "张继", dynasty: "唐", genre: "七言绝句",
            times: ["evening"],
            lines: ["月落乌啼霜满天，江枫渔火对愁眠。", "姑苏城外寒山寺，夜半钟声到客船。"],
            bg: "安史之乱后张继南游，夜泊苏州枫桥，霜月、渔火与寒山寺钟声交织，写尽旅人愁眠。"
        },
        {
            title: "夜雨寄北", author: "李商隐", dynasty: "唐", genre: "七言绝句",
            times: ["evening"],
            lines: ["君问归期未有期，巴山夜雨涨秋池。", "何当共剪西窗烛，却话巴山夜雨时。"],
            bg: "李商隐滞留巴蜀时寄给北方亲友的诗，秋夜雨涨，以“共剪西窗烛”的想象写重逢之望。"
        },
        {
            title: "泊秦淮", author: "杜牧", dynasty: "唐", genre: "七言绝句",
            times: ["evening"],
            lines: ["烟笼寒水月笼沙，夜泊秦淮近酒家。", "商女不知亡国恨，隔江犹唱后庭花。"],
            bg: "杜牧夜泊金陵秦淮河，见灯火而闻亡国之音，借商女之唱讽晚唐风气。"
        },
        {
            title: "春夜洛城闻笛", author: "李白", dynasty: "唐", genre: "七言绝句",
            times: ["evening"],
            lines: ["谁家玉笛暗飞声，散入春风满洛城。", "此夜曲中闻折柳，何人不起故园情。"],
            bg: "开元年间李白客居洛阳，春夜闻笛吹《折杨柳》，笛声散入春风，牵动满城游子乡情。"
        },
        {
            title: "江雪", author: "柳宗元", dynasty: "唐", genre: "五言绝句",
            times: ["evening"],
            lines: ["千山鸟飞绝，万径人踪灭。", "孤舟蓑笠翁，独钓寒江雪。"],
            bg: "柳宗元贬永州后所作，以千山万径的空寂衬孤舟独钓，写其失意中的孤峭坚守。"
        },
        {
            title: "秋夕", author: "杜牧", dynasty: "唐", genre: "七言绝句",
            times: ["evening"],
            lines: ["银烛秋光冷画屏，轻罗小扇扑流萤。", "天阶夜色凉如水，卧看牵牛织女星。"],
            bg: "写秋夜宫中秋景与宫女扑萤、卧看星河的寂寞，含蓄地透出深宫人的幽怨。"
        },
        {
            title: "望月怀远", author: "张九龄", dynasty: "唐", genre: "五言律诗",
            times: ["evening"],
            lines: ["海上生明月，天涯共此时。情人怨遥夜，竟夕起相思。", "灭烛怜光满，披衣觉露滋。不堪盈手赠，还寝梦佳期。"],
            bg: "张九龄罢相后所作，海上升月起兴，写彻夜相思与“盈手赠月”的痴想，格调高华。"
        },
        {
            title: "春夜喜雨", author: "杜甫", dynasty: "唐", genre: "五言律诗",
            times: ["evening", "morning"],
            lines: ["好雨知时节，当春乃发生。随风潜入夜，润物细无声。", "野径云俱黑，江船火独明。晓看红湿处，花重锦官城。"],
            bg: "上元二年（761）杜甫居成都草堂时所作，见春雨润物而喜，末句想象明日锦官城的花色。"
        },
        {
            title: "山居秋暝", author: "王维", dynasty: "唐", genre: "五言律诗",
            times: ["evening"],
            lines: ["空山新雨后，天气晚来秋。明月松间照，清泉石上流。", "竹喧归浣女，莲动下渔舟。随意春芳歇，王孙自可留。"],
            bg: "王维隐居辋川时所作，写雨后秋山、明月清泉与浣女渔舟，以“王孙自可留”明归隐之志。"
        },
        {
            title: "立秋", author: "刘翰", dynasty: "宋", genre: "七言绝句",
            times: ["evening"],
            lines: ["乳鸦啼散玉屏空，一枕新凉一扇风。", "睡起秋声无觅处，满阶梧桐月明中。"],
            bg: "刘翰写立秋之夜，暑气初退、枕簟生凉，睡起寻秋声不得，唯见满阶梧桐月明。"
        },
        {
            title: "问刘十九", author: "白居易", dynasty: "唐", genre: "五言绝句",
            times: ["evening"],
            lines: ["绿蚁新醅酒，红泥小火炉。", "晚来天欲雪，能饮一杯无。"],
            bg: "白居易晚年居洛阳时邀友小饮之作，新酒、红炉、欲雪的天色，写冬夜围炉的暖意。"
        },
        {
            title: "邯郸冬至夜思家", author: "白居易", dynasty: "唐", genre: "七言绝句",
            times: ["evening"],
            lines: ["邯郸驿里逢冬至，抱膝灯前影伴身。", "想得家中夜深坐，还应说着远行人。"],
            bg: "贞元年间白居易宦游邯郸，冬至夜抱膝灯前，想象家人夜深念叨远行人，语浅情深。"
        },
        {
            title: "游园不值", author: "叶绍翁", dynasty: "宋", genre: "七言绝句",
            times: ["morning"],
            lines: ["应怜屐齿印苍苔，小扣柴扉久不开。", "春色满园关不住，一枝红杏出墙来。"],
            bg: "叶绍翁春日访友未遇，柴门久叩不开，却见一枝红杏探出墙头，遂以“关不住”三字写尽满园春色。"
        },
        {
            title: "绝句（迟日江山丽）", author: "杜甫", dynasty: "唐", genre: "五言绝句",
            times: ["morning", "noon"],
            lines: ["迟日江山丽，春风花草香。", "泥融飞燕子，沙暖睡鸳鸯。"],
            bg: "杜甫定居成都草堂时所作，写春日江村日暖泥融、燕飞鸳睡，四句皆景，是杜诗中难得的明丽之作。"
        },
        {
            title: "春望", author: "杜甫", dynasty: "唐", genre: "五言律诗",
            times: ["morning"],
            lines: ["国破山河在，城春草木深。感时花溅泪，恨别鸟惊心。", "烽火连三月，家书抵万金。白头搔更短，浑欲不胜簪。"],
            bg: "至德二载（757）春，杜甫被困于安史叛军占据的长安，见山河依旧而城郭残破，感时伤别，写下这首沉痛之作。"
        },
        {
            title: "忆江南", author: "白居易", dynasty: "唐", genre: "词",
            times: ["morning"],
            lines: ["江南好，风景旧曾谙。", "日出江花红胜火，春来江水绿如蓝。", "能不忆江南？"],
            bg: "白居易曾任杭州、苏州刺史，晚年居洛阳追忆江南春色，作《忆江南》三首，此为第一首。"
        },
        {
            title: "池上", author: "白居易", dynasty: "唐", genre: "五言绝句",
            times: ["noon"],
            lines: ["小娃撑小艇，偷采白莲回。", "不解藏踪迹，浮萍一道开。"],
            bg: "白居易写小童偷采白莲、撑艇而归，浮萍分开留下一道水痕，童趣与池塘清景俱在。"
        },
        {
            title: "三衢道中", author: "曾几", dynasty: "宋", genre: "七言绝句",
            times: ["morning", "noon"],
            lines: ["梅子黄时日日晴，小溪泛尽却山行。", "绿阴不减来时路，添得黄鹂四五声。"],
            bg: "曾几游浙江三衢山，梅黄时节溪行山行，绿阴如旧而黄鹂添声，写初夏山行的清爽。"
        },
        {
            title: "约客", author: "赵师秀", dynasty: "宋", genre: "七言绝句",
            times: ["noon", "evening"],
            lines: ["黄梅时节家家雨，青草池塘处处蛙。", "有约不来过夜半，闲敲棋子落灯花。"],
            bg: "赵师秀雨夜候客不至，蛙声满池，闲敲棋子看灯花落下，静夜之中的一点闲愁写得极淡极真。"
        },
        {
            title: "宿建德江", author: "孟浩然", dynasty: "唐", genre: "五言绝句",
            times: ["evening"],
            lines: ["移舟泊烟渚，日暮客愁新。", "野旷天低树，江清月近人。"],
            bg: "孟浩然漫游吴越，舟泊建德江烟雾中的小洲，日暮生愁，唯江清月近，写尽羁旅孤怀。"
        },
        {
            title: "秋思", author: "张籍", dynasty: "唐", genre: "七言绝句",
            times: ["evening"],
            lines: ["洛阳城里见秋风，欲作家书意万重。", "复恐匆匆说不尽，行人临发又开封。"],
            bg: "张籍客居洛阳，见秋风起而思家，写家书将寄未寄、临发又开封的细节，最见游子心曲。"
        },
        {
            title: "天净沙·秋思", author: "马致远", dynasty: "元", genre: "散曲",
            times: ["evening"],
            lines: ["枯藤老树昏鸦，小桥流水人家，古道西风瘦马。", "夕阳西下，断肠人在天涯。"],
            bg: "马致远羁旅之作，以九个名词并置勾勒荒寒秋景，末句“断肠人在天涯”收束，被誉为“秋思之祖”。"
        },
        {
            title: "逢雪宿芙蓉山主人", author: "刘长卿", dynasty: "唐", genre: "五言绝句",
            times: ["evening"],
            lines: ["日暮苍山远，天寒白屋贫。", "柴门闻犬吠，风雪夜归人。"],
            bg: "刘长卿风雪之夜投宿山村，暮山、寒屋、犬吠、归人，二十字写出一幅寒夜借宿图。"
        },
        {
            title: "元日", author: "王安石", dynasty: "宋", genre: "七言绝句",
            times: ["morning"],
            lines: ["爆竹声中一岁除，春风送暖入屠苏。", "千门万户曈曈日，总把新桃换旧符。"],
            bg: "王安石初拜相推行新政时所作，借元日除旧布新的风俗，寄托变法图新的抱负。"
        },
        {
            title: "九月九日忆山东兄弟", author: "王维", dynasty: "唐", genre: "七言绝句",
            times: ["evening"],
            lines: ["独在异乡为异客，每逢佳节倍思亲。", "遥知兄弟登高处，遍插茱萸少一人。"],
            bg: "王维十七岁客居长安，重阳节思念华山以东的家乡兄弟，以“少一人”写两地相思。"
        },
        {
            title: "十五夜望月", author: "王建", dynasty: "唐", genre: "七言绝句",
            times: ["evening"],
            lines: ["中庭地白树栖鸦，冷露无声湿桂花。", "今夜月明人尽望，不知秋思落谁家。"],
            bg: "王建中秋夜望月，庭中地白、露湿桂花，以“秋思落谁家”的设问，把一己思念推向天下人。"
        },
        {
            title: "望洞庭", author: "刘禹锡", dynasty: "唐", genre: "七言绝句",
            times: ["evening"],
            lines: ["湖光秋月两相和，潭面无风镜未磨。", "遥望洞庭山水翠，白银盘里一青螺。"],
            bg: "刘禹锡秋夜遥望洞庭，以“白银盘里一青螺”喻湖山，设喻新奇，见其豪健中的巧思。"
        }
    ];

    /* 每首诗所属的季节，节气当天用来配同季节的篇目 */
    var SEASON_OF = {
        "春晓": "spring", "早发白帝城": "spring", "望天门山": "spring", "晓出净慈寺送林子方": "summer",
        "早春呈水部张十八员外": "spring", "山行": "autumn", "咏柳": "spring", "清明": "spring",
        "春日": "spring", "秋词": "autumn", "梅花": "winter", "蒹葭": "autumn",
        "山亭夏日": "summer", "四时田园杂兴（其二十五）": "summer", "四时田园杂兴（其三十一）": "summer",
        "小池": "summer", "过故人庄": "summer", "六月二十七日望湖楼醉书": "summer",
        "赠刘景文": "winter", "晚春": "spring", "静夜思": "autumn", "竹里馆": "summer",
        "枫桥夜泊": "autumn", "夜雨寄北": "autumn", "泊秦淮": "autumn", "春夜洛城闻笛": "spring",
        "江雪": "winter", "秋夕": "autumn", "望月怀远": "autumn", "春夜喜雨": "spring",
        "山居秋暝": "autumn", "立秋": "autumn", "问刘十九": "winter", "邯郸冬至夜思家": "winter",
        "游园不值": "spring", "绝句（迟日江山丽）": "spring", "春望": "spring", "忆江南": "spring",
        "池上": "summer", "三衢道中": "summer", "约客": "summer", "宿建德江": "autumn",
        "秋思": "autumn", "天净沙·秋思": "autumn", "逢雪宿芙蓉山主人": "winter", "元日": "winter",
        "九月九日忆山东兄弟": "autumn", "十五夜望月": "autumn", "望洞庭": "autumn"
    };

    POOL.forEach(function (poem) {
        poem.season = SEASON_OF[poem.title] || "";
    });

    /* 二十四节气所属的季节，节气当天其余两张卡也尽量取同季的诗 */
    var TERM_SEASON = {
        "小寒": "winter", "大寒": "winter", "立春": "spring", "雨水": "spring",
        "惊蛰": "spring", "春分": "spring", "清明": "spring", "谷雨": "spring",
        "立夏": "summer", "小满": "summer", "芒种": "summer", "夏至": "summer",
        "小暑": "summer", "大暑": "summer", "立秋": "autumn", "处暑": "autumn",
        "白露": "autumn", "秋分": "autumn", "寒露": "autumn", "霜降": "autumn",
        "立冬": "winter", "小雪": "winter", "大雪": "winter", "冬至": "winter"
    };

    /* ------------------------------------------------------------
       二十四节气：名称 + 推算偏移（1900 年起的分钟偏移表）
       日期按传统算法推算，误差在一天以内
       ------------------------------------------------------------ */
    var TERM_NAMES = ["小寒", "大寒", "立春", "雨水", "惊蛰", "春分", "清明", "谷雨",
        "立夏", "小满", "芒种", "夏至", "小暑", "大暑", "立秋", "处暑",
        "白露", "秋分", "寒露", "霜降", "立冬", "小雪", "大雪", "冬至"];
    var TERM_MINUTES = [0, 21208, 42467, 63836, 85337, 107014, 128867, 150921,
        173149, 195551, 218072, 240693, 263343, 285989, 308563, 331033,
        353350, 375494, 397447, 419210, 440795, 462224, 483532, 504758];

    /* 每个节气配一首应景诗（诗名须与上面 POOL 中的 title 一致） */
    var TERM_TO_POEM = {
        "小寒": "梅花",
        "大寒": "江雪",
        "立春": "早春呈水部张十八员外",
        "雨水": "春夜喜雨",
        "惊蛰": "春晓",
        "春分": "咏柳",
        "清明": "清明",
        "谷雨": "晚春",
        "立夏": "山亭夏日",
        "小满": "四时田园杂兴（其二十五）",
        "芒种": "四时田园杂兴（其三十一）",
        "夏至": "小池",
        "小暑": "晓出净慈寺送林子方",
        "大暑": "六月二十七日望湖楼醉书",
        "立秋": "立秋",
        "处暑": "秋词",
        "白露": "蒹葭",
        "秋分": "山居秋暝",
        "寒露": "山行",
        "霜降": "枫桥夜泊",
        "立冬": "赠刘景文",
        "小雪": "问刘十九",
        "大雪": "江雪",
        "冬至": "邯郸冬至夜思家"
    };

    var TERM_NOTES = {
        "小寒": "天寒地冻，梅萼先芳",
        "大寒": "岁暮风急，寒极将春",
        "立春": "东风解冻，草木萌动",
        "雨水": "好雨知时，润物无声",
        "惊蛰": "春雷始动，蛰虫惊出",
        "春分": "昼夜均分，燕剪春风",
        "清明": "雨纷纷时，行人断魂",
        "谷雨": "花事将阑，柳絮飞雪",
        "立夏": "绿阴初合，池影生凉",
        "小满": "麦黄梅熟，日长人静",
        "芒种": "昼耕夜织，田家最忙",
        "夏至": "日长至极，荷露初圆",
        "小暑": "荷风送爽，竹影摇凉",
        "大暑": "黑云白雨，一霎清秋",
        "立秋": "暑气初退，枕簟生凉",
        "处暑": "暑止风清，晴空鹤上",
        "白露": "露白为霜，伊人在水",
        "秋分": "月照松间，泉流石上",
        "寒露": "霜叶渐红，山径云深",
        "霜降": "霜满天际，钟到客船",
        "立冬": "荷尽菊残，橙黄橘绿",
        "小雪": "新酒红炉，欲雪天寒",
        "大雪": "千山鸟绝，独钓寒江",
        "冬至": "一阳初回，客中思家"
    };

    /* ------------------------------------------------------------
       时间工具
       ------------------------------------------------------------ */
    function pad2(n) { return (n < 10 ? "0" : "") + n; }

    function dateKey(date) {
        return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
    }

    /** 某年第 index 个节气（0=小寒 … 23=冬至）的日期（近似到日） */
    function termDate(year, index) {
        var ms = 31556925974.7 * (year - 1900) + TERM_MINUTES[index] * 60000;
        var d = new Date(Date.UTC(1900, 0, 6, 2, 5) + ms);
        return { month: d.getUTCMonth() + 1, day: d.getUTCDate() };
    }

    /** 今天是不是节气（返回节气名或 null） */
    function getTodayTerm(date) {
        var y = date.getFullYear();
        var m = date.getMonth() + 1;
        var d = date.getDate();
        for (var i = 0; i < TERM_NAMES.length; i++) {
            var t = termDate(y, i);
            if (t.month === m && t.day === d) return TERM_NAMES[i];
        }
        return null;
    }

    /* ------------------------------------------------------------
       季节：以四立为界（立春/立夏/立秋/立冬），而不是按公历月份切
       立春前仍算上一个冬天，所以一、二月初还是「冬」
       ------------------------------------------------------------ */
    var SEASON_ORDER = ["spring", "summer", "autumn", "winter"];
    var SEASON_LABEL = { spring: "春", summer: "夏", autumn: "秋", winter: "冬" };
    var SEASON_NOTE = {
        spring: "东风解冻，草木初生",
        summer: "绿阴生凉，荷风渐起",
        autumn: "金风玉露，霜叶初红",
        winter: "岁暮天寒，梅雪相应"
    };
    var SEASON_TERM_INDEX = { spring: 2, summer: 8, autumn: 14, winter: 20 };

    /** 某年某个季节的起始日（立春 / 立夏 / 立秋 / 立冬） */
    function seasonStart(year, season) {
        var t = termDate(year, SEASON_TERM_INDEX[season]);
        return new Date(year, t.month - 1, t.day);
    }

    /** 当天所属季节 */
    function getSeason(date) {
        var y = date.getFullYear();
        var d = new Date(y, date.getMonth(), date.getDate());
        if (d >= seasonStart(y, "winter")) return "winter";
        if (d >= seasonStart(y, "autumn")) return "autumn";
        if (d >= seasonStart(y, "summer")) return "summer";
        if (d >= seasonStart(y, "spring")) return "spring";
        return "winter";
    }

    function getSession(date) {
        var h = date.getHours();
        if (h >= 5 && h < 11) return "morning";
        if (h >= 11 && h < 17) return "noon";
        return "evening";
    }

    function sessionLabel(session) {
        return session === "morning" ? "清晨" : session === "noon" ? "日中" : "入夜";
    }

    /** 三个时段的刷新描述 */
    function nextRefresh(date) {
        var h = date.getHours();
        var next = h < 5 ? 5 : h < 11 ? 11 : h < 17 ? 17 : 5;
        return (next === 5 && h >= 17 ? "明日 05:00" : pad2(next) + ":00");
    }

    /* ------------------------------------------------------------
       选诗：按时段 + 日期轮转，避开最近出现过的篇目
       ------------------------------------------------------------ */
    var RECENT_KEY = "moyun.featured.recent";
    var RECENT_MAX = 8;       // 只记上一批，下次换诗时优先避开这八首
    var FEATURED_COUNT = 8;   // 首页一次展示八首，四列两排

    function readRecent() {
        try {
            var raw = window.localStorage.getItem(RECENT_KEY);
            var arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    function writeRecent(list) {
        try {
            window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(-RECENT_MAX)));
        } catch (e) { /* 隐私模式下忽略 */ }
    }

    function dayNumber(date) {
        var zero = new Date(date.getFullYear(), 0, 1);
        return Math.floor((date - zero) / 86400000) + date.getFullYear() * 366;
    }

    function byTitle(title) {
        for (var i = 0; i < POOL.length; i++) {
            if (POOL[i].title === title) return POOL[i];
        }
        return null;
    }

    function poolOf(session) {
        return POOL.filter(function (poem) {
            return poem.times.indexOf(session) !== -1;
        });
    }

    /**
     * 按优先级分层取诗：先取最贴合当下的一组，不够再往下补
     * @param {Array}  tiers  候选分层（每层是一个数组）
     * @param {number} total  需要几首
     * @param {Array}  used   已经占用的诗名（含最近出现过的）
     * @param {number} offset 时段偏移，让早/中/晚三批起点错开
     */
    function pickFeatured(tiers, total, used, offset) {
        var picked = [];
        var phase = dayNumber(new Date()) * total + offset;

        tiers.forEach(function (list, tierIndex) {
            if (picked.length >= total || !list || !list.length) return;
            var len = list.length;
            var start = ((phase + tierIndex) % len + len) % len;
            for (var i = 0; i < len && picked.length < total; i++) {
                var poem = list[(start + i) % len];
                if (used.indexOf(poem.title) !== -1) continue;   // 避开上一批
                if (picked.indexOf(poem) !== -1) continue;
                picked.push(poem);
            }
        });

        // 池子不够分时允许复用上一批的篇目，但仍保证本次不重复
        if (picked.length < total) {
            tiers.forEach(function (list) {
                if (picked.length >= total) return;
                for (var i = 0; i < list.length && picked.length < total; i++) {
                    if (picked.indexOf(list[i]) === -1) picked.push(list[i]);
                }
            });
        }
        return picked;
    }

    /* ------------------------------------------------------------
       渲染
       ------------------------------------------------------------ */
    var IMAGES = [
        { src: "images/moon.svg", alt: "月夜思乡意境图" },
        { src: "images/ink-mountain.svg", alt: "水墨远山意境图" },
        { src: "images/bamboo.svg", alt: "幽篁竹影意境图" }
    ];

    function escapeHtml(str) {
        return String(str === null || str === undefined ? "" : str)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }

    function createFeaturedCard(poem, session, badge, seed) {
        var metaParts = [];
        if (poem.dynasty) metaParts.push(poem.dynasty);
        if (poem.genre) metaParts.push(poem.genre);
        if (poem.author) metaParts.push(poem.author);
        var meta = metaParts.join(" · ");
        var img = IMAGES[(seed || 0) % IMAGES.length];

        var card = document.createElement("div");
        card.className = "poem-flip poem-flip--featured";
        card.style.setProperty("--flip-h", "372px");
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");
        card.setAttribute("aria-pressed", "false");
        card.setAttribute("aria-label", "《" + poem.title + "》：点击翻转查看创作背景");

        var badgeHtml = badge
            ? '<span class="poem-flip__badge">' + escapeHtml(badge) + '</span>'
            : "";

        card.innerHTML =
            '<div class="poem-flip__inner">' +
                '<article class="poem-flip__face poem-flip__face--front">' +
                    '<div class="poem-flip__media">' +
                        '<img src="' + img.src + '" alt="' + img.alt + '">' +
                    '</div>' +
                    '<div class="poem-flip__head">' +
                        '<p class="poem-flip__meta">' + escapeHtml(meta) + badgeHtml + '</p>' +
                        '<h3 class="poem-flip__title">' + escapeHtml(poem.title) + '</h3>' +
                    '</div>' +
                    '<div class="poem-flip__content">' +
                        '<div class="poem-flip__verse">' +
                            poem.lines.map(escapeHtml).join("<br>") +
                        '</div>' +
                    '</div>' +
                    '<span class="poem-flip__hint">点击翻面 · 看创作背景</span>' +
                '</article>' +
                '<article class="poem-flip__face poem-flip__face--back">' +
                    '<h4 class="poem-flip__back-title">创作背景</h4>' +
                    '<div class="poem-flip__back-body">' +
                        '<p class="poem-flip__back-text">' + escapeHtml(poem.bg) + '</p>' +
                    '</div>' +
                    '<p class="poem-flip__back-meta">' + escapeHtml(meta) + '</p>' +
                    '<div class="poem-flip__back-foot">' +
                        '<a class="poem-flip__back-link" href="poems.html?author=' +
                            encodeURIComponent(poem.author) + '">读' + escapeHtml(poem.author) + '的其他作品 →</a>' +
                        '<span class="poem-flip__back-hint">点击返回诗句</span>' +
                    '</div>' +
                '</article>' +
            '</div>';

        return card;
    }

    function renderMeta(date, session, term, selected, season, manual) {
        if (!metaBox) return;
        var parts = [];
        parts.push('<span class="featured-meta__date">' + (date.getMonth() + 1) + " 月 " +
            date.getDate() + " 日 · " + sessionLabel(session) + "</span>");

        parts.push('<span class="featured-meta__season">' +
            (manual ? "预览 · " : "时令 · ") + SEASON_LABEL[season] + "　" +
            SEASON_NOTE[season] + "</span>");

        if (term) {
            parts.push('<span class="featured-meta__term">今日' + term + " · " +
                (TERM_NOTES[term] || "节气当令") + "</span>");
        }

        var tabs = SEASON_ORDER.map(function (key) {
            var active = (key === season) ? " is-active" : "";
            return '<button type="button" class="season-tab' + active +
                '" data-season="' + key + '">' + SEASON_LABEL[key] + '</button>';
        }).join("");

        parts.push('<span class="featured-season" role="group" aria-label="按季节查看名篇">' +
            '<span class="featured-season__label">四季</span>' + tabs +
            '<button type="button" class="season-tab season-tab--live' + (manual ? "" : " is-active") +
            '" data-season="live">随时令</button></span>');

        parts.push('<span class="featured-meta__note">' +
            (manual
                ? "正在看" + SEASON_LABEL[season] + "季选目；点「随时令」回到当下季节"
                : (term ? "首张为节气应景诗，其余取当季篇目" : "八首皆合当下时令与时辰")) +
            "；每日 05:00 / 11:00 / 17:00 各换一批，当天不重样 · 下次 " +
            nextRefresh(date) + "</span>");

        parts.push('<span class="featured-meta__list">' + (manual ? "预览选目：" : "今日选目：") +
            selected.map(function (poem) { return "《" + poem.title + "》"; }).join("　") +
            "</span>");

        metaBox.innerHTML = parts.join("");
    }

    /* 点四季标签：临时换季预览，点「随时令」回到自动 */
    var manualSeason = null;

    if (metaBox) {
        metaBox.addEventListener("click", function (event) {
            var btn = event.target && event.target.closest
                ? event.target.closest(".season-tab") : null;
            if (!btn) return;
            var key = btn.getAttribute("data-season");
            manualSeason = (key === "live") ? null : key;
            lastSignature = "";
            tick();
        });
    }

    function render(date) {
        var session = getSession(date);
        var term = getTodayTerm(date);
        var liveSeason = getSeason(date);
        var season = manualSeason || liveSeason;
        var recent = readRecent();
        var used = recent.slice();
        var selected = [];

        // 1) 节气当天：第一张固定为该节气的应景诗
        if (term && TERM_TO_POEM[term]) {
            var termPoem = byTitle(TERM_TO_POEM[term]);
            if (termPoem) {
                selected.push(termPoem);
                used.push(termPoem.title);
            }
        }

        // 2) 分层：本季 + 当下时辰 → 本季 → 节气同季 → 时辰 → 全池兜底
        var sessionPool = poolOf(session);
        var seasonPool = POOL.filter(function (poem) {
            return poem.season === season;
        });
        var seasonMatch = term ? POOL.filter(function (poem) {
            return poem.season === TERM_SEASON[term];
        }) : [];
        var tiers = [];

        tiers.push(seasonPool.filter(function (poem) {
            return sessionPool.indexOf(poem) !== -1;
        }));
        tiers.push(seasonPool);
        if (seasonMatch.length) {
            tiers.push(seasonMatch.filter(function (poem) {
                return sessionPool.indexOf(poem) !== -1;
            }));
            tiers.push(seasonMatch);
        }
        tiers.push(sessionPool);
        tiers.push(POOL);

        // 3) 补齐到 8 首（同一天同一批互不重复）
        var sessionIndex = session === "morning" ? 0 : session === "noon" ? 3 : 6;
        var extra = pickFeatured(tiers, FEATURED_COUNT - selected.length, used, sessionIndex);
        extra.forEach(function (poem) {
            if (selected.length >= FEATURED_COUNT) return;
            if (selected.indexOf(poem) === -1) selected.push(poem);
        });

        // 4) 写回最近记录，跨天尽量不重样
        var nextRecent = recent.concat(selected.map(function (poem) { return poem.title; }));
        writeRecent(nextRecent);

        grid.innerHTML = "";
        selected.forEach(function (poem, index) {
            var badge = "";
            if (index === 0) {
                if (term) badge = "节气 · " + term;
                else if (manualSeason) badge = "预览 · " + SEASON_LABEL[season] + "季";
                else badge = "时令 · " + SEASON_LABEL[season] + "季";
            }
            var seed = (index + (session === "morning" ? 1 : session === "noon" ? 2 : 0)) % IMAGES.length;
            grid.appendChild(createFeaturedCard(poem, session, badge, seed));
        });

        renderMeta(date, session, term, selected, season, !!manualSeason);

        // 发牌：卡片从「名篇撷英」标题处逐张落到网格里
        if (window.CardDeal && grid) {
            var head = metaBox && metaBox.parentElement
                ? metaBox.parentElement.querySelector(".section-head h2")
                : null;
            window.CardDeal.deal(grid, { anchor: head || metaBox, fade: metaBox });
        }
    }

    /* ------------------------------------------------------------
       定时检查：跨时段、跨天、节气当天都会自动重绘
       ------------------------------------------------------------ */
    var lastSignature = "";

    function tick() {
        var now = new Date();
        var signature = dateKey(now) + "|" + getSession(now) + "|" + String(getTodayTerm(now)) +
            "|" + (manualSeason || "live");
        if (signature === lastSignature) return;
        lastSignature = signature;
        render(now);
    }

    tick();
    window.setInterval(tick, 30000);

    // 供调试与自动化测试使用
    window.HomeRotation = {
        pool: POOL,
        termDate: termDate,
        getTodayTerm: getTodayTerm,
        getSeason: getSeason,
        getSession: getSession,
        render: render
    };
})();
