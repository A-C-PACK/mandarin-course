// Lesson 1.1 · 你叫什么名字？  (L1-01: greet, give your name and ask theirs, 你/您 and titles)
// DRAFT: provisional sample content written to build and test the site engine (PROGRESS.md).
// It will be rewritten when Unit 1 is built properly (PLAN U1).
export default {
  draft: true,
  register: "[[你]] between Leah and Chén Jìng (colleagues, about the same age) · [[您]] from Leah to Manager Zhōu",
  image: { id: "l1-1", alt: "Chén Jìng welcomes Leah at the door of the game studio's open-plan office while Manager Zhōu Míng walks over to meet her." },
  teaches: {
    words: ["你好", "您好", "请问", "谢谢", "不客气", "再见", "欢迎", "认识", "高兴", "名字", "叫", "姓", "贵姓", "什么", "英文", "经理", "我", "你", "您", "他", "她", "是", "也", "很", "吗", "的"],
    chars: ["你", "您", "好", "我", "叫", "名", "字", "姓"],
    grammar: ["G1-09", "G1-47", "G1-52", "G1-08"],
    patterns: [2],
  },
  summary: {
    grammar: ["[[叫]] and [[姓]]: giving your name", "Questions with [[吗]]", "[[你]] and [[您]]"],
    vocab: ["Greetings and thanks", "Names and titles"],
    culture: ["Surname first; titles after the surname", "How foreigners get Chinese names"],
  },
  listen: {
    situation: "It's Leah's first morning at the game studio in Chengdu. At the door, a young woman is waiting for her.",
    gist: { q: "How many people does Leah meet?", options: ["One", "Two", "Three"], answer: 1, fixed: true,
      why: "Chén Jìng meets her at the door, then introduces [[周经理]]: two people.",
      whyWrong: ["She meets Chén Jìng first, and then Chén Jìng introduces [[周经理]]: that makes two.", null, "Only two people speak to Leah: Chén Jìng and [[周经理]]."] },
    lines: [
      ["CHEN", "你好！请问，你是李雅吗？", "Hi! Excuse me, are you Lǐ Yǎ?"],
      ["LEAH", "是，我是李雅。你好！", "Yes, I'm Lǐ Yǎ. Hello!"],
      ["CHEN", "你好，我叫陈静。欢迎你！", "Hi, I'm Chén Jìng. Welcome!"],
      ["LEAH", "谢谢！陈静，很高兴认识你。", "Thanks! Chén Jìng, nice to meet you."],
      ["CHEN", "我也很高兴认识你。对了，这是周经理。", "Nice to meet you too. Oh, and this is Manager Zhōu."],
      ["LEAH", "周经理，您好！", "Hello, Manager Zhōu!"],
      ["ZHOU", "你好！你叫什么名字？", "Hello! What's your name?"],
      ["LEAH", "我姓{李|Lǐ}，叫李雅。我的英文名字叫Leah。", "My surname is Lǐ; I'm Lǐ Yǎ. My English name is Leah."],
      ["ZHOU", "李雅，好名字！欢迎你。", "Lǐ Yǎ: a good name! Welcome."],
      ["LEAH", "谢谢您，周经理。", "Thank you, Manager Zhōu."],
      ["ZHOU", "不客气。", "You're welcome."],
      ["CHEN", "李雅，走吧！", "Lǐ Yǎ, let's go!"],
      ["LEAH", "好！周经理，再见！", "OK! Goodbye, Manager Zhōu!"],
      ["ZHOU", "再见！", "Goodbye!"],
    ],
    questions: [
      { q: "What is Leah's surname?", lang: "zh", options: ["{李|Lǐ}", "{雅|Yǎ}", "{陈|Chén}"], answer: 0,
        why: "[[我姓{李|Lǐ}]]: her surname is [[{李|Lǐ}]]. [[李雅]] is her full name.",
        whyWrong: [null, "[[{雅|Yǎ}]] is her given name: [[李雅]] = surname [[{李|Lǐ}]] + given name [[{雅|Yǎ}]].", "[[{陈|Chén}]] is Chén Jìng's surname, not Leah's."] },
      { q: "Leah says [[您好]] to Manager Zhōu but [[你好]] to Chén Jìng. Why?", options: ["He's her boss, so [[您]] shows respect", "[[您]] is the word for “you” to a man", "[[您]] means “you” to more than one person"], answer: 0,
        why: "[[您]] is the respectful “you” for one person: for your boss, older people and customers.",
        whyWrong: [null, "Gender doesn't decide it: [[您]] is for anyone you show respect to, such as an older person or your boss.", "The plural of [[你]] is [[你们]]. [[您]] is the polite “you” for one person."] },
      { q: "How does Manager Zhōu answer [[谢谢您]]?", lang: "zh", options: ["不客气。", "你好！", "我也很高兴认识你。"], answer: 0,
        why: "[[不客气]] means “you're welcome”: the usual answer to [[谢谢]].",
        whyWrong: [null, "[[你好]] is a greeting; Leah is thanking him, so he answers “you're welcome”.", "That answers [[很高兴认识你]] (nice to meet you), not [[谢谢]]."] },
    ],
  },
  notice: {
    grammar: [
      {
        title: "Names: [[叫]] and [[姓]]",
        formula: "[[我叫]] + full name",
        body: "[[叫]] (to be called) comes before your full name: [[我叫李雅]]. [[姓]] (to have the surname) comes before the surname only: [[我姓{李|Lǐ}]]. Chinese names put the surname first: [[{李|Lǐ}]] is Leah's family name and [[{雅|Yǎ}]] her given name.\n\nTo ask a name, put [[什么]] (what) where the answer will go: [[你叫什么名字？]] The word order doesn't change for questions.",
        examples: [
          ["ZHOU", "你好！你叫什么名字？", "Hello! What's your name?"],
          ["LEAH", "我姓{李|Lǐ}，叫李雅。我的英文名字叫Leah。", "My surname is Lǐ; I'm Lǐ Yǎ. My English name is Leah."],
          ["CHEN", "你好，我叫陈静。欢迎你！", "Hi, I'm Chén Jìng. Welcome!"],
        ],
        watch: "To ask an older person's surname politely, say [[您贵姓？]] Answer with [[我姓{李|Lǐ}]], never [[我贵姓{李|Lǐ}]]: [[贵]] (honorable) is only for other people.",
      },
      {
        title: "Yes/no questions with [[吗]]",
        formula: "Statement + [[吗？]]",
        body: "Add [[吗]] to the end of a statement and it becomes a yes/no question: [[你是李雅。]] You're Lǐ Yǎ. → [[你是李雅吗？]] Are you Lǐ Yǎ?\n\nTo say yes, repeat the verb: [[是。]] Chinese has no all-purpose word for “yes”.",
        examples: [
          ["CHEN", "你好！请问，你是李雅吗？", "Hi! Excuse me, are you Lǐ Yǎ?"],
          ["LEAH", "是，我是李雅。你好！", "Yes, I'm Lǐ Yǎ. Hello!"],
        ],
        watch: "A question with [[什么]] needs no [[吗]]: [[你叫什么名字？]] is already a question.",
      },
      {
        title: "[[你]] or [[您]]?",
        body: "Both mean “you”. [[您]] is the respectful form: use it with your boss, older people and customers. Use [[你]] with friends, colleagues your age and children. Titles come after the surname: [[周经理]] Manager Zhōu.",
        table: { head: ["Who you're talking to", "Say"], rows: [["A friend, a colleague your age, a child", "你好！"], ["Your boss, an older person, a customer", "您好！"]], zhCols: [1], caption: "When to say [[=你好]] and [[=您好]]" },
        examples: [
          ["LEAH", "周经理，您好！", "Hello, Manager Zhōu!"],
          ["LEAH", "谢谢您，周经理。", "Thank you, Manager Zhōu."],
        ],
      },
    ],
    tone: {
      title: "two third tones in [[你好]]",
      contours: [[3], [3, 3], [2, 3]],
      body: "On its own, a third tone dips low and comes back up. Before another third tone it changes: the first one rises, like a second tone. So [[你好]] is said <<ní hǎo>>, though it's written <<nǐ hǎo>>, and it has the same tune as [[您好]] <<nín hǎo>>.\n\nThis course writes the dictionary tones; the pictures show what you actually say.",
      words: [["你好", "hello"], ["您好", "hello (polite)"], ["请问", "excuse me, may I ask"], ["名字", "name"]],
      check: ["你好", "请问", "名字", "谢谢"],
      drill: "p-33",
      drillLabel: "Practice 3 + 3 in the tone gym",
    },
  },
  practice: [
    {
      type: "choice", lang: "zh", title: "[[你好]] or [[您好]]? Choose for each person.",
      items: [
        { q: "Your new manager, Zhōu Míng (45).", options: ["你好！", "您好！"], answer: 1, why: "Your boss: [[您]] shows respect.", whyWrong: ["[[你好]] sounds too casual for your manager; use [[您好]].", null] },
        { q: "Chén Jìng, your colleague (29).", options: ["你好！", "您好！"], answer: 0, why: "A colleague about your age: [[你]].", whyWrong: [null, "[[您好]] would sound stiff with a colleague your age."] },
        { q: "Liú Hào, a student of 20.", options: ["你好！", "您好！"], answer: 0, why: "A young person: [[你]].", whyWrong: [null, "[[您]] is for people you show respect to; a young student gets [[你]]."] },
        { q: "Zhāng āyí, your landlady (67).", options: ["你好！", "您好！"], answer: 1, why: "An older person: [[您]].", whyWrong: ["She's much older than you: [[你好]] would sound rude. Use [[您好]].", null] },
      ],
    },
    {
      type: "listen", title: "Listen and choose the best reply.",
      items: [
        { who: "CHEN", text: "你叫什么名字？", en: "What's your name?", options: ["我叫李雅。", "谢谢你！", "我也很好。"], answer: 0,
          why: "She asks your name: [[我叫…]]", whyWrong: [null, "[[谢谢你]] thanks someone; she asked your name.", "[[我也很好]] answers “how are you”; she asked [[你叫什么名字？]]"] },
        { who: "ZHOU", text: "谢谢你！", en: "Thank you!", options: ["不客气。", "你好！", "是，我是李雅。"], answer: 0,
          why: "[[谢谢]] → [[不客气]] (you're welcome).", whyWrong: [null, "[[你好]] is a greeting, not an answer to thanks.", "He didn't ask who you are; he thanked you."] },
        { who: "VARIOUS_F/Wáng lǎoshī/王", text: "您好！请问您贵姓？", en: "Hello! May I ask your surname?", options: ["我姓{李|Lǐ}。", "我贵姓{李|Lǐ}。", "您好！"], answer: 0,
          why: "Answer [[贵姓]] with [[我姓…]].", whyWrong: [null, "[[贵]] (honorable) is only for the other person: say [[我姓{李|Lǐ}]].", "[[您好]] is a greeting; she asked your surname."] },
      ],
    },
    {
      type: "gap", pinyin: true, title: "Complete with [[叫]], [[姓]], [[什么]] or [[吗]].",
      items: [
        { text: "我___李，___李雅。", answers: [["姓"], ["叫"]], en: "My surname is Lǐ; my name is Lǐ Yǎ.", why: "[[姓]] + surname; [[叫]] + full name." },
        { text: "你叫___名字？", answers: ["什么"], en: "What's your name?", why: "[[什么]] (what) goes where the answer goes." },
        { text: "请问，你是陈静___？", answers: ["吗"], en: "Excuse me, are you Chén Jìng?", why: "A statement + [[吗]] makes a yes/no question." },
        { text: "您贵___？", answers: ["姓"], en: "What's your surname? (polite)", why: "[[您贵姓？]] is the polite way to ask a surname." },
      ],
    },
    {
      type: "pychar", title: "Pinyin and characters: match the sound to the writing.",
      items: [
        { zh: "名字", show: "py", options: ["名字", "什么", "再见"], answer: 0, why: "<<míngzi>> = [[名字]], name.", whyWrong: [null, "[[什么]] is <<shénme>> (what).", "[[再见]] is <<zàijiàn>> (goodbye)."] },
        { zh: "谢谢", show: "zh", options: ["xièxie", "zàijiàn", "qǐngwèn"], answer: 0, why: "[[谢谢]] = <<xièxie>>, thank you; the second syllable is light.", whyWrong: [null, "<<zàijiàn>> is [[再见]] (goodbye).", "<<qǐngwèn>> is [[请问]] (excuse me)."] },
        { zh: "请问", show: "py", options: ["请问", "您好", "认识"], answer: 0, why: "<<qǐngwèn>> = [[请问]], excuse me, may I ask.", whyWrong: [null, "[[您好]] is <<nín hǎo>>.", "[[认识]] is <<rènshi>> (to know someone)."] },
      ],
    },
    {
      type: "say", title: "Say it in Chinese.",
      items: [
        { en: "Greet your manager, Mr. Zhōu, politely.", zh: ["周经理，您好！", "您好！", "经理，您好！"] },
        { en: "Ask a colleague her name.", zh: ["你叫什么名字？"] },
        { en: "Say: My surname is Lǐ, and my name is Lǐ Yǎ.", zh: ["我姓{李|Lǐ}，叫李雅。", "我姓{李|Lǐ}，我叫李雅。"] },
      ],
    },
    {
      type: "build", title: "Introduce yourself to a new colleague.",
      task: "Write two or three sentences: greet them, give your surname and your full name, and say you're glad to meet them. Use your own name (in Latin letters is fine).",
      model: ["你好！我姓{李|Lǐ}，叫李雅。我的英文名字叫Leah。很高兴认识你！"],
      checklist: ["I greeted them with [[你好]] (a colleague my age).", "I used [[姓]] + surname and [[叫]] + full name.", "I said [[很高兴认识你]]."],
    },
  ],
  words: [
    { zh: "问候", group: "Greetings and thanks", items: [["你好", "hello"], ["您好", "hello (polite)"], ["请问", "excuse me, may I ask"], ["谢谢", "thank you"], ["不客气", "you're welcome"], ["再见", "goodbye"], ["欢迎", "welcome"], ["认识", "to know, to meet (someone)"], ["高兴", "glad, happy"]] },
    { zh: "名字", group: "Names", items: [["名字", "name"], ["叫", "to be called"], ["姓", "surname; to have the surname"], ["贵姓", "your surname (polite)"], ["什么", "what"], ["英文", "English (language)"], ["经理", "manager"]] },
    { zh: "人", group: "People and little words", items: [["我", "I, me"], ["你", "you"], ["您", "you (polite)"], ["他", "he, him"], ["她", "she, her"], ["是", "to be (am, is, are)"], ["也", "also, too"], ["很", "very"], ["吗", "(turns a statement into a yes/no question)"], ["的", "(shows possession, like 's)"]] },
  ],
  chars: {
    cards: [
      { ch: "你", mean: "you", parts: [["亻", "person: the side form of [[人]] ([[{单人旁|dānrénpáng}]])"], ["尔", "<<ěr>>: an old word for “you”"]], memory: "A person ([[=亻]]) you're talking to: you." },
      { ch: "您", mean: "you (polite)", parts: [["你", "you"], ["心", "heart"]], memory: "“You” with a heart under it: the respectful “you”." },
      { ch: "好", mean: "good", parts: [["女", "woman"], ["子", "child"]], memory: "A woman ([[=女]]) with her child ([[=子]]): good." },
      { ch: "我", mean: "I, me", parts: [["戈", "<<gē>>: a dagger-axe, an old weapon"]], memory: "The oldest form of [[我]] is a picture of a toothed weapon, borrowed for its sound to mean “I”." },
      { ch: "叫", mean: "to call, to be called", parts: [["口", "mouth"], ["丩", "<<jiū>>: the sound part"]], memory: "A mouth ([[=口]]) calling out a name." },
      { ch: "名", mean: "name", parts: [["夕", "evening"], ["口", "mouth"]], memory: "In the evening dark ([[=夕]]) no one can see you, so you say ([[=口]]) your name. This is how the [[{说文解字|Shuōwén Jiězì}]], a dictionary from about 100 CE, explains it." },
      { ch: "字", mean: "character, written word", parts: [["宀", "roof"], ["子", "child; also the sound part <<zǐ>>"]], memory: "A child ([[=子]]) under a roof ([[=宀]]): new characters are “born” from old ones." },
      { ch: "姓", mean: "surname", parts: [["女", "woman"], ["生", "<<shēng>>: to be born; also a sound hint"]], memory: "Born ([[=生]]) of a woman ([[=女]]). Some of the oldest surnames, such as [[{姬|Jī}]] and [[{姜|Jiāng}]], also contain [[女]]." },
    ],
    spotlight: {
      title: "Meaning parts: [[女]], [[亻]] and [[口]]",
      body: "Many characters are built from a meaning part (often on the left) and a sound part. The meaning part tells you what the character is about; the sound part only hints at how it's said.",
      chars: [["女", "woman: [[好]] good, [[姓]] surname, [[她]] she"], ["亻", "person: [[你]] you, [[他]] he"], ["口", "mouth: [[叫]] to call, [[吗]] (question word)"]],
    },
    check: [
      { zh: "我", show: "zh", options: ["wǒ", "nǐ", "hǎo"], answer: 0, why: "[[我]] = <<wǒ>>, I.", whyWrong: [null, "<<nǐ>> is [[你]] (you).", "<<hǎo>> is [[好]] (good)."] },
      { zh: "名字", show: "py", options: ["名字", "请问", "您好"], answer: 0, why: "<<míngzi>> = [[名字]].", whyWrong: [null, "[[请问]] is <<qǐngwèn>>.", "[[您好]] is <<nín hǎo>>."] },
      { zh: "姓", show: "zh", options: ["xìng", "jiào", "míng"], answer: 0, why: "[[姓]] = <<xìng>>, surname.", whyWrong: [null, "<<jiào>> is [[叫]] (to be called).", "<<míng>> is [[名]] (name)."] },
    ],
    write: ["你", "好", "我", "叫"],
  },
  read: {
    genre: "chat", label: "WeChat chat",
    intro: "That evening, Chén Jìng adds Leah on WeChat. Read their first messages.",
    doc: {
      title: "陈静",
      messages: [
        { from: "陈静", who: "CHEN", text: "李雅，你好！我是陈静。", time: "18:02" },
        { from: "李雅", who: "LEAH", me: true, text: "陈静，你好！谢谢你！", time: "18:03" },
        { from: "陈静", who: "CHEN", text: "不客气！你的中文名字很好。", time: "18:03" },
        { from: "李雅", who: "LEAH", me: true, text: "谢谢！你的英文名字叫什么？", time: "18:04" },
        { from: "陈静", who: "CHEN", text: "我{{没有|don't have}}英文名字。{{明天见|see you tomorrow}}！", time: "18:05" },
        { from: "李雅", who: "LEAH", me: true, text: "好，{{明天见|see you tomorrow}}！", time: "18:05" },
      ],
    },
    questions: [
      { q: "Who writes first?", options: ["Chén Jìng", "Leah", "Manager Zhōu"], answer: 0, why: "The first message is from [[陈静]].", whyWrong: [null, "Leah answers the first message: [[陈静，你好！谢谢你！]]", "Manager Zhōu isn't in this chat."] },
      { q: "What does Chén Jìng think of Leah's Chinese name?", options: ["She likes it: [[很好]]", "She doesn't know it", "She thinks it's too long"], answer: 0, why: "[[你的中文名字很好]]: your Chinese name is very good.", whyWrong: [null, "She uses it in her first message: [[李雅，你好！]]", "She says nothing about its length: [[你的中文名字很好]]."] },
      { q: "Does Chén Jìng have an English name?", options: ["No", "Yes", "She doesn't say"], answer: 0, fixed: true, why: "[[我没有英文名字]]: I don't have an English name.", whyWrong: [null, "She writes [[我没有英文名字]]: [[没有]] means she doesn't have one.", "She does say: [[我没有英文名字]]."] },
    ],
  },
  culture: {
    title: "Surname first: [[{王|Wáng}]], [[{李|Lǐ}]], [[{张|Zhāng}]]…",
    body: [
      "In Chinese the surname comes first: in [[陈静]], [[{陈|Chén}]] <<Chén>> is the family name and [[{静|Jìng}]] <<Jìng>> the given name. Most surnames have one character, and a few cover a large share of the population: in the Ministry of Public Security's report on names for 2019, the five most common were [[{王|Wáng}]] <<Wáng>>, [[{李|Lǐ}]] <<Lǐ>>, [[{张|Zhāng}]] <<Zhāng>>, [[{刘|Liú}]] <<Liú>> and [[{陈|Chén}]] <<Chén>>.",
      "Titles follow the surname too: [[周经理]] (Manager Zhōu), [[王老师]] (Teacher Wáng). Using a boss's given name would sound far too familiar. Colleagues of the same age use the full name ([[陈静]]), and friends often say [[小]] + surname: [[小陈]].",
      "Many foreigners in China get a Chinese name that sounds a little like their own. Leah Carter became [[李雅]]: [[{李|Lǐ}]] for the L of Leah, and [[{雅|Yǎ}]] (elegant) for its meaning.",
    ],
    elsewhere: "In Hong Kong, Taiwan and Singapore many people also have an English given name, which they write before the surname in English: the actor [[{成龙|Chéng Lóng}]] is Jackie Chan.",
    sources: ["Household Administration Research Center, Ministry of Public Security of the PRC (January 2020), _[2019 National Name Report]_.", "Liu, Yao et al. (2017), _[Integrated Chinese, Level 1]_, 4th ed., Cheng & Tsui: Lesson 1, culture notes on names and titles."],
    check: [
      { q: "In [[周明]], which part is the surname?", lang: "zh", options: ["{周|Zhōu}", "{明|Míng}", "{周明|Zhōu Míng}"], answer: 0, why: "The surname comes first: [[{周|Zhōu}]] <<Zhōu>>.", whyWrong: [null, "[[{明|Míng}]] is the given name; the surname comes first.", "[[周明]] is the full name; the surname is only [[{周|Zhōu}]]."] },
    ],
  },
  turn: {
    roleplay: {
      title: "At the language-exchange café",
      situation: "You're at a language-exchange evening in a Chengdu café. A woman about your age sits down next to you.",
      you: ["Greet her.", "Say your surname and your full name.", "Ask her name.", "Say you're glad to meet her.", "Say goodbye at the end."],
      partner: { name: "Wáng Fāng", steps: ["Greets you.", "Gives her name.", "Says she's glad to meet you too.", "Says goodbye."] },
      model: [
        ["LEAH", "你好！", "Hi!"],
        ["VARIOUS_F/Wáng Fāng/王", "你好！", "Hi!"],
        ["LEAH", "我姓{李|Lǐ}，叫李雅。你叫什么名字？", "My surname is Lǐ; I'm Lǐ Yǎ. What's your name?"],
        ["VARIOUS_F/Wáng Fāng/王", "我叫王芳。很高兴认识你！", "I'm Wáng Fāng. Nice to meet you!"],
        ["LEAH", "我也很高兴认识你。", "Nice to meet you too."],
        ["VARIOUS_F/Wáng Fāng/王", "李雅，再见！", "Bye, Lǐ Yǎ!"],
        ["LEAH", "再见！", "Bye!"],
      ],
      ai: {
        name: "Wáng Fāng",
        role: "You are 王芳 (Wáng Fāng), a friendly 26-year-old office worker at a language-exchange evening in a café in Chengdu.",
        scene: "I have just sat down next to you. We are meeting for the first time and we are about the same age, so we both use 你.",
        lead: "Greet me, tell me your name and ask mine. Then ask one more easy question, such as 你是老师吗？",
        recast: "if I say 我是叫李雅, answer 哦，你叫李雅！",
        twist: "After a few turns, tell me your friend has just arrived and introduce her (这是我朋友…), so I can greet her politely if she is older.",
        start: "你好！",
      },
    },
    writing: {
      title: "Hello, everyone",
      task: "Write a short self-introduction for the café's WeChat group: greet everyone, give your surname and full name, your English name, and say you're glad to meet them.",
      min: 15, max: 40,
      model: ["大家好！我姓{李|Lǐ}，叫李雅。我的英文名字叫Leah。很高兴认识你们！"],
      modelEn: "Hi, everyone! My surname is Lǐ; I'm Lǐ Yǎ. My English name is Leah. Nice to meet you all!",
      checklist: ["I greeted everyone ([[大家好]]).", "I gave my surname with [[姓]] and my full name with [[叫]].", "I used Chinese punctuation: ，。！", "I wrote in characters (or pinyin with tone marks)."],
    },
  },
  selfCheck: [
    "I can say hello to a friend, and politely to an older person or my boss.",
    "I can give my surname and my full name.",
    "I can ask someone's name, and politely ask an older person's surname.",
    "I can say I'm glad to meet someone, thank them and say goodbye.",
  ],
};
