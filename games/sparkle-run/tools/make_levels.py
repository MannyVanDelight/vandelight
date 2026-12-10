# Builds the World 1 level files in ../levels/ (handover §8 format).
# Run from the sparkle-run folder:  python3 tools/make_levels.py
#
# Level rules from the handover: one gimmick per level, four beats
# (introduce safely, develop, twist, victory lap), checkpoints every ~20 s,
# comfortable jumps with slack on the main path, 100 gems, 3 golden apples on
# optional paths, 1 hidden moon shard, Rainbow Gates on long flat stretches.
#
# Main-path limits (normal jump 3.5 tiles high, about 6 tiles far at full run):
#   step up <= 3, gap <= 4 without help, bouncy cloud 5 (8 held), spring 9.

import json, math, os

LEGEND = {"#": "ground", "=": "oneway", "x": "bramble", "~": "bouncyCloud", "c": "crumbleCloud", "*": "crystalWall"}

class Level:
    def __init__(self, lid, name, gimmick, W, H=30):
        self.id, self.name, self.gimmick, self.W, self.H = lid, name, gimmick, W, H
        self.g = [['.'] * W for _ in range(H)]
        self.ents = []
        self.gems = []
        self.fill(0, W - 1, 0, 2, '#')                 # base ground, top at y = 3
        self.fill(0, 0, 0, H - 1, '#')                 # left edge wall
        self.fill(W - 1, W - 1, 0, H - 1, '#')         # right edge wall (behind the finish)

    def fill(self, x0, x1, y0, y1, c):
        for x in range(x0, x1 + 1):
            for y in range(max(0, y0), min(self.H - 1, y1) + 1):
                self.g[y][x] = c

    def ground(self, x0, x1, top):
        """Solid ground from the bottom up to (not including) row `top`; clears above."""
        for x in range(x0, x1 + 1):
            for y in range(0, self.H):
                if y < top: self.g[y][x] = '#'
                elif self.g[y][x] == '#': self.g[y][x] = '.'

    def gap(self, x0, x1):
        for x in range(x0, x1 + 1):
            for y in range(0, self.H): self.g[y][x] = '.'

    def e(self, t, x, y, **k):
        self.ents.append({"type": t, "x": x, "y": y, **k})

    def gem_row(self, x0, x1, y, step=1.0):
        x = x0
        while x <= x1 + 1e-6:
            self.gems.append((round(x + 0.5, 2), round(y, 2))); x += step

    def gem_arc(self, x0, x1, y, h, n):
        for i in range(n):
            t = i / (n - 1)
            self.gems.append((round(x0 + (x1 - x0) * t + 0.5, 2), round(y + 4 * h * t * (1 - t), 2)))

    def gem_col(self, x, y0, y1):
        y = y0
        while y <= y1 + 1e-6:
            self.gems.append((x + 0.5, round(y, 2))); y += 1

    def save(self, theme="meadow"):
        assert len(self.gems) == 100, f"{self.id}: {len(self.gems)} gems (want 100)"
        rows = [''.join(self.g[y]) for y in range(self.H - 1, -1, -1)]
        ents = self.ents + [{"type": "gem", "x": x, "y": y} for x, y in self.gems]
        data = {"id": self.id, "name": self.name, "world": 1, "theme": theme, "music": "meadow_a",
                "gimmick": self.gimmick, "size": [self.W, self.H], "tiles": rows,
                "legend": {k: v for k, v in LEGEND.items()}, "entities": ents}
        out = os.path.join(os.path.dirname(__file__), '..', 'levels', f'{self.id}.json')
        with open(out, 'w') as f: json.dump(data, f, separators=(',', ':'))
        print(f"{self.id}: {self.W} wide, {len(ents)} entities")


