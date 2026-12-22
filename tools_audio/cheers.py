"""One cheer song per hero: the whole stand sings two lines, then calls hits and home runs with his name. python3 cheers.py part nparts"""
from music import *
import json
# id: [name, minor?, key (midi of the tonic near C5), bpm, line A, melody A, line B, melody B, rhythm A, rhythm B, call style]
MAJ, MIN = [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]
H = {
 'houyi': ['后羿', 1, 'E4', 158, '后羿拉弓射太陽', '1 3 4 5 7 5 4', '一箭穿過外野牆', '3 4 5 3 2 -7 1', 'a', 'b', 0],
 'fujin': ['風神', 0, 'F4', 166, '大風吹啊大風吹', '5 5 6 5 3 2 3', '吹到球兒飛不回', '5 5 6 5 3 2 1', 'b', 'a', 1],
 'kintaro': ['金太郎', 0, 'G4', 150, '金太郎騎大黑熊', '1 1 2 3 5 5 3', '力氣大到嚇死人', '6 6 5 3 2 3 1', 'a', 'a', 2],
 'bajie': ['豬八戒', 0, 'F4', 148, '八戒八戒快快跑', '3 3 5 5 6 5 3', '跑完請你吃肉包', '2 3 5 3 2 2 1', 'b', 'b', 3],
 'nezha': ['哪吒', 0, 'E4', 172, '風火輪呀轉轉轉', '1 3 5 +1 7 6 5', '三太子來踢翻天', '6 5 4 3 4 2 1', 'a', 'c', 1],
 'susanoo': ['須佐之男', 1, 'A4', 162, '須佐之男一刀斬', '5 5 6 5 4 3 4', '八岐大蛇也腿軟', '5 4 3 4 3 2 1', 'c', 'a', 0],
 'tengu': ['天狗', 0, 'D4', 164, '天狗鼻子長又長', '6 5 6 +1 6 5 3', '一棒打到月亮上', '2 3 5 6 5 2 1', 'a', 'b', 2],
 'wujing': ['沙悟淨', 0, 'G4', 146, '悟淨師弟最可靠', '5 3 3 5 6 6 5', '默默打出大號砲', '+1 6 5 3 5 2 1', 'b', 'a', 3],
 'wukong': ['孫悟空', 1, 'E4', 174, '金箍棒呀變變變', '1 1 3 4 5 5 7', '一棒打上南天門', '+1 7 5 4 3 2 1', 'c', 'a', 1],
 'kitsune': ['九尾狐', 1, 'F4', 156, '九條尾巴搖啊搖', '5 6 5 4 3 4 5', '迷得投手昏了頭', '+1 7 6 5 4 2 1', 'a', 'b', 2],
 'issun': ['一寸法師', 0, 'A4', 168, '身體小小志氣高', '1 2 3 1 5 5 5', '針也能打全壘打', '6 5 3 1 2 2 1', 'b', 'b', 0],
 'urashima': ['浦島太郎', 0, 'E4', 154, '騎著烏龜上球場', '3 5 6 6 5 3 5', '打開寶盒嚇一跳', '6 +1 6 5 3 2 1', 'a', 'c', 3],
 'zeus': ['宙斯', 1, 'E4', 160, '轟隆轟隆打雷啦', '1 1 5 5 4 3 2', '宙斯大神發火啦', '3 3 4 5 7 7 +1', 'b', 'a', 0],
 'loki': ['洛基', 1, 'G4', 170, '真的假的猜猜看', '1 2 3 1 4 3 2', '洛基騙你團團轉', '3 4 5 3 2 -7 1', 'c', 'b', 1],
 'hades': ['黑帝斯', 1, 'A4', 144, '地獄大門打開囉', '1 1 1 -7 1 3 2', '投手一個也別走', '3 4 5 5 4 2 1', 'a', 'a', 3],
 'heracles': ['海克力士', 0, 'E4', 152, '肌肉肌肉大肌肉', '5 5 +1 +1 7 6 5', '海克力士捶下去', '3 4 5 3 2 2 1', 'b', 'c', 2],
 'hermes': ['荷米斯', 0, 'G4', 178, '翅膀鞋子跑得快', '1 1 1 3 5 5 6', '一眨眼就回本壘', '5 4 3 4 2 2 1', 'a', 'b', 1],
 'athena': ['雅典娜', 0, 'F4', 160, '智慧女神雅典娜', '5 +1 +1 7 6 5 5', '早就看穿你的球', '4 4 3 3 2 -7 1', 'c', 'a', 0],
 'achilles': ['阿基里斯', 1, 'D4', 166, '全身上下打不穿', '5 4 5 7 5 4 5', '拜託別踢他腳跟', '+1 7 5 4 5 2 1', 'a', 'b', 2],
 'odin': ['奧丁', 1, 'F4', 150, '獨眼大神看得清', '1 3 5 5 6 5 4', '長槍一揮定輸贏', '3 3 2 2 -7 2 1', 'b', 'a', 3],
 'apollo': ['阿波羅', 0, 'D4', 164, '太陽太陽出來了', '3 4 5 5 +1 7 6', '阿波羅呀亮晶晶', '5 6 5 3 4 2 1', 'a', 'c', 1],
 'medusa': ['梅杜莎', 1, 'G4', 154, '千萬不要看她眼', '3 3 2 1 4 4 3', '看了變成大石頭', '5 6 5 4 3 2 1', 'c', 'b', 0],
 'thor': ['索爾', 1, 'E4', 168, '鎚子鎚子飛出去', '5 5 +1 +1 7 5 4', '索爾一鎚打爆你', '3 4 5 7 5 7 +1', 'b', 'a', 2],
 'chronos': ['克羅諾斯', 1, 'F4', 148, '滴答滴答時間到', '1 5 1 5 4 3 2', '時光老人送你走', '3 5 4 3 2 -7 1', 'a', 'a', 3],
}
RH = {'a': [(0, 2), (2, 2), (4, 1), (5, 1), (6, 2), (8, 2), (10, 4)], 'b': [(0, 2), (2, 1), (3, 1), (4, 2), (6, 2), (8, 2), (10, 4)], 'c': [(0, 1), (1, 1), (2, 2), (4, 1), (5, 1), (6, 2), (8, 4)]}
CALL = [('5 5 6 5', '6 6 6 5 5 5'), ('1 3 1 5', '5 5 5 6 6 5'), ('5 3 5 6', '+1 6 5 +1 6 5'), ('3 2 3 5', '5 6 5 5 3 2')]
NM = {2: [(0, 3), (4, 3)], 3: [(0, 2), (2, 2), (4, 3)], 4: [(0, 2), (2, 2), (4, 2), (6, 2)]}
def deg(s, root, minor): sc = MIN if minor else MAJ; o = 12 if s[0] == '+' else -12 if s[0] == '-' else 0; return root + sc[int(s.lstrip('+-')) - 1] + o
TRI = lambda minor: ([(0, 'm'), (3, ''), (5, 'm'), (7, 'm'), (8, ''), (10, '')] if minor else [(0, ''), (2, 'm'), (5, ''), (7, ''), (9, 'm')])
NAMES = 'C C# D D# E F F# G G# A A# B'.split()
def harmonize(mel, root, minor, st_bars):  # best-fitting triad for each bar, home chord at both ends
    out = []; prev = None
    for b in range(st_bars):
        best = None
        for iv, q in TRI(minor):
            pcs = {(root + iv + x) % 12 for x in CH[q]}; sc = sum(d * (1.6 if s % 8 == 0 else 1) * (1 if m % 12 in pcs else -0.8) for s, m, d in mel if b * 8 <= s < b * 8 + 8)
            if iv == prev: sc -= 1.6
            if b in (0, st_bars - 1): sc += 5 if iv == 0 else 0
            if b == st_bars - 2: sc += 2.5 if iv in (7, 10) else 0
            if best is None or sc > best[0]: best = (sc, iv, q)
        prev = best[1]; out.append(NAMES[(root + best[1]) % 12] + best[2])
    return out
