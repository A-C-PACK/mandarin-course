# Clips to check by ear

Written by `tools/audio.py --listen` (Decision D45). These clips passed the audio QA only
under the proper-name rule: Whisper wrote a listed name as its nearest common word
(陈静 *Chén Jìng* as 陈进 *Chén Jìn*, Carter as 卡特), and a second Whisper pass prompted
with the name wrote the name itself. A machine can't tell a clear *-ing* from *-in*, so
please listen: if a name sounds wrong, note the clip id and re-record it with
`$PY tools/audio.py --ids <id>`.

Open this file from the checkout (VS Code preview or any Markdown viewer); each link plays
`audio/<id>.mp3` on this machine.

**3 clips**

| Play | Voice | Line | Whisper heard | Prompted pass | Note |
|---|---|---|---|---|---|
| [▶ 93a63f1a6fe5](../audio/93a63f1a6fe5.mp3) | CHEN | Carter是姓吗？ | 卡特是姓吗? | Carter是姓吗? | Carter heard as 卡特 |
| [▶ a9f6f43aa802](../audio/a9f6f43aa802.mp3) | CHEN | 李雅，现在几点？ | 莉雅,现在几点Ｂ。 | 李雅： 现在几点： | 李雅: 莉 (li4) heard for 李 (li3) |
| [▶ b5a1e5f07e73](../audio/b5a1e5f07e73.mp3) | LIU | 李雅姐，中秋节快乐！ | 莉娅姐中秋节快乐。 | 李雅姐：中秋节快乐：。 | 李雅: 莉娅 (li4 ya4) heard for 李雅 (li3 ya3) |
