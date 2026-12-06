// 句型 Patterns: the 24 sentence patterns of SYLLABUS §5. Each appears on patterns.html once its
// lesson is published, and its practice unlocks when the learner finishes that lesson.
// formula: English slots and [[Chinese]] parts joined by " + ". examples: { en, zh: [accepted answers…] }.
// Examples for lessons not yet built are provisional (from SYLLABUS §5); revise them with their lessons.
export default [
  { n: 1, formula: "A + [[是]] + B", en: "A is B (identity, nationality, job)", lesson: "1-2", examples: [{ en: "I'm American.", zh: ["我是美国人。"] }] },
  { n: 2, formula: "Statement + [[吗？]]", en: "Yes/no questions", lesson: "1-1", examples: [{ en: "Are you Lǐ Yǎ?", zh: ["你是李雅吗？"] }, { en: "Are you Chén Jìng?", zh: ["你是陈静吗？"] }, { en: "Are you a manager?", zh: ["你是经理吗？", "您是经理吗？"] }] },
  { n: 3, formula: "[[有]] / [[没有]] + thing", en: "to have, not to have", lesson: "2-1", examples: [{ en: "I have an older brother.", zh: ["我有一个哥哥。"] }] },
  { n: 4, formula: "Place + [[有]] + thing", en: "there is / there are", lesson: "2-3", examples: [{ en: "There's a supermarket nearby.", zh: ["附近有一个超市。"] }] },
  { n: 5, formula: "[[在]] + place + verb", en: "doing something somewhere", lesson: "2-3", examples: [{ en: "I work at a company.", zh: ["我在公司工作。"] }] },
  { n: 6, formula: "[[想]] / [[要]] + verb", en: "want to, would like to", lesson: "3-2", examples: [{ en: "I'd like to drink tea.", zh: ["我想喝茶。"] }] },
  { n: 7, formula: "[[喜欢]] + verb", en: "like doing something", lesson: "3-3", examples: [{ en: "I like eating spicy food.", zh: ["我喜欢吃辣的。"] }] },
  { n: 8, formula: "Time + verb", en: "time before the verb", lesson: "4-2", examples: [{ en: "I get up at seven every day.", zh: ["我每天七点起床。"] }] },
  { n: 9, formula: "[[会]] / [[能]] / [[可以]] + verb", en: "can: know how to, be able to, be allowed to", lesson: "4-3", examples: [{ en: "I can speak a little Chinese.", zh: ["我会说一点儿中文。"] }] },
  { n: 10, formula: "[[在]] / [[正在]] + verb + [[呢]]", en: "doing something right now", lesson: "4-3", examples: [{ en: "I'm cooking.", zh: ["我在做饭呢。"] }] },
  { n: 11, formula: "[[从]] + A + [[到]] + B", en: "from A to B", lesson: "6-2", examples: [{ en: "From here to the metro station is ten minutes.", zh: ["从这儿到地铁站要十分钟。"] }] },
  { n: 12, formula: "[[是]] + detail + verb + [[的]]", en: "how, when or where something happened", lesson: "6-3", examples: [{ en: "I came by high-speed train.", zh: ["我是坐高铁来的。"] }] },
  { n: 13, formula: "A + [[比]] + B + adjective", en: "comparing two things", lesson: "7-1", examples: [{ en: "This one is cheaper than that one.", zh: ["这件比那件便宜。"] }] },
  { n: 14, formula: "Verb + [[过]]", en: "have done before (experience)", lesson: "8-2", examples: [{ en: "I've been to Beijing.", zh: ["我去过北京。"] }] },
  { n: 15, formula: "Verb + [[{得|de}]] + adjective", en: "how well something is done", lesson: "8-2", examples: [{ en: "She speaks fast.", zh: ["她说得很快。"] }] },
  { n: 16, formula: "[[因为]] … + [[所以]] …", en: "because …, so …", lesson: "9-1", examples: [{ en: "Because it rained, I didn't go.", zh: ["因为下雨，所以我没去。"] }] },
  { n: 17, formula: "[[一]] … + [[就]] …", en: "as soon as …", lesson: "6-2", examples: [{ en: "I'll call you as soon as I get home.", zh: ["我一到家就给你打电话。"] }] },
  { n: 18, formula: "[[先]] … + [[然后]] …", en: "first …, then …", lesson: "11-1", examples: [{ en: "First we eat, then we go to a movie.", zh: ["先吃饭，然后去看电影。"] }] },
  { n: 19, formula: "[[不但]] … + [[而且]] …", en: "not only …, but also …", lesson: "11-2", examples: [{ en: "He can not only sing, he sings very well.", zh: ["他不但会唱，而且唱得很好。"] }] },
  { n: 20, formula: "[[把]] + object + verb + result", en: "doing something to something", lesson: "12-1", examples: [{ en: "Please close the door.", zh: ["请把门关上。"] }] },
  { n: 21, formula: "[[被]] + (agent) + verb", en: "the passive: something was done", lesson: "12-3", examples: [{ en: "My parcel was taken.", zh: ["我的快递被拿走了。"] }] },
  { n: 22, formula: "[[如果]] … + [[就]] …", en: "if …, then …", lesson: "13-1", examples: [{ en: "If it rains tomorrow, we won't go.", zh: ["如果明天下雨，我们就不去了。"] }] },
  { n: 23, formula: "[[越来越]] + adjective", en: "more and more", lesson: "14-1", examples: [{ en: "Chengdu is getting hotter and hotter.", zh: ["成都越来越热了。"] }] },
  { n: 24, formula: "[[除了]] … [[以外]] + [[{还|hái}]] …", en: "besides …, also …", lesson: "14-3", examples: [{ en: "Besides Spring Festival, I also like the Mid-Autumn Festival.", zh: ["除了春节以外，我还喜欢中秋节。"] }] },
];
