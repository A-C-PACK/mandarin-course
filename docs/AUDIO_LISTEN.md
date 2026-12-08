# Clips to check by ear

Written by `tools/audio.py --listen` (Decision D45). These clips passed the audio QA only
under the proper-name rule: Whisper wrote a listed name as its nearest common word
(陈静 *Chén Jìng* as 陈进 *Chén Jìn*, Carter as 卡特), and a second Whisper pass prompted
with the name wrote the name itself. A machine can't tell a clear *-ing* from *-in*, so
please listen: if a name sounds wrong, note the clip id and re-record it with
`$PY tools/audio.py --ids <id>`.

Open this file from the checkout (VS Code preview or any Markdown viewer); each link plays
`audio/<id>.mp3` on this machine.

**1 clip**

| Play | Voice | Line | Whisper heard | Prompted pass | Note |
|---|---|---|---|---|---|
| [▶ 93a63f1a6fe5](../audio/93a63f1a6fe5.mp3) | CHEN | Carter是姓吗？ | 卡特是姓吗? | Carter是姓吗? | Carter heard as 卡特 |

## Waived clips

These never passed a machine check (audio/qa_waivers.json gives the reason); the site uses
the best take. Please listen and say whether each is acceptable.

| Play | Voice | Text | Why waived |
|---|---|---|---|
| [▶ 91615737d6ad](../audio/91615737d6ad.mp3) | VARIOUS_F | 妈、麻、马、骂。 | Tone drill 妈、麻、马、骂 (mā má mǎ mà). Whisper writes a lone "ma" by frequency, almost always 妈 (in 30+ takes it wrote 麻 never and 骂 rarely), so no take can pass the transcript check. The kept take was chosen instead by splitting it at its pauses and requiring each of the four syllables to fit its tone (1, 2, 3, 4) by Sixty Radicals' single-syllable rule, measured from the voice's own pitch, plus the normal pitch-drift and speaker checks (record field syllable_tones_fit). Listed in docs/AUDIO_LISTEN.md for a human ear. |
| [▶ b9ddea1902f5](../audio/b9ddea1902f5.mp3) | LEAH | 妈、麻、马、骂。 | Tone drill 妈、麻、马、骂 (mā má mǎ mà). Whisper writes a lone "ma" by frequency, almost always 妈 (in 30+ takes it wrote 麻 never and 骂 rarely), so no take can pass the transcript check. The kept take was chosen instead by splitting it at its pauses and requiring each of the four syllables to fit its tone (1, 2, 3, 4) by Sixty Radicals' single-syllable rule, measured from the voice's own pitch, plus the normal pitch-drift and speaker checks (record field syllable_tones_fit). Listed in docs/AUDIO_LISTEN.md for a human ear. |
| [▶ bb55fed1836c](../audio/bb55fed1836c.mp3) | SERENA | 什么 | Word card 什么 shénme. Whisper hears 什么 every time, but no take passes the two-syllable tone check: in about 90 Serena takes (8 carrier sentences, instructions or a 神么 stand-in; up to 20 seeds each) the first half always falls and the rise lands on 么, as said in a question (这个词读作…什么?). The check is the Tone Trainer's and was not loosened (D45). Best take kept; listed in docs/AUDIO_LISTEN.md for a human ear. |
