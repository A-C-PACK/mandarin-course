# Cast sheet for illustrations

The same words describe each person in every prompt (`PEOPLE` in `tools/images.py`), so the
model draws them consistently. Prompts never contain names: a name in a caption tends to be
painted onto the picture as lettering. Clothes may change with the season (winter in Unit 10,
summer in Unit 16) through the `{WHO_LOOK}` tokens (face and hair only); hair, age and build
never change. Each person's signature color matches their avatar ring (DESIGN.md §2).

Everyone is an ordinary contemporary Chengdu resident: everyday clothes, no costumes, no
traditional dress, no props that stand in for a nationality.

| Who | Age, origin | Look (as prompted) | Signature color |
|---|---|---|---|
| **Leah Carter** 李雅 | 27, American, Portland | white (European-American) woman, shoulder-length wavy light-brown hair, a few freckles across the nose and cheeks: **always** (decided in D62, Audit 01 §6: added to the prompt after a render where her face drifted, and kept because most scenes have them; the hero was re-rendered with them and l1-1 retouched with `tools/images.py freckle`); indigo-blue denim jacket over a cream T-shirt, dark trousers, small canvas shoulder bag | indigo `#24477A` |
| **陈静 Chén Jìng** | 29, from Hangzhou, game designer | straight black hair in a neat high ponytail; cinnabar-red cardigan over a white T-shirt, light-grey trousers | cinnabar `#B3261E` |
| **周明 Zhōu Míng** | 45, from Harbin, Leah's manager | tall, short black hair greying at the temples, calm square face; dark-brown zip jacket over a pale-blue collared shirt | brown `#6B4F2A` |
| **张阿姨 Zhāng āyí** | 67, Chengdu, retired teacher, landlady | small and lively, short curly grey permed hair; plum-purple knitted cardigan over a patterned blouse | plum `#7A4E9C` |
| **刘浩 Liú Hào** | 20, her grandson, CS student | slim, short black hair with a fringe; bamboo-green hoodie, jeans, white sneakers | bamboo `#2B6E4B` |
| **马师傅 Mǎ shīfu** | 58, Hui, from Lanzhou, noodle shop | round face, short grey beard; small round white brimless cap, white apron over a rust-orange shirt | rust `#A04A10` |
| **黄医生 Dr. Huáng** | 52, from Guangzhou, clinic doctor | shoulder-length black hair streaked with grey, thin dark-rimmed glasses; white coat over a dark-teal sweater | teal `#245F73` |
| Taxi driver (minor) | 50s | short black hair, light-blue short-sleeved shirt | — |
| **咪咪 Mīmi** (cat) | Zhāng āyí's cat | plump grey tabby with a white chest and four white paws (`{MIMI}`; the only cat drawn in the story, so no other cats in street scenes) | — |

Mǎ shīfu's white cap is the everyday cap many Hui men wear, the one detail that marks him as
Hui; nothing else about him is "ethnic". Dr. Huáng's glasses and white coat identify her role
in the clinic scene only.
