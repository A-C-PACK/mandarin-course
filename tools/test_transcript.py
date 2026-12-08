#!/usr/bin/env python3
"""Unit tests for tools/transcript.py (number normalization and the proper-name rule).
    ~/projects/curso-espanol/.venv/bin/python tools/test_transcript.py [-v]"""
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import transcript as T  # noqa: E402

NAMES = ["陈静", "李雅", "赵阿姨"]
LATIN = {"Carter": ["卡特"], "Leah": ["莉亚"]}


class Numbers(unittest.TestCase):
    def n(self, script, heard):
        return T._han(T.normalize_heard(script, heard))

    def test_cardinal(self):
        self.assertEqual(T.cardinal(108), "一百零八")
        self.assertEqual(T.cardinal(10), "十")
        self.assertEqual(T.cardinal(15), "十五")
        self.assertEqual(T.cardinal(110), "一百一十")
        self.assertEqual(T.cardinal(2005, "两"), "两千零五")
        self.assertEqual(T.cardinal(20000, "两"), "两万")
        self.assertEqual(T.cardinal(10086), "一万零八十六")
        self.assertEqual(T.cardinal(0), "零")

    def test_phone_grouped(self):
        s = "幺三八，二六五七，零四幺八。"
        self.assertEqual(self.n(s, "138 2657 0418"), "幺三八二六五七零四幺八")

    def test_phone_one_run(self):
        s = "我的手机号码是幺八六，七二零九，三幺五五。"
        self.assertEqual(self.n(s, "我的手机号码是18672093155。"), "我的手机号码是幺八六七二零九三幺五五")

    def test_room_digitwise(self):
        self.assertEqual(self.n("我住幺零八。", "我住108。"), "我住幺零八")

    def test_room_cardinal(self):
        self.assertEqual(self.n("我住一百零八。", "我住108。"), "我住一百零八")

    def test_liang(self):
        self.assertEqual(self.n("两千块。", "2000块"), "两千块")
        self.assertEqual(self.n("二零二六年", "2026年"), "二零二六年")

    def test_heard_yi_for_yao(self):
        self.assertEqual(self.n("我住幺零八。", "我住一零八。"), "我住幺零八")

    def test_yi_stays_where_script_says_yi(self):
        self.assertEqual(self.n("一个人", "一个人"), "一个人")
        # 幺 is only taken where the script has it: a heard 一 elsewhere stays 一
        self.assertEqual(self.n("幺零八，一个人", "108一个人"), "幺零八一个人")

    def test_ling_circle(self):
        self.assertEqual(self.n("二零二六年", "二〇二六年"), "二零二六年")

    def test_fullwidth_and_decimal(self):
        self.assertEqual(self.n("三点五", "３.５"), "三点五")

    def test_prompt_echo(self):
        self.assertEqual(self.n("公司", "公司，使用简体中文。"), "公司")

    def test_fullwidth_glitch(self):
        self.assertEqual(self.n("我叫陈静。欢迎，欢迎！", "我叫陈静９欢迎９欢迎９"), "我叫陈静欢迎欢迎")
        self.assertEqual(self.n("再见", "再见０"), "再见")
        # a full-width run is still a number
        self.assertEqual(self.n("我住幺零八。", "我住１０８。"), "我住幺零八")

    def test_wrong_digits_still_wrong(self):
        self.assertNotEqual(self.n("我住幺零八。", "我住109。"), "我住幺零八")


class Names(unittest.TestCase):
    def test_nasal_only(self):
        self.assertTrue(T.nasal_only("jing4", "jin4"))
        self.assertTrue(T.nasal_only("jin4", "jing4"))
        self.assertTrue(T.nasal_only("sheng1", "shen1"))
        self.assertFalse(T.nasal_only("jing4", "jin3"))     # tone differs
        self.assertFalse(T.nasal_only("jing4", "qing4"))    # initial differs
        self.assertFalse(T.nasal_only("zhao4", "zha4"))
        self.assertFalse(T.nasal_only("jing4", "jing4"))

    def test_chen_jing(self):
        fixed, notes = T.name_substitute("我叫陈静。欢迎，欢迎！", "我叫陈进。欢迎,欢迎。", NAMES)
        self.assertEqual(T._han(fixed), "我叫陈静欢迎欢迎")
        self.assertEqual(len(notes), 1)
        self.assertIn("陈静", notes[0])

    def test_not_a_name(self):
        # the same nasal slip outside a listed name is not excused
        fixed, notes = T.name_substitute("我很高兴。", "我很高心。", NAMES)
        self.assertEqual(notes, [])
        fixed, notes = T.name_substitute("今天", "金天", NAMES)
        self.assertEqual(notes, [])

    def test_name_other_slip(self):
        fixed, notes = T.name_substitute("赵阿姨，您好！", "扎阿姨您好。", NAMES)
        self.assertEqual(notes, [])
        fixed, notes = T.name_substitute("我叫陈静。", "我叫陈金。", NAMES)   # jin1: tone differs
        self.assertEqual(notes, [])

    def test_latin(self):
        fixed, notes = T.name_substitute("Carter是姓吗？", "卡特是姓吗?", NAMES, LATIN)
        self.assertEqual(T._han(fixed), "是姓吗")
        self.assertEqual(notes, ["Carter heard as 卡特"])

    def test_latin_wrong_place_or_word(self):
        fixed, notes = T.name_substitute("Carter是姓吗？", "是姓吗卡特", NAMES, LATIN)
        self.assertEqual(notes, [])
        fixed, notes = T.name_substitute("Carter是姓吗？", "卡拉是姓吗", NAMES, LATIN)
        self.assertEqual(notes, [])

    def test_latin_two_words(self):
        fixed, notes = T.name_substitute("我叫Leah Carter。", "我叫莉亚卡特", NAMES, LATIN)
        self.assertEqual(T._han(fixed), "我叫")
        self.assertEqual(len(notes), 2)

    def test_load_names(self):
        names, latin = T.load_names(pathlib.Path(__file__).resolve().parent.parent)
        self.assertIn("陈静", names)
        self.assertIn("Carter", latin)


if __name__ == "__main__":
    unittest.main()
