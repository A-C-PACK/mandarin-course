// Unit 1 test · 你好！  DRAFT: provisional sample items covering lesson 1.1 only (L1-01), written to
// build and test the site engine. To be rewritten with 1.2 and 1.3 when Unit 1 is built (PLAN U1).
export default {
  draft: true,
  title: "第一单元测试",
  en: "Unit 1 test: greetings, names, [[=你]] and [[=您]]",
  intro: "This test checks the goal of lesson 1.1: greeting people, giving your name and asking theirs, and choosing [[你]] or [[您]]. Take it without looking back at the lesson.",
  sections: [
    {
      skill: "听力", en: "Listening", cando: ["1-1"],
      tasks: [
        {
          type: "listen", title: "Listen and choose the best reply.",
          items: [
            { who: "ZHOU", text: "你好！你叫什么名字？", options: ["我叫李雅。", "我也很好。", "不客气。"], answer: 0, why: "He asks your name: [[我叫…]]",
              whyWrong: [null, "[[我也很好]] answers “how are you?”; he asked your name.", "[[不客气]] answers [[谢谢]]; he asked your name."], card: ["我叫李雅。", "My name is Lǐ Yǎ."] },
            { who: "CHEN", text: "很高兴认识你！", options: ["再见！", "我也很高兴认识你。", "谢谢您，经理。"], answer: 1, why: "“Nice to meet you” → [[我也很高兴认识你]] (nice to meet you too).",
              whyWrong: ["[[再见]] is goodbye; she has just met you.", null, "Chén Jìng isn't a manager, and she didn't thank you."], card: ["我也很高兴认识你。", "Nice to meet you too."] },
            { who: "VARIOUS_F/Wáng lǎoshī/王", text: "您好！请问您贵姓？", options: ["我贵姓{李|Lǐ}。", "我姓{李|Lǐ}。", "您好，我是老师。"], answer: 1, why: "Answer [[您贵姓？]] with [[我姓…]].",
              whyWrong: ["Never use [[贵]] about yourself: [[我姓{李|Lǐ}]].", null, "She asked your surname, not your job."], card: ["您贵姓？", "What's your surname? (polite)"] },
          ],
        },
        { type: "tone", title: "Tones: which tone does each syllable have?", items: [{ zh: "您好", en: "hello (polite)" }, { zh: "再见", en: "goodbye" }, { zh: "名字", en: "name" }] },
      ],
    },
    {
      skill: "阅读", en: "Reading", cando: ["1-1"],
      reading: {
        genre: "profile", label: "WeChat profile",
        doc: { initial: "王", name: "{王芳|Wáng Fāng}", lines: ["你好！我叫{王芳|Wáng Fāng}。", "我姓{王|Wáng}，我的英文名字叫Fiona。", "很高兴认识你！"] },
      },
      tasks: [
        {
          type: "choice", title: "Read Wáng Fāng's profile and answer.",
          items: [
            { q: "What is her surname?", lang: "zh", options: ["{王|Wáng}", "{芳|Fāng}", "Fiona"], answer: 0, why: "[[我姓{王|Wáng}]].", whyWrong: [null, "[[芳]] is her given name; the surname comes first.", "Fiona is her English given name, not a surname."], card: ["我姓王。", "My surname is Wáng."] },
            { q: "Which sentence is on her profile?", lang: "zh", options: ["很高兴认识你！", "谢谢您！", "再见！"], answer: 0, why: "Her last line is [[很高兴认识你！]]", whyWrong: [null, "There is no thank-you on the profile.", "There is no goodbye on the profile."] },
          ],
        },
      ],
    },
    {
      skill: "语言", en: "Language", cando: ["1-1"],
      tasks: [
        {
          type: "gap", pinyin: true, title: "Complete the conversation.",
          items: [
            { text: "A：你叫___名字？", answers: ["什么"], en: "What's your name?", why: "[[什么]] = what." },
            { text: "B：我___李，叫李雅。", answers: ["姓"], en: "My surname is Lǐ; I'm Lǐ Yǎ.", why: "[[姓]] + surname." },
            { text: "A：你是陈静___？", answers: ["吗"], en: "Are you Chén Jìng?", why: "Statement + [[吗]] = yes/no question." },
          ],
        },
        {
          type: "order", title: "Put the words in order.",
          items: [
            { tiles: ["你", "叫", "什么", "名字"], end: "？", en: "What's your name?", why: "Question words stay where the answer goes: [[你叫什么名字？]]" },
            { tiles: ["我", "也", "很", "高兴"], end: "。", en: "I'm glad too.", why: "[[也]] and [[很]] go before the verb or adjective: [[我也很高兴。]]" },
          ],
        },
        {
          type: "choice", lang: "zh", title: "Choose [[你]] or [[您]].",
          items: [
            { q: "To your 67-year-old landlady: [[___好！]]", options: ["你", "您"], answer: 1, why: "An older person: [[您]].", whyWrong: ["[[你]] is too casual for an older landlady.", null], card: ["您好！", "Hello! (polite)"] },
            { q: "To a classmate of 20: [[___好！]]", options: ["你", "您"], answer: 0, why: "Someone your age: [[你]].", whyWrong: [null, "[[您]] sounds stiff with a young classmate."], card: ["你好！", "Hello!"] },
          ],
        },
      ],
    },
    {
      skill: "汉字", en: "Characters", cando: ["1-1"],
      tasks: [
        {
          type: "pychar", title: "Which pinyin? Which characters?",
          items: [
            { zh: "好", show: "zh", options: ["hǎo", "nǐ", "xìng"], answer: 0, why: "[[好]] = <<hǎo>>.", whyWrong: [null, "<<nǐ>> is [[你]].", "<<xìng>> is [[姓]]."], card: ["好", "good"] },
            { zh: "叫", show: "zh", options: ["jiào", "xìng", "míng"], answer: 0, why: "[[叫]] = <<jiào>>.", whyWrong: [null, "<<xìng>> is [[姓]].", "<<míng>> is [[名]]."], card: ["叫", "to be called"] },
            { zh: "您", show: "py", options: ["您", "你", "我"], answer: 0, why: "<<nín>> = [[您]], with [[心]] (heart) underneath.", whyWrong: [null, "[[你]] is <<nǐ>>, without the heart.", "[[我]] is <<wǒ>>."], card: ["您", "you (polite)"] },
          ],
        },
        { type: "write", title: "Write the characters from memory.", chars: ["你", "好"] },
      ],
    },
    {
      skill: "写作", en: "Writing", cando: ["1-1"],
      writing: {
        title: "Your WeChat profile",
        task: "Write a short profile like Wáng Fāng's: greet the reader, give your surname and full name, and say you're glad to meet them.",
        min: 12, max: 35,
        model: ["你好！我姓{李|Lǐ}，叫李雅。我的英文名字叫Leah。很高兴认识你！"],
        checklist: ["I greeted the reader.", "I used [[姓]] + surname and [[叫]] + full name.", "I said [[很高兴认识你]].", "I used Chinese punctuation: ，。！"],
      },
    },
    {
      skill: "口语", en: "Speaking", cando: ["1-1"],
      speaking: {
        title: "Meet your new manager",
        task: "It's your first day at work. Your manager, Mr. Zhōu, comes over. Talk for about thirty seconds.",
        prompts: ["Greet him politely.", "Give your surname and full name.", "Say you're glad to meet him.", "Thank him and say goodbye."],
        model: [
          ["LEAH", "周经理，您好！", "Hello, Manager Zhōu!"],
          ["LEAH", "我姓{李|Lǐ}，叫李雅。", "My surname is Lǐ; I'm Lǐ Yǎ."],
          ["LEAH", "很高兴认识您。", "Nice to meet you."],
          ["LEAH", "谢谢您！再见！", "Thank you! Goodbye!"],
        ],
        checklist: ["I used [[您]] with my manager.", "I put the title after the surname: [[周经理]].", "I gave my name with [[姓]] and [[叫]].", "I spoke without reading."],
      },
    },
  ],
};
