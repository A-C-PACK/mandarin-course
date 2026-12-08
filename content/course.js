// The course map: levels, units, lessons and can-dos (SYLLABUS.md §2 is the source).
// A lesson is "built" when content/lessons/<id>.js exists; tests likewise in content/tests/.
// Titles are Chinese markup (build/zh.mjs); `en` is the English subtitle.

export const course = {
  title: "开口说",
  titlePy: "Kāikǒu shuō",
  subtitle: "Chinese out loud · zero to HSK 3",
  levels: [
    {
      id: "hsk1", label: "HSK 1", cefr: "A1", name: "第一步", en: "First steps",
      blurb: "Sounds and tones, greetings, yourself and your family, your home and neighborhood, food and shopping, your day.",
      exam: { id: "hsk1", title: "HSK 1 模拟考试", en: "HSK 1 mock exam" },
      units: [
        { n: 0, title: "声音", en: "Sounds", place: "Chengdu airport", image: "u00", lessons: [
          { id: "0-1", title: "四个声调", en: "The four tones", cd: "P1", cando: "I can hear and say the four tones and the neutral tone, and read a syllable written in pinyin.", scales: ["Phonological control A1", "Overall oral comprehension A1"] },
          { id: "0-2", title: "拼音和汉字", en: "Pinyin and first characters", cd: "P2", cando: "I can read pinyin aloud, say hello, thank you, sorry and goodbye, and recognize the characters of these greetings.", scales: ["Phonological control A1", "Sociolinguistic appropriateness A1"] },
        ] },
        { n: 1, title: "你好！", en: "Hello!", place: "The studio and the language-exchange café", image: "u01", lessons: [
          { id: "1-1", title: "你叫什么名字？", en: "What's your name?", cd: "L1-01", cando: "I can greet people, give my name and ask theirs, choosing [[你]] or [[您]] and the right title.", scales: ["Sociolinguistic appropriateness A1", "Overall spoken interaction A1"] },
          { id: "1-2", title: "你是哪国人？", en: "Where are you from?", cd: "L1-02", cando: "I can say where I'm from, my nationality and my job, and ask others.", scales: ["Information exchange A1", "Overall spoken interaction A1"] },
          { id: "1-3", title: "你的电话号码是多少？", en: "What's your phone number?", cd: "L1-03", cando: "I can give my age, phone number and WeChat ID, and fill out a simple form.", scales: ["Notes, messages and forms A1", "Information exchange A1"] },
        ] },
        { n: 2, title: "我的家", en: "My home", place: "Zhāng āyí’s apartment in Yùlín", image: "u02", lessons: [
          { id: "2-1", title: "这是我家人", en: "This is my family", cd: "L1-04", cando: "I can talk about my family and ask about someone else's.", scales: ["Information exchange A1", "Sustained monologue (describing experience) A1"] },
          { id: "2-2", title: "我的房间", en: "My room", cd: "L1-05", cando: "I can describe my home and say where things are.", scales: ["Sustained monologue A1", "Information exchange A1"] },
          { id: "2-3", title: "附近有什么？", en: "What's nearby?", cd: "L1-06", cando: "I can ask and say what there is in a neighborhood and where it is.", scales: ["Information exchange A1", "Understanding conversation A1"] },
        ] },
        { n: 3, title: "吃饭了吗？", en: "Have you eaten?", place: "Mǎ shīfu's noodle shop and the wet market", image: "u03", lessons: [
          { id: "3-1", title: "多少钱？", en: "How much is it?", cd: "L1-07", cando: "I can buy food at a market: ask prices, say how much I want, and pay.", scales: ["Goal-oriented cooperation A1", "Information exchange A1"] },
          { id: "3-2", title: "我要一碗牛肉面", en: "A bowl of beef noodles, please", cd: "L1-08", cando: "I can order food and drink and ask for the check.", scales: ["Obtaining goods and services A1"] },
          { id: "3-3", title: "我喜欢吃辣的", en: "I like spicy food", cd: "L1-09", cando: "I can say what I like and don't like, and react to food.", scales: ["Conversation A1", "Sustained monologue A1"] },
        ] },
        { n: 4, title: "我的一天", en: "My day", place: "The studio, the park, Mid-Autumn plans", image: "u04", lessons: [
          { id: "4-1", title: "现在几点？", en: "What time is it?", cd: "L1-10", cando: "I can tell the time and the date and make a time to meet.", scales: ["Information exchange A1", "Goal-oriented cooperation A1"] },
          { id: "4-2", title: "我每天七点起床", en: "I get up at seven every day", cd: "L1-11", cando: "I can describe my daily routine and ask about someone else's.", scales: ["Sustained monologue A1"] },
          { id: "4-3", title: "你在做什么？", en: "What are you doing?", cd: "L1-12", cando: "I can say what I'm doing now, what I can do, and what happened today, on the phone or in a message.", scales: ["Overall spoken interaction A1", "Notes, messages and forms A1"] },
        ] },
        { n: 5, title: "复习一", en: "Review 1", place: "Leah's first month", image: "u05", review: true, lessons: [
          { id: "5-1", title: "我的第一个月", en: "My first month", cd: "Review", cando: "I can use everything from HSK 1 together: introduce myself, describe my family and home, buy and order, and talk about my day.", scales: ["Overall spoken interaction A1"] },
        ] },
      ],
    },
    {
      id: "hsk2", label: "HSK 2", cefr: "A2", name: "在城市里", en: "In the city",
      blurb: "Getting around, shopping and returns, plans and invitations, telling what happened, seeing a doctor.",
      exam: { id: "hsk2", title: "HSK 2 模拟考试", en: "HSK 2 mock exam" },
      units: [
        { n: 6, title: "怎么走？", en: "Getting around", place: "The metro, taxis, a high-speed train", image: "u06", lessons: [
          { id: "6-1", title: "往前走", en: "Go straight ahead", cd: "L2-01", cando: "I can ask for and follow directions in a neighborhood.", scales: ["Understanding instructions A2", "Information exchange A2"] },
          { id: "6-2", title: "坐地铁去", en: "Take the metro", cd: "L2-02", cando: "I can use the metro, a bus or a ride-hailing app and say how long a trip takes.", scales: ["Goal-oriented cooperation A2", "Information exchange A2"] },
          { id: "6-3", title: "我是坐高铁来的", en: "I came by high-speed train", cd: "L2-03", cando: "I can buy a train ticket and tell someone how, when and where I traveled.", scales: ["Obtaining goods and services A2", "Sustained monologue A2"] },
        ] },
        { n: 7, title: "买东西", en: "Shopping", place: "A clothes market, online shopping", image: "u07", lessons: [
          { id: "7-1", title: "哪件好看？", en: "Which one looks better?", cd: "L2-04", cando: "I can describe clothes and compare two things.", scales: ["Sustained monologue (describing) A2", "Conversation A2"] },
          { id: "7-2", title: "网上买的", en: "Bought online", cd: "L2-05", cando: "I can buy something online, track it, and return it if it's wrong.", scales: ["Goal-oriented cooperation A2", "Notes, messages and forms A2"] },
          { id: "7-3", title: "便宜一点儿吧", en: "A bit cheaper?", cd: "L2-06", cando: "I can bargain politely and make a decision.", scales: ["Goal-oriented cooperation A2", "Informal discussion A2"] },
        ] },
        { n: 8, title: "一起去吧", en: "Plans and invitations", place: "Hobbies, a weekend, hotpot", image: "u08", lessons: [
          { id: "8-1", title: "你周末有空吗？", en: "Are you free this weekend?", cd: "L2-07", cando: "I can invite someone, accept or decline, and make an arrangement.", scales: ["Conversation A2", "Goal-oriented cooperation A2"] },
          { id: "8-2", title: "你游泳游得怎么样？", en: "How well do you swim?", cd: "L2-08", cando: "I can talk about my hobbies, how well I do them, and things I have done.", scales: ["Sustained monologue A2", "Conversation A2"] },
          { id: "8-3", title: "火锅店里", en: "At the hotpot restaurant", cd: "L2-09", cando: "I can describe a scene and the people in it.", scales: ["Sustained monologue (describing) A2"] },
        ] },
        { n: 9, title: "怎么了？", en: "What happened?", place: "A weekend, the clinic, a lost phone", image: "u09", lessons: [
          { id: "9-1", title: "上个周末", en: "Last weekend", cd: "L2-10", cando: "I can tell someone what I did and why.", scales: ["Sustained monologue (describing experience) A2"] },
          { id: "9-2", title: "我头疼", en: "I have a headache", cd: "L2-11", cando: "I can describe symptoms to a doctor and understand simple advice.", scales: ["Goal-oriented cooperation A2", "Understanding instructions A2"] },
          { id: "9-3", title: "我的手机不见了", en: "My phone is gone", cd: "L2-12", cando: "I can report a simple problem and say what happened.", scales: ["Goal-oriented cooperation A2", "Notes, messages and forms A2"] },
        ] },
        { n: 10, title: "复习二", en: "Review 2", place: "Spring Festival in Hangzhou", image: "u10", review: true, lessons: [
          { id: "10-1", title: "过年", en: "Spring Festival", cd: "Review", cando: "I can use everything from HSK 2 together: travel, shop, make plans and tell what happened.", scales: ["Overall spoken interaction A2"] },
        ] },
      ],
    },
    {
      id: "hsk3", label: "HSK 3", cefr: "B1", name: "用自己的话", en: "In my own words",
      blurb: "Work and study, things going wrong, travel, opinions with reasons, stories and plans.",
      exam: { id: "hsk3", title: "HSK 3 模拟考试", en: "HSK 3 mock exam" },
      units: [
        { n: 11, title: "工作和学习", en: "Work and study", place: "The studio", image: "u11", lessons: [
          { id: "11-1", title: "我的工作", en: "My job", cd: "L3-01", cando: "I can describe my job and my workplace in detail.", scales: ["Sustained monologue (describing) B1"] },
          { id: "11-2", title: "开会", en: "A meeting", cd: "L3-02", cando: "I can follow a short meeting and give my view on a plan, with reasons.", scales: ["Formal discussion (meetings) B1", "Understanding interaction between others B1"] },
          { id: "11-3", title: "学中文学了半年", en: "Half a year of Chinese", cd: "L3-03", cando: "I can talk about how long I've been doing things and about my learning.", scales: ["Sustained monologue (describing experience) B1", "Conversation B1"] },
        ] },
        { n: 12, title: "麻烦了", en: "Things go wrong", place: "Repairs, delays, a complaint", image: "u12", lessons: [
          { id: "12-1", title: "空调坏了", en: "The air conditioner is broken", cd: "L3-04", cando: "I can explain a problem at home and arrange a repair.", scales: ["Goal-oriented cooperation B1"] },
          { id: "12-2", title: "火车晚点了", en: "The train is late", cd: "L3-05", cando: "I can deal with a delay or a change of plan and find a solution.", scales: ["Goal-oriented cooperation B1", "Obtaining goods and services B1"] },
          { id: "12-3", title: "我的快递被拿走了", en: "Someone took my parcel", cd: "L3-06", cando: "I can make a complaint and explain what happened in order.", scales: ["Obtaining goods and services B1", "Sustained monologue B1"] },
        ] },
        { n: 13, title: "去旅行", en: "Travel", place: "Leshan and Mount Emei", image: "u13", lessons: [
          { id: "13-1", title: "我们打算去峨眉山", en: "We plan to go to Mount Emei", cd: "L3-07", cando: "I can plan a trip with someone, comparing options and conditions.", scales: ["Goal-oriented cooperation B1", "Informal discussion B1"] },
          { id: "13-2", title: "一边爬山一边聊天", en: "Chatting as we climb", cd: "L3-08", cando: "I can describe what is happening around me on a trip.", scales: ["Sustained monologue (describing) B1"] },
          { id: "13-3", title: "那次旅行", en: "That trip", cd: "L3-09", cando: "I can tell the story of a trip in order, with my feelings about it.", scales: ["Sustained monologue (describing experience) B1", "Creative writing B1"] },
        ] },
        { n: 14, title: "我的看法", en: "Opinions", place: "City life, phones, traditions", image: "u14", lessons: [
          { id: "14-1", title: "大城市还是小城市？", en: "Big city or small city?", cd: "L3-10", cando: "I can compare places and ways of life and say which I prefer, with reasons.", scales: ["Informal discussion B1", "Sustained monologue (putting a case) B1"] },
          { id: "14-2", title: "离不开手机", en: "Can't live without a phone", cd: "L3-11", cando: "I can give and justify my opinion on an everyday issue and respond to others.", scales: ["Informal discussion B1", "Conversation B1"] },
          { id: "14-3", title: "除了春节以外", en: "Besides Spring Festival", cd: "L3-12", cando: "I can explain a custom or tradition and compare it with my own.", scales: ["Sustained monologue (describing) B1", "Mediation: explaining a cultural space B1"] },
        ] },
        { n: 15, title: "故事和将来", en: "Stories and the future", place: "A legend, plans, goodbye", image: "u15", lessons: [
          { id: "15-1", title: "李冰和都江堰", en: "Li Bing and Dujiangyan", cd: "L3-13", cando: "I can understand and retell a short story or piece of history.", scales: ["Reading for information B1", "Sustained monologue (describing experience) B1"] },
          { id: "15-2", title: "我的打算", en: "My plans", cd: "L3-14", cando: "I can talk about my hopes and plans and the conditions for them.", scales: ["Sustained monologue B1", "Conversation B1"] },
          { id: "15-3", title: "再见，成都", en: "Goodbye, Chengdu", cd: "L3-15", cando: "I can say goodbye, thank people, and sum up an experience.", scales: ["Sociolinguistic appropriateness B1", "Sustained monologue B1"] },
        ] },
        { n: 16, title: "复习三", en: "Review 3", place: "Leah's year", image: "u16", review: true, lessons: [
          { id: "16-1", title: "这一年", en: "This year", cd: "Review", cando: "I can use everything from HSK 3 together: tell stories, give opinions with reasons, deal with problems and talk about my plans.", scales: ["Overall spoken interaction B1"] },
        ] },
      ],
    },
  ],
};

export function allUnits() {
  return course.levels.flatMap((l) => l.units.map((u) => ({ ...u, level: l.id })));
}
export function allLessons() {
  return allUnits().flatMap((u) => u.lessons.map((ls, i) => ({ ...ls, unit: u.n, level: u.level, index: i + 1 })));
}
