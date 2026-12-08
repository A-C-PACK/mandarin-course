// Unit 1 test · 你好！  Covers L1-01 (1.1), L1-02 (1.2), L1-03 (1.3).
// Story: early September 2026, after Leah's first week (docs/TIMELINE.md).
export default {
  title: "第一单元测试",
  en: "Unit 1 test: names and titles, where you're from, numbers, age and contact details",
  intro: "This test checks Unit 0 (tones, pinyin, greetings and your first characters) and the three goals of Unit 1: greeting people and giving names with [[你]] or [[您]] and the right title (1.1); saying where you're from and what you do (1.2); and giving your age, phone number and WeChat ID (1.3). Take it without looking back at the lessons.",
  sections: [
    {
      skill: "听力", en: "Listening", cando: ["0-1", "0-2", "1-1", "1-2", "1-3"],
      tasks: [
        {
          type: "listen", title: "Listen and choose the best reply.",
          items: [
            { who: "VARIOUS_M/Hé Liàng/何", text: "你好！你叫什么名字？", options: ["我叫李雅。", "我是美国人。", "不客气。"], answer: 0,
              why: "He asks your name: [[我叫…]]",
              whyWrong: [null, "That gives your nationality; he asked your name.", "[[不客气]] answers [[谢谢]]; he asked your name."] },
            { who: "CHEN", text: "谢谢你！", options: ["不客气。", "没关系。", "对不起。"], answer: 0,
              why: "[[谢谢]] → [[不客气]], you're welcome.",
              whyWrong: [null, "[[没关系]] (that's all right) answers [[对不起]], an apology; she thanked you.", "[[对不起]] means sorry; nobody needs to apologize when you're thanked."] },
            { who: "ZHANG", text: "对不起！", options: ["不客气。", "没关系。", "谢谢。"], answer: 1,
              why: "[[对不起]] → [[没关系]], that's all right.",
              whyWrong: ["[[不客气]] (you're welcome) answers [[谢谢]]; she said sorry.", null, "[[谢谢]] thanks someone; an apology gets [[没关系]]."] },
            { who: "VARIOUS_F/Receptionist", text: "请问您贵姓？", options: ["我贵姓李。", "我姓李。", "您好，我是老师。"], answer: 1,
              why: "Answer [[您贵姓？]] with [[我姓…]].",
              whyWrong: ["Never use [[贵]] about yourself: [[我姓李]].", null, "She asked your surname, not your job."] },
            { who: "GAO/Gāo Fēng/高", text: "你是哪国人？", options: ["我在公司工作。", "我住在玉林。", "我是英国人。"], answer: 2,
              why: "[[哪国人？]] asks your nationality: [[我是…人]].",
              whyWrong: ["That says where you work, not your nationality.", "That says where you live, not your nationality.", null] },
            { who: "VARIOUS_F/Lín Yuè/林", text: "你今年多大？", options: ["我今年二十七岁。", "我是二十七号。", "我的手机号码是多少？"], answer: 0,
              why: "[[多大]] asks an adult's age: [[我今年…岁]].",
              whyWrong: [null, "[[二十七号]] is a number or a date, not an age: [[…岁]].", "That's a question back about a phone number, not an answer about age."] },
          ],
        },
        {
          type: "listen", title: "Listen to each person and answer.",
          items: [
            { who: "VARIOUS_F/Lín Yuè/林", text: "我叫{林月|Lín Yuè}，我是成都人，我在四川大学工作。我是老师。", q: "What is Lín Yuè's job?", lang: "en", options: ["She's a teacher", "She's a student", "She's a doctor"], answer: 0,
              why: "[[我是老师]]: she works at Sichuan University as a teacher.",
              whyWrong: [null, "She works at the university ([[我在四川大学工作]]): [[我是老师]].", "A doctor is [[医生]]; she says [[老师]]."] },
            { who: "VARIOUS_M/Hé Liàng/何", text: "我的手机号码是幺八六，七二零九，三幺五五。", q: "Hé Liàng's cell number:", lang: "en", options: ["186 1209 3755", "186 7209 3755", "186 7209 3155"], answer: 2,
              why: "[[幺八六，七二零九，三幺五五]]: [[幺]] = 1, [[七]] = 7.",
              whyWrong: ["The second group starts with [[七]] (7), and the last group is [[三幺五五]] (3155).", "The last group is [[三幺五五]]: [[幺]] is 1, not 7.", null] },
            { who: "VARIOUS_M/Sòng Tāo/宋", text: "我们都是医生。我四十岁，她三十八岁。", q: "How old is the woman?", lang: "en", options: ["40", "38", "48"], answer: 1,
              why: "[[她三十八岁]] = 38.",
              whyWrong: ["40 ([[四十]]) is his age: [[我四十岁]].", null, "48 would be [[四十八]]; she is [[三十八]]."] },
          ],
        },
        { type: "tone", title: "Tones: listen and choose the tone of each syllable.", items: [{ zh: "名字", en: "name" }, { zh: "汉语", en: "Chinese (language)" }, { zh: "手机", en: "cell phone" }, { zh: "四十", en: "forty" }, { zh: "医生", en: "doctor" }] },
      ],
    },
    {
      skill: "阅读", en: "Reading", cando: ["1-2", "1-3"],
      reading: {
        genre: "card", label: "Staff card on the studio's intranet",
        doc: {
          title: "我们的同事",
          fields: [
            ["名字", "陈静"],
            ["{{英文|English}}名字", "((Chen Jing))"],
            ["工作", "{{游戏设计师|game designer}}"],
            ["手机号码", "((136 0828 5571))"],
            ["微信号", "((chenjing_hz))"],
          ],
          note: "大家好！我是陈静，杭州人，今年二十九岁。我在成都工作，住在玉林。我会说{{普通话|Putonghua}}、{{杭州话|the Hangzhou dialect}}，也会说一点儿英语。很高兴认识大家！",
        },
      },
      tasks: [
        {
          type: "choice", title: "Read Chén Jìng's card and answer.",
          items: [
            { q: "Where is Chén Jìng from?", options: ["Hangzhou", "Chengdu", "Yùlín"], answer: 0,
              why: "[[我是陈静，杭州人]]: she's from Hangzhou.",
              whyWrong: [null, "She works in Chengdu ([[我在成都工作]]), but she's [[杭州人]].", "Yùlín is where she lives: [[住在玉林]]."], card: ["我是杭州人。", "I'm from Hangzhou."] },
            { q: "How old is she?", options: ["19", "29", "92"], answer: 1,
              why: "[[今年二十九岁]] = 29.",
              whyWrong: ["19 would be [[十九]]; she writes [[二十九]].", null, "92 would be [[九十二]]; she writes [[二十九]]."], card: ["我今年二十九岁。", "I'm twenty-nine."] },
            { q: "What is her WeChat ID?", options: ["chenjing_hz", "136 0828 5571", "Chen Jing"], answer: 0,
              why: "The [[微信号]] line: chenjing_hz.",
              whyWrong: [null, "That's on the [[手机号码]] line.", "That's her name in English, on the [[英文名字]] line."], card: ["微信号", "WeChat ID"] },
            { q: "Which languages does she speak?", options: ["Putonghua, Hangzhou dialect and a little English", "Putonghua, Chengdu dialect and a little English", "English, Hangzhou dialect and a little Putonghua"], answer: 0,
              why: "[[我会说{{普通话|Putonghua}}、{{杭州话|the Hangzhou dialect}}，也会说一点儿英语]].",
              whyWrong: [null, "She lives in Chengdu, but the dialect she speaks is her hometown's: [[{{杭州话|the Hangzhou dialect}}]].", "It's the other way around: Putonghua, and [[一点儿英语]], a little English."], card: ["我会说一点儿英语。", "I speak a little English."] },
          ],
        },
      ],
    },
    {
      skill: "语言", en: "Language", cando: ["1-1", "1-2", "1-3"],
      tasks: [
        {
          type: "gap", pinyin: true, example: "shuō", title: "Complete each sentence in characters.",
          items: [
            { text: "A：你叫___名字？ B：我叫李雅。", answers: ["什么"], en: "What's your name? I'm Lǐ Yǎ.", why: "[[什么]] (what) goes where the answer goes." },
            { text: "我___{李|Lǐ}，叫李雅。", answers: ["姓"], en: "My surname is Lǐ; my name is Lǐ Yǎ.", why: "[[姓]] + surname." },
            { text: "A：你是___{国|guó}人？ B：我是美国人。", answers: ["哪"], en: "What country are you from? I'm American.", why: "[[哪国人]]: which country's person." },
            { text: "我们___是同事。", answers: ["都"], en: "We're all colleagues.", why: "[[都]] (all) goes before the verb." },
            { text: "我会说___汉语。", answers: ["一点儿", "一点"], en: "I can speak a little Chinese.", why: "[[一点儿]] (a little) goes before the noun." },
            { text: "我今年三十___。", answers: ["岁"], en: "I'm thirty this year.", why: "Age: number + [[岁]], with no [[是]]." },
            { text: "你的手机号码是___？", answers: ["多少"], en: "What's your cell number?", why: "Ask for a number with [[多少]]." },
          ],
        },
        {
          type: "order", title: "Put the words in order.",
          items: [
            { tiles: ["你", "在", "哪儿", "工作"], end: "？", en: "Where do you work?", why: "[[在]] + place before the verb; the question word stays in the place slot." },
            { tiles: ["我", "也", "很", "高兴"], end: "。", en: "I'm glad too.", why: "[[也]] and [[很]] go before the adjective: [[我也很高兴。]]" },
            { tiles: ["这", "是", "第一个", "问题"], end: "。", en: "This is the first question.", why: "[[第一个]] comes before the noun: [[第一个问题]]." },
          ],
        },
        {
          type: "choice", lang: "zh", title: "Choose the right words.",
          items: [
            { q: "To your 60-year-old neighbor, Ms. Zhào, politely, with the respectful “you”:", options: ["赵阿姨，您好！", "赵阿姨，你好！", "阿姨{赵|Zhào}，您好！"], answer: 0,
              why: "An older person: surname + [[阿姨]], and [[您]].",
              whyWrong: [null, "[[你]] is too casual for an older neighbor: [[您好]].", "The title comes after the surname: [[赵阿姨]]."], card: ["赵阿姨，您好！", "Hello, Zhào āyí!"] },
            { q: "To a seven-year-old child: “How old are you?”", options: ["你几岁？", "您多大？", "你是几岁？"], answer: 0,
              why: "To a child, [[你几岁？]], with no [[是]].",
              whyWrong: [null, "[[您]] is for older people, and [[多大]] is for adults: [[你几岁？]]", "Age takes no [[是]]: [[你几岁？]]"], card: ["你几岁？", "How old are you? (to a child)"] },
            { q: "“I'm not a teacher.”", options: ["我不是老师。", "我是不老师。", "我不老师。"], answer: 0,
              why: "[[不]] goes before the verb: [[不是]].",
              whyWrong: [null, "[[不]] goes before [[是]]: [[我不是老师]].", "Before a noun you still need [[是]]: [[我不是老师]]."], card: ["我不是老师。", "I'm not a teacher."] },
            { q: "“Two questions”", options: ["两个问题", "二个问题", "两问题"], answer: 0,
              why: "Before a measure word, [[两]]; and a number needs a measure word: [[两个问题]].",
              whyWrong: [null, "Before a measure word, “two” is [[两]], not [[二]].", "A number needs a measure word before the noun: [[两个问题]]."], card: ["两个问题", "two questions"] },
          ],
        },
      ],
    },
    {
      skill: "汉字", en: "Characters", cando: ["0-2", "1-1", "1-2", "1-3"],
      tasks: [
        {
          type: "pychar", title: "Which pinyin? Which characters?",
          items: [
            { zh: "谢谢", show: "py", options: ["谢谢", "再见", "没关系"], answer: 0, why: "<<xièxie>> = [[谢谢]], thank you: speech ([[=讠]]) on the left.", whyWrong: [null, "[[再见]] is <<zàijiàn>>, goodbye.", "[[没关系]] is <<méi guānxi>>, that's all right."], card: ["谢谢", "thank you"] },
            { zh: "国", show: "zh", options: ["guó", "guǒ", "kuó"], answer: 0, why: "[[国]] = <<guó>>, country: a rising tone, as in [[中国]].", whyWrong: [null, "Right syllable, wrong tone: [[国]] rises, <<guó>>.", "<<k>> has a puff of air; [[国]] starts with the unpuffed <<g>>."], card: ["国", "country"] },
            { zh: "姓", show: "zh", options: ["xìng", "jiào", "shéi"], answer: 0, why: "[[姓]] = <<xìng>>, surname.", whyWrong: [null, "<<jiào>> is [[叫]].", "<<shéi>> is [[谁]]."], card: ["姓", "surname"] },
            { zh: "您", show: "py", options: ["您", "你", "们"], answer: 0, why: "<<nín>> = [[您]], with a heart ([[=心]]) underneath.", whyWrong: [null, "[[你]] is <<nǐ>>, without the heart.", "[[们]] is <<men>>, the plural ending."], card: ["您", "you (polite)"] },
            { zh: "说", show: "zh", options: ["shuō", "shì", "suì"], answer: 0, why: "[[说]] = <<shuō>>, to speak.", whyWrong: [null, "<<shì>> is [[是]].", "<<suì>> is [[岁]]."], card: ["说", "to speak"] },
            { zh: "号码", show: "py", options: ["号码", "电话", "名字"], answer: 0, why: "<<hàomǎ>> = [[号码]], number.", whyWrong: [null, "[[电话]] is <<diànhuà>>.", "[[名字]] is <<míngzi>>."], card: ["号码", "number"] },
            { zh: "工作", show: "py", options: ["工作", "公司", "同事"], answer: 0, why: "<<gōngzuò>> = [[工作]], to work.", whyWrong: [null, "[[公司]] is <<gōngsī>>, company.", "[[同事]] is <<tóngshì>>, colleague."], card: ["工作", "to work"] },
            { zh: "年", show: "zh", options: ["nián", "nǐ", "nín"], answer: 0, why: "[[年]] = <<nián>>, year.", whyWrong: [null, "<<nǐ>> is [[你]].", "<<nín>> is [[您]]."], card: ["年", "year"] },
          ],
        },
        { type: "write", title: "Write the characters from memory.", chars: ["叫", "们", "说", "岁", "年", "的"] },
      ],
    },
    {
      skill: "写作", en: "Writing", cando: ["1-1", "1-2", "1-3"],
      writing: {
        title: "Your staff card",
        task: "Write the introduction for your own staff card, like Chén Jìng's.",
        min: 30, max: 80,
        model: ["大家好！我叫李雅，我是美国人，波特兰人，今年二十七岁。我在成都工作，住在玉林。我会说英语，也会说一点儿汉语。我的手机号码是((138 2657 0418))，微信号也是这个号码。很高兴认识大家！"],
        checklist: ["Greeting, name, where I'm from, age, work and home, languages, WeChat.", "I greeted everyone with [[大家好]].", "Name with [[叫]]; nationality or city with [[是…人]].", "Age with [[…岁]], no [[是]].", "Work and home with [[在…工作]] and [[住在…]].", "Languages with [[会说]]; [[也]] before the verb.", "Chinese punctuation: ，。！"],
      },
    },
    {
      skill: "口语", en: "Speaking", cando: ["1-1", "1-2", "1-3"],
      speaking: {
        title: "Introduce yourself at the language exchange",
        task: "It's your first evening at the language exchange. Introduce yourself to the group for about forty-five seconds, without reading.",
        prompts: ["Greet everyone.", "Give your surname and your full name.", "Say where you're from and what you do.", "Say where you live and which languages you speak.", "Give your age and your phone number or WeChat ID.", "Say you're glad to meet everyone."],
        model: [
          ["LEAH", "大家好！我姓李，叫李雅。", "Hi, everyone! My surname is Lǐ; my name is Lǐ Yǎ."],
          ["LEAH", "我是美国人，波特兰人。我在{{游戏|game}}公司工作。", "I'm American, from Portland. I work for a game company."],
          ["LEAH", "我住在玉林。我会说英语，也会说一点儿汉语。", "I live in Yùlín. I speak English and a little Chinese."],
          ["LEAH", "我今年二十七岁。我的手机号码是幺三八，二六五七，零四幺八，微信也是这个号码。", "I'm twenty-seven. My cell number is 138 2657 0418, and it's my WeChat too."],
          ["LEAH", "很高兴认识大家！", "Nice to meet you all!"],
        ],
        checklist: ["I greeted the group ([[大家好]]) and said goodbye or “glad to meet you” at the end.", "I used [[姓]] + surname and [[叫]] + full name.", "I said [[我是…人]] and [[我在…工作]] (or [[学习]]).", "I said my age with no [[是]], and numbers digit by digit with [[幺]].", "My tones were clear on [[你好]], [[是]] and [[十]]/[[四]].", "I spoke without reading."],
      },
    },
  ],
};
