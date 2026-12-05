"""回憶劇情「觀察紀錄被改掉」的音效：用純 Python 合成，不需要另外安裝套件。

執行：python tools/make_record_edit_sfx.py
輸出：Sound effects/介面/紀錄修改.wav（會覆蓋同名檔案）
程式名稱：js/sfx.js 的 storyEdit
用在：艾德林回憶05，紀錄表上「異常」被改成「無異常」的那一頁（每頁 sfx 選「修改紀錄」）

聲音的樣子（大約 1.1 秒）：
  1. 按三下刪除鍵（喀、喀、喀，一下比一下輕）→ 把「異常」刪掉
  2. 很快打四下字（嗒嗒嗒嗒）→ 打上「無異常」
  3. 一聲低低的、短短的電子確認音（兩個音往上）→ 存檔
  整體壓低、悶一點，因為是深夜偷偷改紀錄，不要太歡樂。

想改音色：改下面 make_record_edit() 裡的時間、音高、音量；最後 finish(…, peak) 的 peak 決定整體多大聲。
做好之後也可以在「音效編輯器」試聽、調音量。
"""
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from make_missing_sfx import blank, tone, noise, lowpass, echo, finish, save, note   # 共用的合成小工具

random.seed(5)   # 固定亂數，每次產生的檔案都一樣


def key_click(buf, t, gain=1.0, heavy=False):
    """一下鍵盤：先「喀」的一小段高音雜訊，再一點點低沉的「咚」（按到底）"""
    noise(buf, t, .018, gain=.55 * gain, low=1800, high=7000, curve=9)
    noise(buf, t + .004, .03, gain=(.35 if heavy else .22) * gain, low=200, high=1400, curve=7)
    tone(buf, t, .03, 190 if heavy else 240, 150, wave_type='sine', gain=.18 * gain, curve=8)


def make_record_edit():
    buf = blank(1.25)
    # 1. 刪除鍵三下（比較重、間隔平均）
    for i, t in enumerate([.02, .16, .29]):
        key_click(buf, t, gain=1 - i * .12, heavy=True)
    # 2. 打字四下（輕、快、間隔有點不規則才像真的在打）
    t = .5
    for gap in [0, .075, .07, .085]:
        t += gap
        key_click(buf, t + random.uniform(-.006, .006), gain=random.uniform(.6, .8))
    # 3. 存檔確認音：兩個短音往上（Mi → La），柔和的三角波
    tone(buf, .9, .09, note(76), wave_type='triangle', gain=.16, curve=5)
    tone(buf, .98, .2, note(81), wave_type='triangle', gain=.16, curve=6)
    buf = lowpass(buf, 6500)                       # 悶一點，不刺耳
    buf = echo(buf, delay=.07, feedback=.22, wet=.18)   # 一點點房間的空間感
    return finish(buf, .7)


if __name__ == '__main__':
    save('介面/紀錄修改.wav', make_record_edit())