def song(k):
    name, minor, key, bpm, la, ma, lb, mb, ra, rb, cs = H[k]; root = midi(key); st = 60 / bpm / 2; M = Mix(64 * st); sung = []; yell = []
    for off, txt, me, rh in ((0, la, ma, RH[ra]), (16, lb, mb, RH[rb])):
        for (s, d), p, m in zip(rh, pinyin(txt), me.split()): sung.append((off + s, deg(m, root, minor), d, p))
    c1, c2 = CALL[cs]
    for (s, d), p, m in zip([(0, 2), (2, 2), (4, 2), (6, 2)], pinyin('安打安打'), c1.split()): sung.append((32 + s, deg(m, root, minor), d, p))
    for (s, d), p, m in zip([(0, 1), (1, 1), (2, 2), (4, 1), (5, 1), (6, 2)], pinyin('全壘打全壘打'), c2.split()): sung.append((48 + s, deg(m, root, minor), d, p))
    pn = pinyin(name); top = deg('5', root, minor)
    for off, up in ((40, 0), (56, 2)):
        for i, ((s, d), p) in enumerate(zip(NM[len(pn)], pn)): yell.append((off + s, top + up + (2 if i == len(pn) - 1 else 0), d, p))
    mel = [(s, m, d) for s, m, d, _ in sung]; ch = harmonize(mel + [(s, top, d) for s, _, d, _ in yell], root, minor, 8)
    beat = {0: 'K...K...K...K.K.' '/....S.......S...' '/c...c...c.c.c...', 1: 'K..KK...K.K.....' '/....S.......S..S' '/c.......c.......', 2: 'K...K...K...K...' '/..S.S.SS..S.S.SS' '/....c.......c...', 3: 'K.....K.K.......' '/....S.......S...' '/c...c...c...c...'}[cs]
    CL = 'K...K...K...K...' '/....S.......S...' '/c.c.c...c.c.c...' ; NMB = 'K...K...K.......' '/S...S...S.......' '/O...O...O.......'
    drums(M, st, 8, lambda b: CR(beat) if b == 0 else NMB if b in (5, 7) else CL if b in (4, 6) else beat, {3: 'K...K...K...K...' '/S...S...S.SSSSSS' '/c...c...c.c.c...'}, 0.9); comp_bass(M, ch, st, 'rrrrrrrr' if cs in (1, 0) else 'r-rrf-rr'); comp_gtr(M, ch, st, 'X--X--X-', 0.8)
    for s, m, d in mel: M.add('brass', s * st, brass(m + 12, d * st * 0.94), 0.15); M.add('brass', s * st, brass(m, d * st * 0.94), -0.3, 0.5)
    for b in (1, 3): # trumpets answer in the gap after each line
        r, q = chord(ch[b]); r = 72 + (r % 12) - (12 if r % 12 > 7 else 0)
        for j, x in enumerate((0, q[1], q[2])): M.add('brass', (b * 8 + 6 + j * 0.66) * st, brass(r + x, st * 0.6), 0.3, 0.6)
    for b in (5, 7): M.add('perc', (b * 8 + 6) * st, whistle(st * 0.5), 0, 1.2); M.add('perc', (b * 8 + 7) * st, whistle(st * 0.9), 0, 1.2)
    for line, sh, kk, g in ((sung, False, 15, 1.0), (yell, True, 20, 1.25)):
        y, P = crowd(line, 64 * st, st, kk, sh); on = np.abs(y) > np.abs(y).max() * 0.02; y = y / np.sqrt((y[on] ** 2).mean()) * 0.15 * g; M.add('vox', -P % (M.n / SR), y, -0.1); M.add('vox', (0.012 - P) % (M.n / SR), y, 0.3, 0.6)
    B = M.b; lv = dict(LV, vox=2.1, brass=0.95, gtr=0.4, drums=0.52, perc=0.55, bass=0.85); mix = sum(x * lv.get(b, 1) for b, x in B.items()); mix += reverb(sum(B[b] * v for b, v in {'vox': 1.0, 'brass': 0.4, 'perc': 0.4, 'drums': 0.12}.items()), 1.9) * 0.55
    LOOPS.add('c_' + k); x = master(mix, 0.19); write('c_' + k, x.mean(0, keepdims=True), '64k'); return {'len': M.n / SR, 'st': st, 'ch': ch}
if __name__ == '__main__':
    p, n = int(sys.argv[1]), int(sys.argv[2]); ks = list(H)[p::n]
    for k in ks: print(k, song(k), flush=True)
