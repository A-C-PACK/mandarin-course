# Audio to redo after the Audit 04 fixes (D89)

Built from the audio manifests of HEAD `5e4a358` and of the Audit 04 change, compared by clip id. A clip id comes from
the voice and the text, so a changed line gets a new id. `npm run build` lists these 13 as not recorded or not passed
until they're redone; `npm run draft` builds without them.

## Record: new or changed lines (7)

| Voice | Clip id | Text | Pinyin | Where |
|---|---|---|---|---|
| LEAH | `f190fe684e38` | 对，他是医生，在波特兰工作。你有没有哥哥姐姐？ | Duì, tā shì yīshēng, zài Bōtèlán gōngzuò. Nǐ yǒu méiyǒu gēge jiějie? | 2.1 role play model (N7; was 是，…, `03736e172f5d`) |
| LEAH | `176ecdcca1ff` | 太好了！你回杭州吗？ | Tài hǎo le! Nǐ huí Hángzhōu ma? | 4.1 listen (N1; was 你去杭州吗, `e08f4562eced`) |
| LEAH | `21012eb6c058` | 星期六下午你有时间吗？两点半，在人民公园门口见，怎么样？ | Xīngqīliù xiàwǔ nǐ yǒu shíjiān ma? Liǎng diǎn bàn, zài Rénmín Gōngyuán ménkǒu jiàn, zěnmeyàng? | u04 speaking model (N15; was one turn, `f81251723ea3`) |
| LEAH | `3e5f759ff17e` | 好，星期六见！ | Hǎo, xīngqīliù jiàn! | u04 speaking model (N15) |
| CHEN | `aa7b4d27140f` | 不回。国庆节回去。星期六你有时间吗？我们去人民公园喝茶吧！ | Bù huí. Guóqìng Jié huíqu. Xīngqīliù nǐ yǒu shíjiān ma? Wǒmen qù Rénmín Gōngyuán hē chá ba! | 4.1 listen (N1; was 不去。国庆节去。…, `5764b1abf955`) |
| CHEN | `e432600cdee2` | 好啊！ | Hǎo a! | u04 speaking model (N15) |
| LIU | `45fd7204a35f` | 你是说我外婆？外婆不是奶奶。我爸爸的妈妈是奶奶，我妈妈的妈妈是外婆。 | Nǐ shì shuō wǒ wàipó? Wàipó bú shì nǎinai. Wǒ bàba de māma shì nǎinai, wǒ māma de māma shì wàipó. | 2.1 listen and notice (N7; was 你说我外婆, `7df3f712c0c9`) |

The 3.2 role-play line 大碗的？小碗的？要鸡蛋吗？ (MA) is already recorded: it's the same text as the 3.2 listening line.

## Record again: same text, a different reading (1)

| Voice | Clip id | Text | Was | Now |
|---|---|---|---|---|
| SERENA | `d83fee90ecc3` | 只 (word card, 2.1) | zhǐ | **zhī** (measure word, E1). The take on file dips like a 3rd tone. |

## Re-key only: the pinyin is written differently, the sound is the same (5)

Run the machine check again (`tools/audio.py --verify`) so `audio/qa.json` matches the new pinyin. No new take is
needed unless the check fails.

| Voice | Clip id | Text | Was | Now |
|---|---|---|---|---|
| SERENA | `b3df75014b7b` | 微信号 | Wēixìn hào | Wēixìnhào (N5) |
| LEAH | `ff6cdd58786b` | 一点点。我用拼音打字。 | … dǎ zì. | … dǎzì. (N11) |
| ZHANG | `6c14a250b961` | 没关系。早点休息，晚安！ | Zǎodiǎn xiūxi | Zǎo diǎn xiūxi (N10) |
| NARRATOR | `17f536c684c2` | 玉林语言交换报名表… (1.3 form) | bàomíng biǎo, Wēixìn hào | bàomíngbiǎo, Wēixìnhào (N5) |
| MA | `361d0838333e` | 可以，可以！……来，两碗牛肉面，一杯茶。请慢用！ | … kěyǐ!... lái, … | … kěyǐ!... Lái, … (E10) |

## Retired (6)

`03736e172f5d`, `e08f4562eced`, `5764b1abf955`, `f81251723ea3`, `7df3f712c0c9`, `ddb2d3d83f32` are no longer used.

## For a human ear (Audit 04 §8, not changed here)

`654a4ebce327` 我会说一点儿 (weak -r) and `b149fa834bd8` 阿姨，这是您女儿吗？ (您 heard as 你 by Whisper).