# ---------------------------------------------------------------- Level 1
# Puffcloud Meadow: bouncy clouds
L = Level("w1-l1", "Puffcloud Meadow", "bouncyCloud", 310)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
# Introduce: a bouncy cloud on safe ground, then a wall you can only bounce onto
L.gem_row(6, 14, 4.2, 2)                                   # 5
L.fill(18, 20, 2, 2, '~')                                  # flush with the grass: just walk onto it
L.gem_col(19, 6, 8)                                        # 3 (show the bounce height)
L.ground(23, 29, 8)                                        # wall, top 8 (jump alone reaches 6.5)
L.gem_row(23, 29, 8.8, 1.5)                                # 5
L.e("goldenApple", 24, 12.4, index=0)                      # hold Jump on the cloud to reach it
L.e("puffball", 35, 3)
L.gem_row(31, 39, 4.2, 2)                                  # 5
L.gap(41, 43)                                              # 3-wide gap
L.gem_arc(39, 45, 4.5, 2.5, 4)                             # 4
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 61, 3)                                  # bubbles at 53-57
# Develop: bouncy clouds over pits
L.gap(71, 79); L.fill(74, 76, 2, 2, '~')                   # pit with a cloud in the middle
L.gem_arc(70, 75, 4.5, 2.5, 4); L.gem_arc(75, 80, 4.5, 3, 4)   # 8
L.e("bee", 87, 6.3, range=2.5, axis="x", speed=1.6)        # first bee: walk under, or bounce on it
L.gem_row(82, 92, 4.2, 3.4)                                # 3
L.gap(94, 106); L.fill(97, 98, 3, 3, '~'); L.fill(102, 103, 3, 3, '~')
L.gem_arc(93, 97, 4.5, 3, 3); L.gem_arc(98, 102, 5, 4, 4); L.gem_arc(103, 107, 6, 3, 3)   # 10
L.ground(107, 122, 5); L.e("checkpoint", 109, 5)
L.fill(119, 120, 4, 4, '~')                                # hold Jump here: the wall needs a big bounce
L.gem_col(119.5, 8, 12)                                    # 5
L.ground(123, 126, 13)                                     # tall wall, top 13 (held bounce reaches 14)
L.fill(125, 125, 12, 12, '~')                              # secret: bounce again on top of the wall...
L.e("moonShard", 125, 21.5)                                # ...for the moon shard
L.ground(127, 152, 5)
L.e("rainCloud", 131, 10.5, range=1.5)
L.e("checkpoint", 133, 5)
L.e("rainbowGate", 150, 5)                                 # bubbles at 142-146
L.gem_row(128, 134, 6.2, 1.5)                              # 5
# Twist: a long chain of bouncy clouds with a bee in the middle
L.ground(153, 158, 3); L.e("checkpoint", 155, 3)
L.gap(159, 196)
for i, (x, top) in enumerate([(161, 3), (166, 5), (171, 4), (176, 3), (181, 5), (186, 4), (191, 3)]):
    L.fill(x, x + 1, top, top, '~')
    L.gem_arc(x - 4 if i else x - 3, x + 1, top + 1.6, 3, 3)    # 21
L.e("bee", 174.5, 8.5, range=1.6, axis="y", speed=1.4)
L.fill(178, 183, 12, 12, '=')                              # optional sky shelf (held bounce from 176)
L.e("goldenApple", 181, 13.6, index=1)
L.gem_row(178, 183, 13.4, 2.5)                             # 3
L.ground(197, 236, 3); L.e("checkpoint", 199, 3)
L.e("puffball", 207, 3)
L.e("rainbowGate", 233, 3)                                 # bubbles at 225-229
# Victory lap: a row of bouncy clouds over a meadow, then the finish
for x in range(240, 276, 6):
    L.fill(x, x + 1, 2, 2, '~'); L.gem_arc(x, x + 6, 5.5, 3, 3)   # 6 x 3 = 18
L.fill(254, 259, 10, 10, '=')
L.e("goldenApple", 257, 11.6, index=2)                    # held bounce from the 252 cloud
L.gem_row(278, 288, 4.2, 5)                                # 3
L.e("goal", 298, 3)
L.gem_row(290, 296, 4.2, 6)                                # 2
L.save()

