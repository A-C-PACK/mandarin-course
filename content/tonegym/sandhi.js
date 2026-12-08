// Tone gym · sandhi drills (SYLLABUS §1 "Tone gym"): 一 and 不 before each tone, and 3 + 3.
// Each item: group, the word with its pinyin as said ({…|…}: the display policy's spoken tones),
// `said` = the tone actually heard on the first syllable, `next` = the citation tone of the second.
export default {
  items: [
    { group: "bu", zh: "{不吃|bù chī}", en: "not eat", said: 4, next: 1 },
    { group: "bu", zh: "{不忙|bù máng}", en: "not busy", said: 4, next: 2 },
    { group: "bu", zh: "{不好|bù hǎo}", en: "not good", said: 4, next: 3 },
    { group: "bu", zh: "{不是|bú shì}", en: "isn't, not", said: 2, next: 4 },
    { group: "bu", zh: "{不去|bú qù}", en: "not go", said: 2, next: 4 },
    { group: "bu", zh: "{不客气|bú kèqi}", en: "you're welcome", said: 2, next: 4 },
    { group: "yi", zh: "{一天|yì tiān}", en: "one day", said: 4, next: 1 },
    { group: "yi", zh: "{一年|yì nián}", en: "one year", said: 4, next: 2 },
    { group: "yi", zh: "{一起|yìqǐ}", en: "together", said: 4, next: 3 },
    { group: "yi", zh: "{一个|yí ge}", en: "one (of something)", said: 2, next: 4 },
    { group: "yi", zh: "{一样|yíyàng}", en: "the same", said: 2, next: 4 },
    { group: "yi", zh: "{第一|dì-yī}", en: "first", said: 1, next: 0, last: true },
    { group: "33", zh: "{你好|nǐ hǎo}", en: "hello", said: 2, next: 3 },
    { group: "33", zh: "{可以|kěyǐ}", en: "may, can", said: 2, next: 3 },
    { group: "33", zh: "{很好|hěn hǎo}", en: "very good", said: 2, next: 3 },
    { group: "33", zh: "{水果|shuǐguǒ}", en: "fruit", said: 2, next: 3 },
    { group: "33", zh: "{洗澡|xǐzǎo}", en: "to take a bath", said: 2, next: 3 },
  ],
};