# ---------------------------------------------------------------- Level 2
# Crumble Clouds: clouds that drop a moment after you land
L = Level("w1-l2", "Crumble Clouds", "crumbleCloud", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce over safe ground: crumble steps up to a ledge
L.fill(18, 21, 5, 5, 'c')                                  # top 6
L.ground(25, 33, 9)                                        # ledge top 9
L.gem_row(18, 21, 7, 1.5)                                  # 3
L.gem_row(25, 33, 9.8, 2)                                  # 5
L.ground(34, 60, 3)
L.e("puffball", 44, 3)
L.e("checkpoint", 36, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(37, 47, 4.2, 2.5)                                # 5
# Develop: crumble clouds over pits
L.gap(62, 74)
for x in (64, 68, 72):
    L.fill(x, x + 1, 3, 3, 'c')
    L.gem_arc(x - 2, x + 1, 5, 2, 3)                        # 9
L.ground(75, 96, 3); L.e("checkpoint", 77, 3)
L.e("bee", 86, 6.2, range=2.5, axis="x")
L.gem_row(80, 94, 4.2, 3.5)                                # 5
L.gap(97, 115)
for x, top in ((99, 4), (103, 5), (107, 4), (111, 3)):
    L.fill(x, x + 1, top, top, 'c'); L.gem_arc(x - 2, x + 1, top + 2, 2, 3)   # 12
L.fill(103, 108, 8, 8, '=')                              # optional high cloud with an apple
L.e("goldenApple", 105, 9.8, index=0)
L.ground(116, 146, 3); L.e("checkpoint", 118, 3)
L.e("rainCloud", 124, 10.5, range=2)
L.e("rainbowGate", 143, 3)                                 # bubbles at 135-139
L.gem_row(119, 129, 4.2, 2.5)                              # 5
# Twist: a crumbling staircase up a cliff with a bee, then down the other side
L.ground(147, 150, 3)
L.fill(151, 152, 5, 5, 'c'); L.fill(155, 156, 8, 8, 'c'); L.fill(159, 160, 11, 11, 'c'); L.fill(163, 164, 14, 14, 'c')
L.ground(167, 176, 15)                                     # cliff top 15
L.gem_col(151.5, 6.5, 7.5); L.gem_col(155.5, 9.5, 10.5); L.gem_col(159.5, 12.5, 13.5); L.gem_col(163.5, 15.5, 16.5)   # 8
L.e("bee", 157.5, 13.5, range=1.5, axis="x", speed=1.2)
L.e("checkpoint", 170, 15)
L.gem_row(168, 175, 15.8, 2.5)                             # 3
L.e("moonShard", 169.5, 23)                                  # above the cliff: crumble cloud above...
L.fill(173, 174, 17, 17, 'c')                              # ...a hop from the cliff top, then up again
L.fill(169, 170, 20, 20, 'c')
L.ground(177, 186, 9)                                      # step down
L.ground(187, 220, 3)
L.e("puffball", 196, 3); L.e("puffball", 205, 3)
L.e("checkpoint", 189, 3)
L.gem_row(190, 214, 4.2, 4)                                # 7
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.ground(221, 240, 3)
L.fill(222, 226, 5, 5, '='); L.e("goldenApple", 224, 7, index=1)
# Victory lap: easy crumble hops over a shallow meadow dip, then the finish
L.gap(243, 262)
for x in (245, 250, 255, 260):
    L.fill(x, x + 1, 3, 3, 'c'); L.gem_arc(x - 2, x + 2, 5, 2, 3)   # 12
L.fill(250, 254, 10, 10, '=')
L.e("goldenApple", 252, 11.8, index=2)
L.fill(247, 247, 3, 3, '~')                                # a bouncy cloud to reach it
L.ground(263, 299, 3); L.e("checkpoint", 265, 3)
L.gem_row(266, 285, 4.2, 2.5)                              # 8
L.gem_row(266, 284, 6.5, 3)                                # 7
L.gem_row(177, 186, 9.8, 1.8)                              # 6
L.e("goal", 290, 3)
L.save()

# ---------------------------------------------------------------- Level 3
# Crystal Hollow: cracked crystal walls (dash through them) and springs
L = Level("w1-l3", "Crystal Hollow", "crystalWall", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a crystal wall on flat ground. Dash into it!
L.fill(20, 20, 3, 6, '*')
L.gem_row(14, 19, 4.2, 1.25)                               # 5 lead into the wall
L.gem_row(21, 27, 4.2, 1.5)                                # 5 reward behind it
L.ground(28, 31, 3)
# A crystal floor over a hidden room: dash down
L.ground(32, 44, 6)
L.fill(36, 40, 3, 5, '.')                                  # the hidden room
L.fill(36, 40, 5, 5, '*')                                  # its crystal lid
L.e("goldenApple", 38, 3.6, index=0)
L.gem_row(36, 40, 4.0, 2)                                  # 3
L.gem_row(32, 44, 6.8, 3)                                  # 5
L.ground(45, 66, 3); L.e("checkpoint", 47, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
# Develop: springs to high ledges, crystal walls on them
L.e("spring", 69, 3)
L.ground(72, 86, 11)                                       # high ledge top 11
L.fill(78, 78, 11, 14, '*')
L.gem_col(69.5, 7, 11)                                     # 5
L.gem_row(79, 85, 11.8, 2)                                 # 4
L.e("puffball", 82, 11)
L.ground(87, 104, 3); L.e("checkpoint", 90, 3)
L.e("bee", 96, 6.3, range=3, axis="x")
L.gem_row(88, 102, 4.2, 3.5)                               # 5
L.gap(105, 108)                                            # 4-wide
L.gem_arc(103, 109, 4.8, 2.4, 6)                               # 6
L.ground(113, 140, 3); L.e("checkpoint", 115, 3)
L.e("rainCloud", 121, 10.5, range=2)
L.e("rainbowGate", 138, 3)                                 # bubbles at 130-134
L.gem_row(116, 126, 4.2, 2.5)                              # 5
# Twist: spring up, a crystal wall in mid-air, and a secret behind a crystal cliff face
L.e("spring", 144.5, 3)
L.ground(148, 162, 9)
L.fill(151, 151, 9, 12, '*')                               # crystal wall on the ledge: dash through
L.gem_col(144.5, 6, 9); L.gem_row(149, 161, 9.8, 3)        # 4 + 5
L.e("checkpoint", 155, 9)
L.ground(163, 170, 9)
L.fill(166, 168, 9, 11, '*')                               # crystal block on the ledge: secret alcove
L.e("moonShard", 167, 10.2)
L.ground(171, 178, 6); L.ground(179, 210, 3)
L.e("bee", 186, 5.8, range=1.6, axis="y")
L.e("puffball", 196, 3)
L.e("checkpoint", 181, 3)
L.gem_row(182, 206, 4.2, 4)                                # 7
L.e("rainbowGate", 226, 3)                                 # bubbles at 218-222
L.ground(211, 230, 3)
# Victory lap: crystal walls in a row to smash, springs, then the finish
L.ground(231, 299, 3)
for x in (236, 242, 248):
    L.fill(x, x, 3, 5, '*'); L.gem_row(x - 3, x - 1, 4.2, 1)   # 9
L.e("spring", 254, 3)
L.fill(255, 261, 10, 10, '='); L.e("goldenApple", 258, 11.6, index=1)
L.fill(266, 272, 3, 5, '#'); L.fill(266, 268, 6, 6, '*')
L.e("goldenApple", 271, 7.4, index=2)                      # past the crystal on top of the block
L.gem_col(254.5, 6, 9)                                     # 4
L.e("checkpoint", 276, 3)
L.gem_row(277, 285, 4.2, 2)                                # 5
L.gem_row(211, 216, 4.2, 1)                                # 6
L.gem_row(45, 53, 4.2, 2)                                  # 5
L.gem_arc(170, 180, 8, 2, 7)                               # 7
L.e("goal", 290, 3)
L.save()
