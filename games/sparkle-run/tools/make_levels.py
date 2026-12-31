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
    def __init__(self, lid, name, gimmick, W, H=30, world=1, theme="meadow"):
        self.id, self.name, self.gimmick, self.W, self.H = lid, name, gimmick, W, H
        self.world, self.theme = world, theme
        self.g = [['.'] * W for _ in range(H)]
        self.ents = []
        self.extra = {}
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

    def gap(self, x0, x1, below=None):
        """A pit. With `below`, only rows under that height are cleared (keeps a cave ceiling)."""
        for x in range(x0, x1 + 1):
            for y in range(0, below or self.H): self.g[y][x] = '.'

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

    def rail(self, pts, gems=0):
        """Rainbow rail through points (x, feet-y); optional gems spread along it."""
        self.e("rail", pts[0][0], pts[0][1], points=[list(p) for p in pts])
        if gems:
            segs = list(zip(pts, pts[1:]))
            lens = [math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in segs]
            total = sum(lens)
            for i in range(gems):
                d = total * (i + 0.5) / gems
                for (a, b), l in zip(segs, lens):
                    if d <= l:
                        k = d / l
                        self.gems.append((round(a[0] + (b[0] - a[0]) * k, 2), round(a[1] + (b[1] - a[1]) * k + 0.8, 2)))
                        break
                    d -= l

    def storm(self, x, y, w=2.4, h=1.4, **k):
        """A storm cloud (sky levels): centre x, y and size in tiles. Fly around it."""
        self.e("stormCloud", x, y, w=w, h=h, **k)

    def gem_ring(self, cx, cy, r, n):
        for i in range(n):
            a = 2 * math.pi * i / n
            self.gems.append((round(cx + r * math.cos(a), 2), round(cy + r * math.sin(a), 2)))

    def top_up(self, spots):
        """Add gems at these spots, in order, until the level has 100."""
        for x, y in spots:
            if len(self.gems) >= self.want: break
            self.gems.append((round(x, 2), round(y, 2)))

    want = 100

    def save(self):
        assert len(self.gems) == self.want, f"{self.id}: {len(self.gems)} gems (want {self.want})"
        rows = [''.join(self.g[y]) for y in range(self.H - 1, -1, -1)]
        ents = self.ents + [{"type": "gem", "x": x, "y": y} for x, y in self.gems]
        data = {"id": self.id, "name": self.name, "world": self.world, "theme": self.theme, "music": self.theme,
                "gimmick": self.gimmick, "size": [self.W, self.H], "tiles": rows,
                "legend": {k: v for k, v in LEGEND.items()}, "entities": ents, **self.extra}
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

# ---------------------------------------------------------------- Level 4
# Rainbow Rails: the World 1 set piece. Land on a rail to grind; Jump to hop off.
L = Level("w1-l4", "Rainbow Rails", "rail", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 12, 4.2, 2)                                   # 4
# Introduce: a low rail over safe ground
L.rail([(16, 5), (28, 5.5), (40, 4.2)], gems=8)            # 8
L.e("checkpoint", 44, 3)
L.gem_row(45, 49, 4.2, 2)                                  # 3
L.e("rainbowGate", 60, 3)                                  # bubbles at 52-56
# Develop: rails over a pit, jump from one to the next
L.gap(64, 95)
L.rail([(62, 5.5), (80, 4.5)], gems=6)                     # 6
L.gem_arc(79, 85, 5.5, 3, 4)                               # 4 (jump here!)
L.rail([(84, 6.5), (101, 5)], gems=6)                      # 6
L.e("goldenApple", 71, 9.6, index=0)                       # jump up from the first rail
L.e("checkpoint", 104, 3)
L.e("bee", 112, 6.3, range=2, axis="x")
L.gem_row(106, 116, 4.2, 2.5)                              # 5
L.e("rainbowGate", 128, 3)                                 # bubbles at 120-124
# Twist: a rail climbs over a bramble field; a bee hovers above it
L.fill(133, 159, 3, 3, 'x')
L.rail([(131, 5.5), (146, 9), (161, 9)], gems=10)          # 10
L.e("bee", 151, 12.2, range=1.2, axis="y", speed=1.2)
L.ground(161, 178, 9)
L.e("checkpoint", 164, 9)
L.e("spring", 170, 9)                                      # optional: up to the sky rail
L.rail([(166, 17), (184, 16.5), (198, 14)], gems=6)          # 6
L.e("moonShard", 186, 19.2)                                # hop up from the sky rail
L.e("goldenApple", 194, 16.4, index=1)
L.ground(179, 190, 6); L.ground(191, 231, 3)
L.gem_row(171, 177, 9.8, 2)                                # 4
L.e("rainCloud", 204, 10.5, range=2)
L.e("puffball", 212, 3)
L.gem_row(193, 212, 4.2, 3)                                # 7
L.e("checkpoint", 194, 3)
L.e("rainbowGate", 229, 3)                                 # bubbles at 221-225
# Victory lap: one long swooping rail over the meadow to the finish
L.rail([(233, 5.5), (245, 8.5), (258, 4.8), (270, 7.5), (284, 5)], gems=20)   # 20
L.e("goldenApple", 245, 12.4, index=2)
L.gem_row(286, 291, 4.2, 1)                                # 6
L.e("goal", 294, 3)
L.gem_arc(41, 44, 4.5, 1, 3)                               # 3
L.gem_col(170.5, 13, 20)                                   # 8 up the spring shaft
L.save()

# ---------------------------------------------------------------- Level 5
# Springtop Hills: springs everywhere, mixed with the clouds from before.
L = Level("w1-l5", "Springtop Hills", "spring", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 11, 4.2, 2)                                   # 4
# Introduce: a spring up to a ledge on safe ground
L.e("spring", 14, 3)
L.gem_col(14.5, 6, 11)                                     # 6
L.ground(17, 29, 9)
L.gem_row(18, 28, 9.8, 2.5)                                # 5
L.e("checkpoint", 33, 3)
L.e("rainbowGate", 52, 3)                                  # bubbles at 44-48
L.gem_row(34, 40, 4.2, 2)                                  # 4
# Develop: a spring on a pillar in a pit, then up a cliff
L.gap(56, 64); L.ground(60, 61, 3)
L.e("spring", 60.5, 3)
L.gem_arc(55, 60, 4.5, 2, 4)                               # 4
L.gem_col(60.5, 6, 10)                                     # 5
L.ground(65, 88, 8)
L.fill(75, 79, 12, 12, '='); L.e("goldenApple", 77, 13.8, index=0)
L.e("puffball", 80, 8)
L.e("spring", 85, 8)
L.gem_col(85.5, 11, 15)                                    # 5
L.ground(89, 110, 15)
L.fill(89, 89, 8, 10, '*'); L.fill(90, 95, 8, 10, '.')     # crystal face hides a cave...
L.e("moonShard", 93, 8.8)                                  # ...with the moon shard
L.e("checkpoint", 95, 15)
L.gem_row(96, 108, 15.8, 3)                                # 5
L.ground(111, 124, 10); L.ground(125, 150, 3)
L.gem_row(111, 123, 10.8, 3)                               # 5
L.e("checkpoint", 128, 3)
L.e("bee", 136, 6.3, range=2.5, axis="x")
L.gem_row(130, 138, 4.2, 2)                                # 5
L.e("rainbowGate", 148, 3)                                 # bubbles at 140-144
# Twist: a spring up to a row of crumble clouds over a pit. Keep running!
L.gap(152, 182); L.ground(152, 155, 3)
L.e("spring", 154, 3)
L.fill(158, 161, 10, 10, 'c'); L.gem_row(159, 160, 11.8, 1)   # 2: the spring lands you here
for x in (164, 168, 172):
    L.fill(x, x + 1, 10, 10, 'c'); L.gem_row(x, x + 1, 11.8, 1)   # 6
L.gem_row(162, 162, 12.6, 1); L.gem_row(166, 166, 12.6, 1)     # 2 over the gaps
L.e("goldenApple", 167, 15.4, index=1)
L.ground(176, 186, 11)
L.e("checkpoint", 180, 11)
L.ground(187, 230, 3)
L.e("rainCloud", 202, 10.5, range=2)
L.gem_row(189, 199, 4.2, 2.5)                              # 5
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 228, 3)                                 # bubbles at 220-224
# Victory lap: spring after spring over the meadow
for x in (236, 247, 258, 269):
    L.e("spring", x, 3); L.gem_arc(x, x + 8, 5, 6, 6)      # 24
L.e("goldenApple", 253, 12.8, index=2)
L.gem_row(280, 288, 4.2, 2)                                # 5
L.e("goal", 292, 3)
L.gem_row(212, 216, 4.2, 1)                                # 5
L.gem_row(41, 41, 4.2, 1)                                  # 1
L.gem_row(178, 184, 11.8, 6)                               # 2
L.save()

# ---------------------------------------------------------------- Level 6
# Meadow Beat: the World 1 rhythm run (handover §9). Sparklemane runs by herself
# to the music; every obstacle sits on the beat grid. At run speed 7 tiles/s and
# 140 beats a minute, one beat is 3 tiles and a full jump lasts about 2 beats.
B = 3; X0 = 6
bx = lambda k: X0 + B * k                                  # tile where beat k starts
L = Level("w1-l6", "Meadow Beat", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B}}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4 count-in
def hop(k, top=3, h=3.2, n=4):
    """Gems for a jump that takes off on beat k and lands on beat k + 2."""
    L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
# A: single brambles every 4 beats
for k in (4, 8, 12, 16):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop(k)       # 16
L.e("checkpoint", bx(19), 3)
# B: small gaps
for k in (22, 26, 30, 34):
    L.gap(bx(k) + 2, bx(k) + 4); hop(k)                    # 16
# C: hop-hop-hop: brambles every 2 beats
for k in (38, 40, 42, 44):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop(k, n=3)  # 12
L.e("checkpoint", bx(49), 3)
# D: bouncy clouds in the grass, each before a pit
for k in (52, 56, 60):
    L.fill(bx(k), bx(k) + 1, 2, 2, '~'); L.gap(bx(k) + 2, bx(k) + 5); hop(k, h=4.8, n=4)   # 12
L.e("goldenApple", bx(56) + 3, 10.4, index=0)              # hold Jump on the cloud
# E: sleepy bees at head height: hop over them (or on them)
for k in (66, 70, 74):
    L.e("bee", bx(k) + 3, 4.0, range=0.01, axis="y", speed=0.1); hop(k, n=3)   # 9
L.e("checkpoint", bx(79), 3)
# F: steps up on the beat, then down
for i, k in enumerate((82, 84, 86)):
    L.ground(bx(k) + 3, bx(k) + 9 if i < 2 else bx(k) + 14, 5 + 2 * i)
    for j in range(3):                                     # 9: a hop up one step
        t = (j + 0.5) / 3
        L.gems.append((round(bx(k) + 6 * t + 0.5, 2), round(3.9 + 2 * i + 2 * t + 4 * 2.2 * t * (1 - t), 2)))
L.ground(bx(91) + 2, bx(95), 3)
L.e("moonShard", bx(88) + 4, 15)                           # high above the top step: dash up!
L.gems += [(276.5, 10.2), (278, 9), (279.5, 7), (281, 4.6)]   # 4 down the far side
# G: finale, brambles and gaps mixed, then a gem fountain to the finish
L.e("checkpoint", bx(96), 3)
for k, kind in ((98, 'x'), (100, 'g'), (102, 'x'), (104, 'g')):
    if kind == 'x': L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x')
    else: L.gap(bx(k) + 2, bx(k) + 4)
    hop(k, n=3)                                            # 12
L.e("goldenApple", bx(101), 9, index=1)                    # a dash up from a hop
L.e("goldenApple", bx(42) + 4, 8.6, index=2)               # a big hop in section C
L.gem_row(bx(107), bx(109), 4.2, 3)                        # 3
L.e("goal", bx(110), 3)
L.gem_row(bx(18), bx(18) + 2, 4.2, 1)                      # 3
L.save()


# ================================================================ WORLD 2
# Glimmer Caves. New move: double jump (about 6 tiles high in all, 9 far).
# Main-path limits: step up <= 5, gap <= 7. Dash crystals refill the dash in the air.

def W2(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=2, theme="cave", **k)

# ---------------------------------------------------------------- 2-1
L = W2("w2-l1", "Glow Grotto", "doubleJump", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: walls too tall for one jump, on safe ground
L.ground(18, 30, 7)
L.gem_col(16.5, 4.5, 8.5)                                  # 5 show the double jump
L.gem_row(19, 29, 7.8, 2.5)                                # 5
L.ground(45, 56, 8)
L.gem_arc(40, 46, 5, 4.5, 4)                               # 4
L.e("goldenApple", 50, 13.4, index=0)                      # double jump from the high ledge
L.e("checkpoint", 59, 3); L.e("puffball", 64, 3)
L.e("rainbowGate", 79, 3)                                  # bubbles at 71-75
# Develop: wide gaps
L.gap(83, 88); L.gem_arc(81, 90, 4.5, 4.5, 5)              # 5
L.gap(97, 103); L.gem_arc(95, 105, 4.5, 5, 5)              # 5
L.e("checkpoint", 107, 3)
L.e("bee", 113, 6.5, range=2.5, axis="x")
L.fill(117, 120, 8, 8, '='); L.e("goldenApple", 118.5, 11.2, index=1)   # a high shelf: jump + double jump
L.gem_row(108, 116, 4.2, 2)                                # 5
L.e("rainbowGate", 138, 3)                                 # bubbles at 130-134
# Twist: a big chasm crossed with flaps and feather crystals (each one rests the wings)
L.gap(142, 153); L.ground(154, 158, 3); L.gap(159, 170)
L.e("dashCrystal", 147.5, 7.5); L.e("dashCrystal", 164.5, 7.5)
L.gem_arc(141, 147, 4.5, 4, 4); L.gem_row(149, 153, 8, 1.3)   # 4 + 4
L.gem_arc(158, 164, 4.5, 4, 4); L.gem_row(166, 170, 8, 1.3)   # 4 + 4
L.e("checkpoint", 173, 3)
L.e("rainCloud", 182, 10.5, range=2)
# A block with a crystal door at its foot: the moon shard waits inside
L.ground(192, 205, 8); L.fill(193, 197, 3, 5, '.'); L.fill(192, 192, 3, 5, '*')
L.e("moonShard", 195, 3.8)
L.gem_row(193, 204, 8.8, 2.5)                              # 5
L.e("checkpoint", 210, 3); L.e("bee", 222, 6.2, range=3, axis="x")
L.gem_row(211, 225, 4.2, 3.5)                              # 5
L.e("rainbowGate", 238, 3)                                 # bubbles at 230-234
# Victory lap: double-jump hops with gem rainbows
for x in (244, 256, 268):
    L.gap(x, x + 4); L.gem_arc(x - 2, x + 6, 4.5, 4.5, 5)  # 15
L.e("goldenApple", 260, 11, index=2)
L.gem_row(276, 284, 4.2, 2)                                # 5
L.e("goal", 290, 3)
L.gem_row(31, 41, 4.2, 2.5)                                # 5
L.gem_row(60, 66, 4.2, 1); L.gem_row(121, 128, 4.2, 1)       # 15
L.save()

# ---------------------------------------------------------------- 2-2
L = W2("w2-l2", "Drifting Crystals", "mover", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 11, 4.2, 2)                                   # 4
# Introduce: a gliding platform over safe ground, up to a ledge
L.e("mover", 13, 5, w=3, axis="x", range=9, period=4)
L.ground(26, 34, 7)
L.gem_row(14, 24, 6, 2.5)                                  # 5
L.e("goldenApple", 30, 12.6, index=0)
L.gap(38, 51); L.e("mover", 37, 3, w=3, axis="x", range=11, period=4.5)
L.gem_row(39, 50, 4.2, 2.5)                                # 5
L.e("checkpoint", 54, 3)
L.e("rainbowGate", 73, 3)                                  # bubbles at 65-69
# Develop: an elevator up a cliff, then gliders high over a pit
L.e("mover", 85, 3.2, w=3, axis="y", range=10, period=5)
L.ground(91, 105, 14)
L.fill(91, 91, 3, 5, '*'); L.fill(92, 96, 3, 5, '.'); L.e("moonShard", 94, 3.8)
L.gem_col(86.5, 5, 13)                                     # 9
L.e("goldenApple", 87, 18.6, index=1)                      # jump off the top of the elevator
L.e("checkpoint", 97, 14)
L.gap(106, 124)
L.e("mover", 106, 13, w=3, axis="x", range=5, period=4)
L.e("mover", 115, 11, w=3, axis="x", range=5, period=4, phase=0.5)
L.gem_row(107, 123, 14, 2.5)                               # 7
L.ground(125, 138, 9); L.ground(139, 162, 3)
L.e("puffball", 132, 9)
L.e("checkpoint", 142, 3)
L.e("rainbowGate", 160, 3)                                 # bubbles at 152-156
# Twist: a chain of platforms, up and down and sideways, with a bee
L.gap(164, 191)
L.e("mover", 164, 3.5, w=3, axis="y", range=4, period=3.5)
L.e("mover", 169, 7.5, w=4, axis="x", range=9, period=5)
L.e("bee", 176, 12, range=1.2, axis="y", speed=1.3)
L.e("mover", 184, 4, w=3, axis="y", range=4, period=3.5, phase=0.5)
L.gem_row(165, 195, 9.5, 3)                                # 11
L.e("checkpoint", 200, 3)
L.e("rainCloud", 212, 10.5, range=2)
L.gem_row(202, 222, 4.2, 4)                                # 6
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
# Victory lap: one long glide across a glittering chasm
L.gap(241, 279); L.e("mover", 240, 3.5, w=4, axis="x", range=36, period=14)
L.gem_row(242, 278, 4.4, 1.5)                              # 25: ride and collect
L.e("goldenApple", 260, 10.4, index=2)
L.e("goal", 292, 3)
L.gem_row(282, 288, 4.2, 2)                                # 4
L.gem_row(26, 34, 7.8, 2.5)                                # 4
L.gem_row(56, 62, 4.2, 1.5)                                # 5
L.gem_row(140, 141, 4.2, 1)                                # 2
L.gem_row(143, 150, 4.2, 1); L.gem_row(125, 138, 9.8, 3)      # 13
L.save()

# ---------------------------------------------------------------- 2-3
L = W2("w2-l3", "Icicle Hall", "icicle", 300)
C = 11                                                     # cave ceiling underside in the halls
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a hall with icicles. They wobble, then drop behind you if you keep running.
L.fill(16, 48, C, L.H - 1, '#')
for x in (22, 30, 38):
    L.e("icicle", x, C)
L.gem_row(17, 46, 4.2, 2)                                  # 15
L.e("checkpoint", 51, 3)
L.e("rainbowGate", 70, 3)                                  # bubbles at 62-66
# Develop: a hall with gaps; icicles hang over the landings
L.fill(74, 124, C, L.H - 1, '#')
L.gap(81, 84, C); L.gap(95, 98, C); L.gap(109, 112, C)
for x in (86, 100, 114, 120):
    L.e("icicle", x, C)
for g in (80, 94, 108):
    L.gem_arc(g - 2, g + 6, 4.5, 3, 4)                     # 12
L.e("puffball", 133, 3)
L.e("checkpoint", 127, 3)
L.e("goldenApple", 102, 9.4, index=0)                      # tucked under the ceiling
L.e("rainbowGate", 146, 3)                                 # bubbles at 138-142
# Twist: crumble clouds over a pit, under icicles. Don't stop!
L.fill(150, 186, C + 2, L.H - 1, '#')
L.gap(151, 185, C + 2)
for x in (152, 159, 166, 173, 180):
    L.fill(x, x + 2, 3, 3, 'c'); L.gem_row(x, x + 2, 5, 1)  # 15
for x in (160, 174):
    L.e("icicle", x, C + 2)
L.e("goldenApple", 169, 10.6, index=1)
L.e("checkpoint", 189, 3)
# A secret behind a crystal door in the hall wall
L.ground(196, 210, 8); L.fill(197, 201, 3, 5, '.'); L.fill(196, 196, 3, 5, '*'); L.e("moonShard", 199, 3.8)
L.gem_row(197, 209, 8.8, 3)                                # 5
L.e("bee", 218, 6.2, range=3, axis="x")
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(212, 224, 4.2, 3)                                # 5
# Victory lap: out of the halls into a glittering cavern, hop hop hop
for x in (244, 254, 264):
    L.gap(x, x + 3); L.gem_arc(x - 2, x + 5, 4.5, 3.5, 5)  # 15
L.e("goldenApple", 259, 10.2, index=2)
L.gem_row(272, 284, 4.2, 2.5)                              # 5
L.e("goal", 290, 3)
L.gem_row(53, 58, 4.2, 1.5)                                # 4
L.gem_row(189, 195, 4.2, 1); L.gem_row(127, 135, 4.2, 1); L.gem_row(226, 227, 4.2, 1); L.gem_row(286, 286, 4.2, 1)   # 19
L.save()

# ---------------------------------------------------------------- 2-4
L = W2("w2-l4", "Mushroom Dark", "dark", 300)
L.extra = {"dark": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
def shroom(x, y=3, **k): L.e("glowShroom", x, y, **k)
for x in (8, 20, 34, 47):
    shroom(x)
L.gem_row(5, 15, 4.2, 2.5)                                 # 5
L.ground(24, 30, 6); L.gem_row(24, 30, 6.8, 2)             # 4
L.gap(36, 40); L.gem_arc(34, 42, 4.5, 3.5, 4)              # 4
L.e("checkpoint", 50, 3)
L.e("rainbowGate", 68, 3)                                  # bubbles at 60-66
shroom(56); shroom(71)
# Develop: steps and gaps lit by mushrooms; a puffball in the gloom
L.ground(76, 82, 7); L.ground(86, 92, 11); L.gap(93, 99); L.ground(100, 112, 8)
shroom(79, 7); shroom(89, 11); shroom(104, 8); shroom(110, 8, color='#ffd27f')
L.gem_row(76, 82, 7.8, 2); L.gem_row(86, 92, 11.8, 2); L.gem_arc(92, 100, 12, 2, 4); L.gem_row(101, 111, 8.8, 2.5)   # 4+4+4+5
L.e("puffball", 106, 8)
L.e("goldenApple", 89, 16.6, index=0)
L.e("checkpoint", 116, 3); shroom(122); shroom(134)
L.e("rainbowGate", 140, 3)                                 # bubbles at 132-136
# Twist: moving platforms in the dark, with mushrooms on them... no, under them
L.gap(144, 176)
L.e("mover", 144, 4, w=3, axis="x", range=9, period=4.5)
L.e("mover", 158, 6, w=3, axis="y", range=4, period=4.5, phase=0.5)   # all three in step:
L.e("mover", 164, 9, w=3, axis="x", range=9, period=4.5)              # each waits for you at the meeting point
shroom(150, 0.2); shroom(161, 0.2); shroom(170, 0.2)
L.gem_row(145, 175, 11, 2.5)                               # 13
L.e("goldenApple", 166, 14.6, index=1)
L.e("checkpoint", 180, 3); shroom(186); shroom(200)
L.ground(192, 205, 8); L.fill(193, 197, 3, 5, '.'); L.fill(192, 192, 3, 5, '*'); L.e("moonShard", 195, 3.8)
shroom(194, 3, color='#ff9fd6', h=0.6)
L.gem_row(193, 204, 8.8, 2.5)                              # 5
L.e("bee", 214, 6.2, range=2.5, axis="x"); shroom(216); shroom(228)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(206, 222, 4.2, 4)                                # 5
# Victory lap: a mushroom avenue lighting up the finish
for x in range(242, 290, 6):
    shroom(x, h=1.1 + (x % 12) / 10)
L.gem_row(242, 288, 4.2, 1.5)                              # 32
L.e("goldenApple", 262, 9.4, index=2)
L.e("goal", 292, 3)
L.gem_row(52, 58, 4.2, 3)                                  # 3
L.gem_row(117, 128, 4.2, 4)                                # 3
L.gem_row(180, 190, 4.2, 1.25); L.gem_row(47, 47, 4.2, 1)     # 10
L.save()

# ---------------------------------------------------------------- 2-5
# Crystal Mine: the World 2 set piece. Ride a mine cart; Jump to hop gaps.
L = W2("w2-l5", "Crystal Mine", "cart", 360)
L.extra = {"noGates": True}
def track(pts, gems=0): L.rail(pts, gems); L.ents[-1]["cart"] = True
L.ground(0, 7, 3); L.gap(8, 340); L.ground(341, 359, 3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(4, 7, 4.2, 1.5)                                  # 3
# Introduce: a long, gentle track
track([(7.6, 2.95), (30, 3.5), (52, 6)], gems=10)          # 10
# Develop: gaps to hop
track([(56, 5), (80, 4.5), (96, 7)], gems=8)               # 8
L.gem_arc(52, 57, 6.5, 2.5, 3)                             # 3
L.e("checkpoint", 66, 5.1)
track([(101, 6), (122, 3.5), (138, 3.5)], gems=8)          # 8
L.gem_arc(96, 102, 7.5, 2.5, 3)                            # 3
track([(118, 9), (134, 9)], gems=4)                        # 4 an upper track: jump up to it for gems
L.e("goldenApple", 128, 11.4, index=0)
track([(143, 4), (170, 7), (184, 5)], gems=8)              # 8
L.gem_arc(138, 144, 4.5, 2.5, 3)                           # 3
L.e("checkpoint", 150, 5.2)
# Twist: bigger gaps (double jump!) and a bee or two
track([(192, 6), (214, 4)], gems=5)                        # 5
L.gem_arc(184, 193, 6, 4.5, 4)                             # 4
L.e("bee", 204, 8.2, range=1, axis="y", speed=1.2)
track([(218, 6.5), (246, 9), (262, 6)], gems=8)              # 8
L.gem_arc(213, 219, 5, 4, 4)                             # 4
L.e("checkpoint", 230, 7.9)
L.e("moonShard", 240, 14.4)                                # high above the hill: double jump
track([(267, 5.5), (292, 8)], gems=5)                        # 5
L.gem_arc(261, 267, 7, 3, 4)                               # 4
L.e("goldenApple", 281, 11.6, index=1)
# Victory lap: a swooping track to the station
track([(299, 7), (315, 4), (341.5, 3.05)], gems=8)         # 8
L.gem_arc(292, 300, 9, 2.5, 3)                             # 3
L.e("goldenApple", 322, 7.2, index=2)
L.e("goal", 350, 3)
L.gem_row(343, 347, 4.2, 2)                                # 3
L.gem_row(352, 357, 4.2, 1)                                  # 6
L.save()

# ---------------------------------------------------------------- 2-6
# Cave Beat: the World 2 rhythm run. Same beat grid as Meadow Beat (3 tiles a beat),
# now with double jumps: tall walls and long gaps take two beats of jumping.
L = W2("w2-l6", "Cave Beat", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "cave"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop2(k, top=3, n=4, h=3.2):
    L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
# A: warm-up hops over brambles
for k in (4, 8):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop2(k)       # 8
# B: double-jump walls: jump on beat k, again on k+1, land on top by k+2
for k in (12, 20):
    L.ground(bx(k) + 4, bx(k) + 10, 8)
    for j in range(5):                                     # 5 each = 10
        t = (j + 0.5) / 5
        L.gems.append((round(bx(k) + 5 * t + 0.5, 2), round(3.9 + 4.6 * t + 2.5 * t * (1 - t), 2)))
    L.gem_row(bx(k) + 5, bx(k) + 9, 8.8, 2)                # 3 each = 6
L.e("checkpoint", bx(27), 3)
# C: long gaps: two beats in the air, double jump in the middle
for k in (30, 36, 42):
    L.gap(bx(k) + 2, bx(k) + 7)
    L.gem_arc(bx(k), bx(k + 3), 3.9, 4.5, 5)               # 15
# D: bouncy clouds before pits (from World 1, but bigger)
L.e("checkpoint", bx(49), 3)
for k in (52, 56):
    L.fill(bx(k), bx(k) + 1, 2, 2, '~'); L.gap(bx(k) + 2, bx(k) + 6); hop2(k, h=4.8)   # 8
L.e("goldenApple", bx(54), 11.6, index=0)
# E: bees at head height, and icicles to run under on the beat
for k in (62, 66):
    L.e("bee", bx(k) + 3, 4.0, range=0.01, axis="y", speed=0.1); hop2(k, n=3)   # 6
L.fill(bx(70), bx(80), 11, L.H - 1, '#')
for k in (72, 75, 78):
    L.e("icicle", bx(k), 11)
L.gem_row(bx(70), bx(80), 4.2, 3)                          # 11
L.e("moonShard", bx(76) + 1, 9.6)                          # under the ceiling: jump + double jump
L.e("checkpoint", bx(83), 3)
# F: finale: walls and gaps back to back
L.ground(bx(86) + 4, bx(86) + 9, 8)
for j in range(4):
    t = (j + 0.5) / 4; L.gems.append((round(bx(86) + 5 * t + 0.5, 2), round(3.9 + 4.6 * t + 2 * t * (1 - t), 2)))   # 4
L.gap(bx(90) + 2, bx(90) + 7); L.gem_arc(bx(89) + 2, bx(93), 8.9, 2, 5)   # 5
L.fill(bx(96) + 3, bx(96) + 3, 3, 3, 'x'); hop2(96, n=3)   # 3
L.fill(bx(98) + 3, bx(98) + 3, 3, 3, 'x'); hop2(98, n=3)   # 3
L.e("goldenApple", bx(88) + 2, 12.6, index=1)
L.e("goldenApple", bx(100) + 3, 9.4, index=2)
L.gem_row(bx(102), bx(108), 4.2, 3)                        # 7
L.e("goal", bx(110), 3)
L.gem_row(80, 89, 4.2, 1)                                    # 10
L.save()


# ================================================================ Sky flight levels
# Sparklemane flies the whole way: tap to flap up, let go to float down. She flies
# forward by herself at 6.5 tiles a second. One tap lifts her about 1.6 tiles.
# The floor is a sea of bouncy clouds, so nobody falls: obstacles are what you
# fly around. Checkpoints are wishing wells on little clouds ("float").
# Levels are 20 high: the soft ceiling is at 19.

def pipe(L, x, gc, gap=6, top=19, w=2.4):
    """A pair of storm clouds, one on the cloud sea and one from the sky, with a gap centred at gc."""
    a, b = gc - gap / 2, gc + gap / 2
    L.storm(x, (3 + a) / 2, w=w, h=a - 3)
    L.storm(x, (b + top) / 2, w=w, h=top - b)

# ---------------------------------------------------------------- 1-6 Rainbow Skies
L = Level("w1-sky", "Rainbow Skies", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')                                   # take-off hill, top 8
L.fill(13, 313, 2, 2, '~')                                 # the cloud sea
L.fill(314, 328, 3, 5, '#')                                # landing hill, top 6
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
# Introduce: open sky, gems that rise and dip, one low and one high storm cloud
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.storm(48, 4.6, w=3, h=3.2); L.gem_arc(44, 52, 9, 2, 5)   # 5 over it
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5 under it
L.e("checkpoint", 72, 9, float=True)
# Develop: gaps between storm clouds, high and low
for x, gc in ((84, 10), (98, 7.5), (112, 12), (126, 8), (140, 11), (154, 9)):
    pipe(L, x, gc)
    L.gem_row(x - 1, x + 1, gc, 1)                         # 3 each = 18
L.e("checkpoint", 119, 10, float=True)
L.e("goldenApple", 147, 13.6, index=0)                     # high up between two clouds
# Twist: storm clouds that drift up and down, and a sleepy bee
L.e("checkpoint", 166, 10, float=True)
L.storm(178, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)            # bobs low: fly over
L.gem_row(174, 182, 12, 2)                                             # 5
L.storm(192, 14, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)  # bobs high: fly under
L.gem_row(188, 196, 7.5, 2)                                            # 5
L.e("bee", 204, 12, range=2, axis="y", speed=1.6)
L.storm(216, 10, w=2.6, h=2.4, range=2.5, axis="y", speed=2)           # go round whichever side is open
L.storm(230, 6, w=3, h=3, range=2, axis="y", speed=2.5)                # two clouds bob together:
L.storm(230, 15, w=3, h=3, range=2, axis="y", speed=2.5)               # ride the gap between them
L.gem_row(226, 234, 10.5, 2)                                           # 5
L.e("goldenApple", 205, 5.6, index=1)                      # low over the cloud sea, under the bee
L.e("checkpoint", 240, 10, float=True)
L.e("moonShard", 256, 17)                                  # right up at the top of the sky
L.storm(252, 14.5, w=3, h=1.6); L.storm(260, 14.5, w=3, h=1.6)
# Victory lap: fly through rings of gems, then land on the hill
L.gem_ring(266, 10, 2.2, 8); L.gem_ring(280, 8, 2.2, 8); L.gem_ring(294, 11, 2.2, 8)   # 24
L.e("goldenApple", 287, 14.4, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 2-6 Crystal Updraft
# The same idea in the caves: crystal thorns grow from the floor and ceiling
# (brambles in cave colours), icicles wobble and drop as you pass, glowing
# mushrooms light the way.
L = Level("w2-sky", "Crystal Updraft", "flight", 330, H=20, world=2, theme="cave")
L.extra = {"flight": True, "noGates": True}
C = 17                                                     # cave ceiling underside
L.fill(0, L.W - 1, C, L.H - 1, '#')
L.fill(1, 12, 3, 7, '#')                                   # take-off ledge, top 8
L.fill(13, 313, 2, 2, '~')                                 # a bed of bouncy moss clouds
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def thorns(x, gc, gap=5.5, w=2):
    a, b = int(round(gc - gap / 2)), int(round(gc + gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, 'x')                   # from the floor up to a
    L.fill(x, x + w - 1, b, C - 1, 'x')                   # from the ceiling down to b
# Introduce
L.gem_arc(14, 40, 7.5, 2.5, 10)                            # 10
L.fill(46, 47, 3, 5, 'x'); L.gem_arc(42, 51, 8.5, 2, 5)    # 5
L.fill(60, 61, 12, C - 1, 'x'); L.gem_row(56, 65, 7.5, 2)  # 5
for x in (36, 54):
    L.e("glowShroom", x, 3, h=1.4)
L.e("checkpoint", 72, 9, float=True)
# Develop: thorn gates
for x, gc in ((84, 9), (97, 7), (110, 11), (123, 8), (136, 10.5), (149, 8)):
    thorns(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("checkpoint", 117, 9.5, float=True)
L.e("goldenApple", 129.5, 12.6, index=0)                   # high between two gates
# Twist: icicles drop as you fly under them; drifting storm clouds
L.e("checkpoint", 162, 9, float=True)
for x in (172, 180, 188, 196):
    L.e("icicle", x, C)
L.gem_row(170, 198, 6, 2)                                  # 15
L.storm(212, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)             # bobs low: fly over
L.storm(226, 12, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)  # bobs high: fly under
L.e("goldenApple", 219, 9.4, index=1)
L.e("checkpoint", 238, 9, float=True)
L.fill(246, 255, 3, 12, "#"); L.fill(247, 254, 4, 11, "."); L.fill(246, 246, 4, 11, "*"); L.fill(255, 255, 4, 11, "*")   # a crystal room: fly through both doors, or over the top
L.e("moonShard", 250, 7.6)
# Victory lap
L.gem_ring(270, 9, 2.2, 8); L.gem_ring(284, 7.5, 2.2, 8); L.gem_ring(298, 10, 2.2, 8)   # 24
L.e("goldenApple", 291, 13.8, index=2)
for x in range(264, 312, 8):
    L.e("glowShroom", x, 3, h=1.2 + (x % 16) / 10)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ================================================================ Boss arenas
# A short walk-in, then an arena with walls at both ends. The finish is hidden
# ("locked") until the boss has been cheered up with three hops.

# ---------------------------------------------------------------- 1-8 King Grumblecloud
L = Level("w1-boss", "King Grumblecloud", "boss", 48, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "grumblecloud"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="grumblecloud", x0=7, x1=47)
L.fill(12, 15, 7, 7, '='); L.fill(39, 42, 7, 7, '=')      # two cloud ledges to hop from
L.gem_arc(8, 18, 4, 4, 8); L.gem_arc(22, 32, 4, 4, 8); L.gem_arc(36, 46, 4, 4, 8)   # 24
L.gem_row(12, 15, 8.2, 1); L.gem_row(39, 42, 8.2, 1)       # 8
L.gem_row(24, 31, 11, 1)                                   # 8 high up: hop off the king
L.e("goldenApple", 13.5, 11, index=0); L.e("goldenApple", 40.5, 11, index=1); L.e("goldenApple", 27.5, 12, index=2)
L.e("goal", 27, 3, locked=True)
L.save()

# ---------------------------------------------------------------- 2-8 Rumblestone
L = Level("w2-boss", "Rumblestone", "boss", 36, H=20, world=2, theme="cave")
L.want = 40
C = 14
L.fill(0, L.W - 1, C, L.H - 1, '#')
L.extra = {"noGates": True, "boss": "rumblestone"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 27, 3, kind="rumblestone", x0=7, x1=35, ceil=C)
L.fill(10, 12, 7, 7, '='); L.fill(29, 31, 7, 7, '=')
for x in (8, 17, 25, 33): L.e("glowShroom", x, 3, h=1.3)
L.gem_arc(8, 16, 4, 4, 8); L.gem_arc(17, 25, 4, 4, 8); L.gem_arc(26, 34, 4, 4, 8)   # 24
L.gem_row(10, 12, 8.2, 1); L.gem_row(29, 31, 8.2, 1)       # 6
L.gem_row(17, 26, 10.5, 1)                                 # 10
L.e("goldenApple", 11, 11, index=0); L.e("goldenApple", 30, 11, index=1); L.e("goldenApple", 21.5, 12, index=2)
L.e("goal", 21, 3, locked=True)
L.save()


# ================================================================ WORLD 3
# Candy Cliffs. New move: glide. Hold Jump while falling and Sparklemane sinks
# only 2 tiles a second while running 7 a second (a slope of 2 down per 7 across).
# A held jump on flat ground (3.5 up, then glide) crosses about 14 tiles; a high
# cliff lets you glide much further. Still two flaps per jump.
# Candy updrafts (pink columns) lift you; hold Jump to rise fast.

def W3(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=3, theme="candy", **k)

def glide(L, x0, y0, n, step=3.5):
    """Gems along a gliding path (2 down per 7 across), starting at gem height y0."""
    for i in range(n):
        L.gems.append((round(x0 + i * step + 0.5, 2), round(y0 - i * step * 2 / 7, 2)))

def draft(L, x, y, h, w=2, gems=0):
    """A candy updraft: left tile x, base y, height h. Optional gems up its middle."""
    L.e("updraft", x, y, w=w, h=h)
    for i in range(gems):
        L.gems.append((x + w / 2, round(y + 2 + i * (h - 3) / max(1, gems - 1), 2)))

# ---------------------------------------------------------------- 3-1 Sugar Slopes
L = W3("w3-l1", "Sugar Slopes", "glide", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: climb a cake hill, then glide down over safe ground along the gems
L.ground(16, 22, 6); L.ground(23, 34, 10)
L.gem_row(17, 21, 6.8, 2); L.gem_row(24, 33, 10.8, 3)      # 3 + 4
glide(L, 36, 11, 7)                                        # 7
L.e("checkpoint", 58, 3)
L.e("rainbowGate", 74, 3)                                  # bubbles at 66-70
L.gem_row(59, 64, 4.2, 1.25)                               # 5
# Develop: gaps that need a glide
L.gap(78, 88); glide(L, 77, 6.5, 4)                        # 4
L.e("goldenApple", 83, 9.6, index=0)                       # jump + flap over the first gap
L.ground(92, 99, 6); L.gap(100, 112); L.ground(113, 120, 5)
L.gem_row(93, 98, 6.8, 2.5); glide(L, 100, 9, 4)           # 3 + 4
L.gap(121, 133); glide(L, 121, 8, 4)                       # 4
L.e("checkpoint", 137, 3); L.e("puffball", 142, 3)
L.e("rainbowGate", 152, 3)                                 # bubbles at 144-148
L.gem_row(138, 142, 4.2, 2)                                # 3
# Twist: a spring up a cake tower, then long glides down a stair of cliffs
L.e("spring", 155, 3)
L.gem_col(155.5, 6, 10)                                    # 5
L.ground(157, 163, 11)
L.e("goldenApple", 167, 16, index=1)                       # jump + both flaps, then glide on
L.gap(164, 181); L.ground(182, 187, 8)
L.e("bee", 172, 8.5, range=2, axis="y")
glide(L, 165, 13, 5)                                       # 5
L.fill(182, 182, 3, 5, '*'); L.fill(183, 186, 3, 5, '.')   # a crystal door in the pillar...
L.ground(179, 181, 3)                                      # (a little porch: drop down, jump into the door; jump + flaps back up)
L.e("moonShard", 185, 3.6)                                 # ...drop low and bump it
L.gap(188, 201); L.ground(202, 207, 5); glide(L, 188, 10, 4)   # 4
L.gap(208, 216); glide(L, 208, 7.5, 3)                     # 3
L.e("checkpoint", 222, 3)
L.e("rainbowGate", 240, 3)                                 # bubbles at 232-236
L.gem_row(223, 229, 4.2, 2)                                # 4
# Victory lap: up the last hill, one long glide to the finish
L.ground(246, 250, 6); L.ground(251, 255, 9); L.ground(256, 262, 12)
L.e("goldenApple", 259, 17, index=2)
L.gem_row(247, 249, 6.8, 1); L.gem_row(252, 254, 9.8, 1)   # 6
glide(L, 263, 13.5, 9)                                     # 9
L.e("goal", 294, 3)
L.top_up([(x, 4.2) for x in range(39, 57, 2)] + [(x + 0.5, 4.2) for x in range(217, 222)] + [(x + 0.5, 4.2) for x in range(278, 292, 2)] + [(x + 0.5, 4.2) for x in range(225, 230)])
L.save()

# ---------------------------------------------------------------- 3-2 Cotton Candy Drafts
L = W3("w3-l2", "Cotton Candy Drafts", "updraft", 316)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 11, 4.2, 2)                                   # 4
# Introduce: an updraft beside a tall wall on safe ground
draft(L, 15, 3, 12, gems=6)                                # 6
L.ground(18, 30, 12)
L.gem_row(19, 29, 12.8, 2.5)                               # 5
glide(L, 31, 13, 4)                                        # 4
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 62, 3)                                  # bubbles at 54-58
L.gem_row(47, 52, 4.2, 1.25)                               # 5
# Develop: an updraft in the middle of a pit, then a chain of two
L.gap(66, 84); draft(L, 73, 0, 13, w=3, gems=5)                 # 5
L.ground(85, 94, 8); L.gem_row(86, 93, 8.8, 2.5)         # 4
L.gap(100, 132); L.ground(95, 99, 3)
draft(L, 105, 0, 12, w=3, gems=4); draft(L, 119, 0, 12, w=3, gems=4)   # 8
glide(L, 108, 12.5, 3); glide(L, 122, 12.5, 3)             # 6
draft(L, 112, 0, 17, w=3)                                       # a taller one, off the path...
L.e("goldenApple", 114, 17.5, index=0)                     # ...rides up to an apple
L.ground(133, 160, 5)
L.e("checkpoint", 136, 5)
L.e("rainbowGate", 156, 5)                                 # bubbles at 148-152
L.gem_row(138, 146, 5.8, 2)                                # 5
# Twist: up a draft to a plateau with a bee, over a rainy gap
L.ground(161, 165, 3)
draft(L, 165, 3, 12, gems=4)                               # 4
L.ground(168, 182, 13)
L.e("bee", 175, 15.8, range=3, axis="x")
draft(L, 180, 13, 10)                                      # the moon shard waits up high
L.e("moonShard", 181, 23)
L.gap(183, 204); L.e("rainCloud", 193, 17, range=2)
glide(L, 184, 14, 6)                                       # 6
L.ground(205, 212, 7)
L.e("checkpoint", 208, 7)
L.ground(213, 236, 3)
L.e("goldenApple", 209, 11, index=1)
L.e("rainbowGate", 234, 3)                                 # bubbles at 226-230
L.gem_row(214, 224, 4.2, 2.5)                              # 5
# Victory lap: three updrafts over a long gap
L.gap(238, 282)
for x in (244, 256, 268):
    draft(L, x, 0, 13, w=3, gems=4)                             # 12
    glide(L, x + 2, 12.5, 3)                               # 9
L.e("goldenApple", 269.5, 16.5, index=2)
L.e("goal", 306, 3)
L.top_up([(x + 0.5, 4.2) for x in range(32, 45, 2)] + [(x + 0.5, 4.2) for x in range(214, 226)] + [(x + 0.5, 4.2) for x in range(284, 291)])
L.save()

# ---------------------------------------------------------------- 3-3 Gumdrop Bounce
# Bouncy pink cotton-candy clouds (hold Jump on landing for 8 tiles up), then glide.
L = W3("w3-l3", "Gumdrop Bounce", "bounceGlide", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 11, 4.2, 2)                                   # 4
# Introduce: a cloud patch beside a tall wall
L.fill(14, 18, 2, 2, '~')
L.gem_col(16, 5, 10)                                     # 6
L.ground(19, 30, 11)
L.gem_row(20, 29, 11.8, 3)                                 # 4
glide(L, 31, 12, 5)                                        # 5
L.e("checkpoint", 50, 3)
L.e("rainbowGate", 66, 3)                                  # bubbles at 58-62
L.gem_row(51, 56, 4.2, 1.25)                               # 5
# Develop: a wide cloud island in a pit; bounce high (hold Jump), then glide across
L.gap(70, 104)
L.fill(73, 80, 2, 2, '~'); L.fill(73, 80, 0, 1, '#')
L.gem_col(76.5, 5, 10)                                     # 6
glide(L, 81, 12.5, 7)                                      # 7
L.e("goldenApple", 84, 15.5, index=0)                      # big bounce + flap
L.ground(105, 140, 3)
L.e("checkpoint", 108, 3); L.e("puffball", 118, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(110, 126, 4.2, 4)                                # 5
# Twist: bounce + flap up onto a high ledge (brambles on its edge), then a long glide under a rain cloud
L.gap(142, 190)
L.fill(144, 149, 2, 2, '~'); L.fill(144, 149, 0, 1, '#')
L.gem_col(147, 5, 11)                                      # 7
L.ground(155, 162, 12); L.fill(155, 155, 12, 12, 'x')
L.gem_row(157, 162, 12.8, 2.5)                             # 3
glide(L, 164, 15, 7)                                       # 7
L.e("rainCloud", 176, 18.5, range=2)
L.e("goldenApple", 160, 16.6, index=1)
L.ground(191, 200, 6); L.e("checkpoint", 194, 6)
L.ground(201, 240, 3)
L.ground(214, 220, 8); L.fill(214, 214, 3, 5, '*'); L.fill(215, 219, 3, 5, '.')
L.e("moonShard", 217, 3.6)
L.gem_row(215, 219, 8.8, 2)                                # 3
L.e("rainbowGate", 238, 3)                                 # bubbles at 230-234
# Victory lap: one last big bounce and a long glide over the gap
L.gap(243, 280)
L.fill(244, 250, 2, 2, '~'); L.fill(244, 250, 0, 1, '#')
L.gem_col(247, 5, 10)                                      # 6
glide(L, 252, 12.5, 8)                                     # 8
L.e("goldenApple", 256, 15.5, index=2)
L.e("goal", 292, 3)
L.top_up([(x + 0.5, 4.2) for x in range(36, 49, 2)] + [(x + 0.5, 6.8) for x in range(192, 200)] + [(x + 0.5, 4.2) for x in range(202, 213)] + [(x + 0.5, 4.2) for x in range(282, 291)])
L.save()

# ---------------------------------------------------------------- 3-4 Wafer Bridges
# Crumbly wafer clouds (they drop a moment after you land), glides between them.
L = W3("w3-l4", "Wafer Bridges", "crumbleGlide", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 11, 4.2, 2)                                   # 4
# Introduce: a wafer bridge over safe ground, then over a small pit
L.fill(15, 22, 6, 6, 'c'); L.gem_row(15, 22, 7.8, 1.75)   # 5
L.gap(28, 36); L.fill(29, 31, 3, 3, 'c'); L.fill(33, 35, 3, 3, 'c')   # hop wafer to wafer
L.gem_arc(27, 31, 4.8, 1.5, 3); L.gem_arc(32, 36, 4.8, 1.5, 2)   # 5
L.e("checkpoint", 42, 3)
L.e("rainbowGate", 60, 3)                                  # bubbles at 52-56
L.gem_row(43, 50, 4.2, 1.75)                               # 5
# Develop: wafer steps up, then glide off the top
L.gap(64, 95)
for i, x in enumerate((66, 71, 76, 81)):
    L.fill(x, x + 2, 4 + i * 2, 4 + i * 2, 'c'); L.gem_row(x, x + 2, 5.8 + i * 2, 1)   # 12
glide(L, 85, 12, 4)                                        # 4
L.e("goldenApple", 87, 15.5, index=0)
L.ground(101, 135, 3)
L.e("checkpoint", 104, 3); L.e("bee", 116, 6.5, range=3, axis="x")
L.e("rainbowGate", 132, 3)                                 # bubbles at 124-128
L.gem_row(106, 114, 4.2, 2)                                # 5
# Twist: a long gap with wafers in it: glide, let go of Jump to land, hop on before it drops
L.gap(138, 196); L.fill(138, 196, 0, 0, '~')               # (cotton candy at the bottom bounces you back up)
for x in (147, 163, 179):
    L.fill(x, x + 4, 3, 3, 'c'); L.gem_row(x, x + 4, 4.8, 1)   # 15
    glide(L, x - 8, 7, 2)                                  # 6
L.e("goldenApple", 173, 11, index=1)
L.ground(197, 240, 3)
L.e("checkpoint", 200, 3)
L.fill(205, 211, 5, 5, 'c'); L.ground(213, 224, 8)        # up a wafer onto a cake block
L.fill(213, 213, 3, 6, '*'); L.fill(214, 222, 3, 6, '.')   # a crystal door at its foot, under the wafer
L.e("moonShard", 218, 3.6)
L.gem_row(205, 211, 6.8, 1.5)                              # 5
L.e("rainbowGate", 238, 3)                                 # bubbles at 230-234
# Victory lap: a wafer staircase down into a glide to the finish
L.gap(245, 284); L.fill(245, 284, 0, 0, '~')
L.ground(240, 241, 6); L.ground(242, 244, 9)
for i, x in enumerate((248, 256, 264, 272)):
    L.fill(x, x + 2, 10 - i * 2, 10 - i * 2, 'c'); L.gem_row(x, x + 2, 11.8 - i * 2, 1)   # 12
L.e("goldenApple", 260, 14.5, index=2)
L.e("goal", 292, 3)
L.top_up([(x + 0.5, 4.2) for x in range(12, 14)] + [(x + 0.5, 4.2) for x in range(198, 207)] + [(x + 0.5, 4.2) for x in range(225, 230)] + [(x + 0.5, 4.2) for x in range(285, 291)] + [(x + 0.5, 4.2) for x in range(102, 106)] + [(x + 0.5, 4.2) for x in range(117, 122)])
L.save()

# ---------------------------------------------------------------- 3-5 Peppermint Rails
# Rails from World 1, now with gliding: ride off the end of a rail, hold Jump
# and glide to the next rail or to the ground.
L = W3("w3-l5", "Peppermint Rails", "railGlide", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 11, 4.2, 2)                                   # 4
# Introduce: a rail climbs and ends over a pit: glide off the end
L.rail([(15, 5), (30, 6), (40, 8)], gems=8)                # 8
L.gap(41, 54); glide(L, 42, 8.5, 4)                        # 4
L.e("checkpoint", 58, 3)
L.e("rainbowGate", 74, 3)                                  # bubbles at 66-70
L.gem_row(59, 64, 4.2, 1.25)                               # 5
# Develop: up a step onto a rail, glide from it onto a lower rail
L.ground(78, 84, 6); L.gem_row(79, 83, 6.8, 2)             # 3
L.gap(85, 127)
L.rail([(84, 8.5), (100, 11)], gems=6)                     # 6
glide(L, 101, 11.2, 2)                                     # 2
L.rail([(106, 8), (124, 6.5)], gems=6)                     # 6
L.e("goldenApple", 104, 14.5, index=0)                     # jump at the end of the rail
L.ground(128, 160, 5)
L.e("checkpoint", 132, 5); L.e("puffball", 142, 5)
L.e("rainbowGate", 156, 5)                                 # bubbles at 148-152
L.gem_row(134, 146, 6.2, 3)                                # 5
# Twist: up a pink updraft onto a high rail over a bramble field,
# glide across a gap to the second rail, then glide down to the ground
L.ground(161, 245, 5); L.fill(169, 212, 5, 5, 'x')
draft(L, 165, 5, 12, gems=4)                               # 4
L.rail([(168, 15), (185, 13)], gems=6)                     # 6
glide(L, 186, 13.2, 2)                                     # 2
L.e("bee", 188, 19.5, range=1, axis="y", speed=1.2)
L.rail([(191, 10.5), (206, 11)], gems=5)                   # 5
glide(L, 207, 11.2, 6)                                     # 6
L.e("moonShard", 176, 20.5)                                # jump and both flaps from the high rail
L.e("goldenApple", 199, 15.2, index=1)
L.e("checkpoint", 222, 5)
L.e("rainbowGate", 240, 5)                                 # bubbles at 232-236
L.gem_row(223, 229, 6.2, 2)                                # 4
# Victory lap: two steps up, then one long swooping rail to the finish
L.ground(246, 250, 8); L.ground(251, 255, 11); L.gap(256, 282)
L.gem_row(247, 249, 8.8, 1); L.gem_row(252, 254, 11.8, 1)  # 6
L.rail([(256, 13), (266, 11), (274, 9), (283, 6)], gems=14)   # 14
L.e("goldenApple", 265, 16.5, index=2)
L.ground(283, 298, 3)
L.e("goal", 292, 3)
L.top_up([(x + 0.5, 4.2) for x in range(286, 291)] + [(x + 0.5, 6.2) for x in range(214, 221)] + [(x + 0.5, 4.2) for x in range(56, 58)] + [(x + 0.5, 6.2) for x in range(129, 132)])
L.save()

# ---------------------------------------------------------------- 3-6 Sprinkle Skies
# Flight over a sea of pink cotton candy. Storm clouds make gates, some drift,
# and bees buzz between them. New twist: tunnels of storm clouds that wiggle.
L = W3("w3-sky", "Sprinkle Skies", "flight", 340, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')                                   # take-off cake, top 8
L.fill(13, 323, 2, 2, '~')                                 # the cotton candy sea
L.fill(324, 338, 3, 5, '#')                                # landing cake, top 6
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
# Introduce: swoops of gems, one low and one high cloud
L.gem_arc(14, 40, 9, 3.5, 10)                              # 10
L.storm(50, 5, w=3, h=4); L.gem_arc(46, 54, 10, 2, 5)      # 5
L.storm(64, 14, w=3, h=4); L.gem_row(60, 68, 7.5, 2)       # 5
L.e("checkpoint", 74, 9, float=True)
# Develop: cloud gates that zig-zag high and low
for x, gc in ((86, 11), (98, 8), (110, 11.5), (122, 8.5), (134, 11), (146, 8.5)):
    pipe(L, x, gc)
    L.gem_row(x - 1, x + 1, gc, 1)                         # 18
L.e("goldenApple", 116, 17, index=0)                       # high above the cloud between two gates
L.storm(116, 14.8, w=2, h=1.2)
L.e("checkpoint", 158, 10, float=True)
# Twist: a wiggly tunnel: gates close together, each a little higher, then lower
for i, gc in enumerate((8, 9.5, 11, 12.5, 12.5, 11, 9.5, 8)):
    x = 170 + i * 6
    pipe(L, x, gc, gap=6.5, w=2)
    L.gem_row(x, x, gc, 1)                                 # 8
L.e("bee", 222, 10, range=2.2, axis="y", speed=1.5)
L.gem_row(216, 220, 14, 2); L.gem_row(224, 228, 6, 2)      # 6
L.e("checkpoint", 236, 10, float=True)
L.storm(248, 7, w=2.6, h=3, range=2, axis="y", speed=2.4)
L.storm(248, 15.5, w=2.6, h=3, range=2, axis="y", speed=2.4)
L.gem_row(244, 252, 11.2, 2)                               # 5
L.e("goldenApple", 236, 15, index=1)
L.e("moonShard", 262, 17.5)
L.storm(258, 15, w=2, h=1.4); L.storm(266, 15, w=2, h=1.4)
# Victory lap: gem rings
L.gem_ring(276, 10, 2.2, 8); L.gem_ring(290, 7.5, 2.2, 8); L.gem_ring(304, 11, 2.2, 8)   # 24
L.e("goldenApple", 297, 14.5, index=2)
L.e("goal", 332, 6)
L.top_up([(310 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 3-7 Candy Beat
# The World 3 rhythm run: brambles and gaps as before, and now glide gaps:
# jump on the beat and keep holding Jump to float over a long gap.
L = W3("w3-l6", "Candy Beat", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "candy"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop3(k, top=3, n=4, h=3.2):
    L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
# A: warm-up hops
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop3(k)       # 12
L.e("checkpoint", bx(17), 3)
# B: glide gaps: jump on beat k, hold Jump, land on beat k+4
for k in (20, 28, 36):
    L.gap(bx(k) + 2, bx(k) + 10)
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3)               # 3: up...
    glide(L, bx(k) + 7, 6.2, 2, step=3)                    # 2: ...and glide down
L.e("goldenApple", bx(28) + 5, 9.2, index=0)               # flap at the top of the jump
L.e("checkpoint", bx(43), 3)
# C: hop-hop-hop
for k in (46, 48, 50, 52):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop3(k, n=3)  # 12
# D: up onto cake blocks and glide off the far side over a gap
L.e("checkpoint", bx(57), 3)
for k in (60, 70):
    L.ground(bx(k) + 3, bx(k) + 8, 6)
    hop3(k, n=3, h=3.5)                                    # 3
    L.gap(bx(k) + 9, bx(k) + 21)
    glide(L, bx(k) + 9, 7.5, 4)                            # 4
L.e("moonShard", bx(72) + 2, 13.6)                         # jump + both flaps off the second block
# E: bouncy cotton candy before long gaps, glide after the bounce
L.e("checkpoint", bx(81), 3)
for k in (84, 90):
    L.fill(bx(k), bx(k) + 1, 2, 2, '~'); L.gap(bx(k) + 2, bx(k) + 12)
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 4.8, 3); glide(L, bx(k) + 7, 7, 3, step=3)   # 6
L.e("goldenApple", bx(87) + 1, 11, index=1)
# F: finale hops and a last glide
L.e("checkpoint", bx(97), 3)
for k in (99, 101):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop3(k, n=3)  # 6
L.gap(bx(103) + 2, bx(103) + 10); L.gem_arc(bx(103), bx(103) + 6, 3.9, 3.2, 3); glide(L, bx(103) + 7, 6.2, 2, step=3)   # 5
L.e("goldenApple", bx(105) + 2, 9.4, index=2)
L.gem_row(bx(108), bx(109), 4.2, 1.5)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(54, 60)] + [(bx(k) + 0.5, 4.2) for k in range(78, 84)] + [(bx(k) + 1.5, 4.2) for k in range(94, 99)] + [(bx(k) + 0.5, 4.2) for k in range(40, 45)])
L.save()

# ---------------------------------------------------------------- 3-8 Big Bonbon
L = W3("w3-boss", "Big Bonbon", "boss", 40, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "bonbon"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="bonbon", x0=7, x1=39)
L.fill(11, 14, 8, 8, '='); L.fill(32, 35, 8, 8, '=')      # two wafer ledges to wait on
L.gem_arc(8, 17, 4, 4, 8); L.gem_arc(18, 27, 4, 4, 8); L.gem_arc(28, 37, 4, 4, 8)   # 24
L.gem_row(11, 14, 9.2, 1); L.gem_row(32, 35, 9.2, 1)       # 8
L.gem_row(19, 26, 12, 1)                                   # 8
L.e("goldenApple", 12.5, 12, index=0); L.e("goldenApple", 33.5, 12, index=1); L.e("goldenApple", 22.5, 14, index=2)
L.e("goal", 22, 3, locked=True)
L.save()


# ================================================================ WORLD 4
# Whispering Woods. New move: wall-kick. In the air against a wall, press Jump
# again: Sparklemane kicks off it, 2.8 tiles up. Keep pushing toward the wall and
# tapping Jump to climb it. Two flaps and the glide still work. Walls with
# brambles on them can't be climbed.

def W4(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=4, theme="woods", **k)

def climb(L, x, y0, y1):
    """Gems up the left face of a wall at tile x (the wall's first column)."""
    y = y0
    while y <= y1 + 1e-6:
        L.gems.append((round(x - 0.5, 2), round(y, 2))); y += 2

# ---------------------------------------------------------------- 4-1 Tall Trunks
L = W4("w4-l1", "Tall Trunks", "wallKick", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a trunk too tall to jump: kick up its side
L.ground(18, 24, 12)
climb(L, 18, 5, 11)                                        # 4
L.gem_row(19, 23, 12.8, 2)                                 # 3
L.e("checkpoint", 30, 3)
L.e("rainbowGate", 46, 3)                                  # bubbles at 38-42
L.gem_row(31, 36, 4.2, 1.25)                               # 5
# Develop: two stumps over a pit, then glide off the second one
L.ground(52, 55, 10); L.gap(56, 61); L.ground(62, 66, 13); L.gap(67, 74)
climb(L, 52, 5, 9)                                         # 3
L.gem_row(52, 55, 10.8, 1.5); L.gem_arc(55, 62, 11, 3, 3); L.gem_row(62, 66, 13.8, 2)   # 3 + 3 + 3
glide(L, 67, 13.5, 4)                                      # 4
L.e("goldenApple", 64, 20, index=0)
L.e("checkpoint", 84, 3); L.e("bee", 96, 6.3, range=2, axis="x")
L.e("rainbowGate", 112, 3)                                 # bubbles at 104-108
L.gem_row(85, 93, 4.2, 2)                                  # 5
# Twist: a giant tree to climb, then a long glide past a bee over a deep gap
L.ground(118, 124, 20); L.gap(125, 152)
climb(L, 118, 5, 19)                                       # 8
L.gem_row(119, 123, 20.8, 2)                               # 3
glide(L, 125, 20, 7)                                       # 7
L.e("bee", 139, 15, range=2, axis="y", speed=1.2)
L.e("goldenApple", 121, 25, index=1)
L.ground(153, 245, 5)
L.ground(168, 174, 14); L.fill(168, 168, 5, 7, '*'); L.fill(169, 173, 5, 7, '.')   # a tree with a crystal door at its foot
L.e("moonShard", 171, 5.6)
climb(L, 168, 9, 13)                                       # 3
L.e("checkpoint", 180, 5)
L.e("rainbowGate", 200, 5)                                 # bubbles at 192-196
L.gem_row(181, 189, 6.2, 2)                                # 5
# Victory lap: three trunks, each taller, then one long glide to the finish
L.ground(208, 211, 9); L.ground(218, 221, 13); L.ground(228, 231, 17); L.gap(232, 268)
climb(L, 208, 7, 8); climb(L, 218, 10, 12); climb(L, 228, 14, 16)   # 1 + 2 + 2
L.gem_row(208, 211, 9.8, 1.5); L.gem_row(218, 221, 13.8, 1.5); L.gem_row(228, 231, 17.8, 1.5)   # 9
glide(L, 232, 17.5, 9)                                     # 9
L.e("goldenApple", 229.5, 22.5, index=2)
L.ground(269, 298, 3)
L.e("goal", 290, 3)
L.top_up([(x + 0.5, 4.2) for x in range(270, 288, 2)] + [(x + 0.5, 6.2) for x in range(154, 166, 2)] + [(x + 0.5, 4.2) for x in range(25, 30)] + [(x + 0.5, 4.2) for x in range(75, 83)])
L.save()

def thorny(L, x, y0, y1):
    """Brambles on the left face of a wall (column x, rows y0..y1): no kicking up here."""
    L.fill(x, x, y0, y1, 'x')

# ---------------------------------------------------------------- 4-2 Leaf Lifts
# Floating leaves (moving platforms, from World 2) carry you up past thorny walls.
L = W4("w4-l2", "Leaf Lifts", "mover", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 11, 4.2, 2)                                   # 4
# Introduce: a thorny cliff; ride the leaf up beside it
L.ground(18, 32, 15); thorny(L, 18, 7, 13)
L.e("mover", 14, 3, w=3, axis="y", range=12.6, period=8, pause=0.2)
L.ground(14, 16, 1)                                        # (a shallow dip under the leaf, so you step onto it)
L.gem_col(15.5, 6, 14)                                     # 9
L.gem_row(19, 31, 15.8, 3)                                 # 5
L.gap(33, 44); glide(L, 33, 15.5, 4)                       # 4
L.e("checkpoint", 48, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
L.gem_row(49, 54, 4.2, 1.25)                               # 5
# Develop: drifting leaves across a wide pit
L.gap(68, 104)
L.e("mover", 68, 3, w=3, axis="x", range=12, period=7, pause=0.15)   # step on at the edge...
L.e("mover", 86, 4, w=4, axis="y", range=3, period=3)      # ...hop across to a bobbing leaf
L.gem_row(69, 82, 4.0, 3.25); glide(L, 90, 10, 5, step=4)   # 5 + 5
L.e("goldenApple", 88, 13, index=0)
L.ground(105, 150, 5); L.ground(105, 111, 3)              # a low landing, then a step up
L.e("checkpoint", 116, 5); L.e("puffball", 128, 5)
L.e("rainbowGate", 146, 5)                                 # bubbles at 138-142
L.gem_row(118, 126, 6.2, 2)                                # 5
# Twist: a tall thorny cliff with a leaf lift, a bee beside it, and a crystal room under it
L.ground(151, 154, 5)
L.e("mover", 155, 5, w=3, axis="y", range=15.6, period=8, pause=0.2)
L.ground(159, 175, 20); thorny(L, 159, 8, 18)
L.fill(160, 166, 5, 7, '.'); L.fill(167, 167, 5, 7, '*'); L.fill(168, 175, 5, 7, '.')   # a tunnel into the cliff from the right, crystal door inside
L.ground(176, 179, 5)
L.e("moonShard", 163, 5.6)
L.e("bee", 152, 15, range=2, axis="y", speed=1.2)
L.gem_col(156.5, 8, 19)                                    # 12
L.gem_row(160, 174, 20.8, 3.5)                             # 5
L.e("goldenApple", 172, 25, index=1)
L.gap(180, 214); glide(L, 176, 20.5, 9)                    # 9
L.ground(215, 250, 5)
L.e("checkpoint", 218, 5)
L.e("rainbowGate", 240, 5)                                 # bubbles at 232-236
L.gem_row(219, 229, 6.2, 2.5)                              # 5
# Victory lap: kick up a trunk, ride a last leaf down to the finish
L.ground(252, 256, 13)
climb(L, 252, 7, 12)                                       # 3
L.gap(257, 275)
L.e("mover", 257, 13, w=3, axis="x", range=14, period=7, pause=0.15)
L.gem_row(259, 273, 13.8, 3.5)                             # 5
L.e("goldenApple", 265, 18, index=2)
L.ground(276, 288, 3)
L.e("goal", 284, 3)
L.top_up([(x + 0.5, 4.2) for x in range(45, 48)] + [(x + 0.5, 6.2) for x in range(130, 137)] + [(x + 0.5, 4.2) for x in range(277, 281)] + [(x + 0.5, 6.2) for x in range(242, 250)])
L.save()

# ---------------------------------------------------------------- 4-3 Glow Path
# The woods at night. Pip the star-owl carries the light; glowing mushrooms
# mark the path. Wall-kicks up dark trunks, with thorns on some of them.
L = W4("w4-l3", "Glow Path", "dark", 290)
L.extra = {"dark": True}
def glow(x, y=3, h=1.4): L.e("glowShroom", x, y, h=h)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
for x in (8, 16): glow(x)
# Introduce: a trunk to kick up; a mushroom glows at its foot and on top
L.ground(20, 26, 11); glow(19); glow(24, 11)
climb(L, 20, 5, 10)                                        # 3
L.gem_row(21, 25, 11.8, 2)                                 # 3
L.gap(27, 36); glide(L, 27, 11.5, 3)                       # 3
L.e("checkpoint", 40, 3); glow(44)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(41, 48, 4.2, 1.75)                               # 5
# Develop: thorny trunks: kick up the clean side only
L.ground(62, 66, 7); thorny(L, 62, 3, 6)                   # thorns on the near side: jump over...
L.ground(58, 60, 3)
L.ground(67, 70, 3)
L.ground(71, 75, 14); climb(L, 71, 5, 13)                  # 5  ...climb the next trunk instead
glow(69); glow(73, 14)
L.gem_row(62, 66, 7.8, 2)                                  # 3
L.e("goldenApple", 64, 12, index=0)
L.gap(76, 96); glide(L, 76, 14.5, 6)                       # 6
L.ground(97, 140, 5)
L.e("checkpoint", 100, 5); glow(104, 5); L.e("puffball", 116, 5)
L.e("rainbowGate", 136, 5)                                 # bubbles at 128-132
L.gem_row(102, 112, 6.2, 2.5)                              # 5
# Twist: a deep well: drop in, kick back up the far wall, thorns low on it
L.gap(141, 147); L.ground(141, 147, 0)
L.fill(141, 147, 0, 0, 'x')                                # thorny floor: don't fall in!
L.ground(148, 154, 17); thorny(L, 148, 3, 6)
glow(139, 5, 1.8); glow(151, 17)
climb(L, 148, 9, 16)                                       # 4
L.gem_row(149, 153, 17.8, 2)                               # 3
L.e("bee", 170, 19.5, range=1.5, axis="x", speed=1.2)
L.gap(155, 180); glide(L, 155, 17.5, 7)                    # 7
L.e("goldenApple", 151, 22, index=1)
L.ground(181, 240, 5)
L.ground(196, 201, 13); L.fill(196, 196, 5, 7, '*'); L.fill(197, 200, 5, 7, '.'); L.e("moonShard", 199, 5.6)   # a hollow trunk
climb(L, 196, 9, 12)                                       # 2
glow(184, 5); glow(194, 5); glow(204, 5)
L.e("checkpoint", 186, 5)
L.e("rainbowGate", 236, 5)                                 # bubbles at 228-232
L.gem_row(205, 225, 6.2, 2.5)                              # 9
# Victory lap: a stair of glowing trunks and a glide to the finish
for i, x in enumerate((243, 252, 261)):
    L.ground(x, x + 3, 9 + 4 * i); climb(L, x, 7 + 4 * i, 8 + 4 * i); glow(x + 2, 9 + 4 * i)   # 3
    L.gem_row(x, x + 3, 9.8 + 4 * i, 1.5)                  # 3 each = 9
L.gap(265, 275); glide(L, 265, 17.5, 4)                    # 4
L.e("goldenApple", 262.5, 22, index=2)
L.ground(276, 288, 3); glow(280)
L.e("goal", 284, 3)
L.top_up([(x + 0.5, 4.2) for x in range(37, 40)] + [(x + 0.5, 6.2) for x in range(182, 186)] + [(x + 0.5, 6.2) for x in range(114, 126, 2)] + [(x + 0.5, 4.2) for x in range(277, 283)] + [(x + 0.5, 6.2) for x in range(241, 243)])
L.save()

# ---------------------------------------------------------------- 4-4 Thorn Hollow
# Bramble thickets: thorny floors, thorny walls, kick off the clean bark.
L = W4("w4-l4", "Thorn Hollow", "thorns", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a bramble patch with a tall clean trunk after it
L.fill(17, 19, 3, 3, 'x'); L.gem_arc(14, 22, 4.2, 3, 5)    # 5
L.ground(24, 28, 12); climb(L, 24, 5, 11)                  # 4
L.gem_row(25, 27, 12.8, 1)                                 # 3
L.fill(29, 37, 3, 3, 'x'); glide(L, 29, 12.5, 3)           # 3
L.e("checkpoint", 42, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(43, 48, 4.2, 1.25)                               # 5
# Develop: a thorn-floored hollow between two trunks: kick up and over
L.ground(62, 65, 10); climb(L, 62, 5, 9)                   # 3
L.fill(66, 75, 3, 3, 'x')
L.ground(76, 79, 15); thorny(L, 76, 3, 8)                  # thorns low on the far trunk: glide in high, kick from above them
L.gem_arc(66, 76, 10.8, 3, 4)                              # 4
climb(L, 76, 10, 14)                                       # 3
L.gem_row(76, 79, 15.8, 1.5)                               # 3
L.e("bee", 71, 15, range=1.5, axis="x", speed=1.2)
L.e("goldenApple", 71, 18.5, index=0)
L.gap(80, 98); glide(L, 80, 15.5, 6)                       # 6
L.ground(99, 140, 5)
L.e("checkpoint", 102, 5); L.e("puffball", 118, 5)
L.e("rainbowGate", 136, 5)                                 # bubbles at 128-132
L.gem_row(104, 114, 6.2, 2.5)                              # 5
# Twist: a thorn ceiling over a low passage, then a kick up through a gap in it
L.fill(141, 158, 3, 4, 'x')                                # brambles on the floor...
L.ground(141, 145, 5)
L.fill(146, 158, 5, 5, '=')                                # ...with a branch over them
L.fill(146, 155, 10, 10, 'x')                              # thorny ceiling: no big jumps here
L.gem_row(147, 157, 6, 2.5)                                # 5
L.ground(159, 162, 18)                                     # kick up from the branch
climb(L, 159, 6, 9)                                        # 2
L.gem_row(159, 162, 18.8, 1.5)                             # 3
L.gap(163, 186); glide(L, 163, 18.5, 7)                    # 7
L.ground(187, 240, 5)
L.ground(200, 205, 12); L.fill(205, 205, 5, 7, '*'); L.fill(201, 204, 5, 7, '.'); L.e("moonShard", 202, 5.6)
climb(L, 200, 7, 11)                                       # 3
L.e("goldenApple", 160.5, 23, index=1)
L.e("checkpoint", 190, 5)
L.e("rainbowGate", 236, 5)                                 # bubbles at 228-232
L.gem_row(209, 225, 6.2, 2.5)                              # 7
# Victory lap: hop the bramble patches, kick up a last trunk, glide home
for x in (243, 251): L.fill(x, x + 3, 5, 5, 'x'); L.gem_arc(x - 2, x + 5, 6.2, 3, 4)   # 8
L.ground(258, 262, 16); climb(L, 258, 7, 15)               # 5
L.gap(263, 280); glide(L, 263, 16.5, 5)                    # 5
L.e("goldenApple", 260, 21, index=2)
L.ground(281, 288, 3)
L.e("goal", 284, 3)
L.top_up([(x + 0.5, 4.2) for x in range(38, 42)] + [(x + 0.5, 6.2) for x in range(188, 199, 2)] + [(x + 0.5, 4.2) for x in range(282, 284)] + [(x + 0.5, 6.2) for x in range(120, 127, 2)])
L.save()

# ---------------------------------------------------------------- 4-5 Whirlwind Glade
# Leaf whirlwinds (the World 3 updrafts, now green) between tall trunks.
L = W4("w4-l5", "Whirlwind Glade", "whirlwind", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 11, 4.2, 2)                                   # 4
# Introduce: a whirlwind beside a tall trunk
draft(L, 14, 3, 14, gems=5)                                # 5
L.ground(18, 30, 11)
L.gem_row(19, 29, 11.8, 2.5)                               # 5
L.gap(31, 42); glide(L, 31, 12, 4)                         # 4
L.e("checkpoint", 50, 3)
L.e("rainbowGate", 66, 3)                                  # bubbles at 58-62
L.gem_row(51, 56, 4.2, 1.25)                               # 5
# Develop: whirlwinds in a pit, then kick up a trunk at the far side
L.gap(70, 104)
draft(L, 76, 0, 13, w=3, gems=4); draft(L, 90, 0, 13, w=3, gems=4)   # 8
glide(L, 79, 12.5, 3); glide(L, 93, 12.5, 3)               # 6
L.e("goldenApple", 84, 17, index=0)
L.ground(105, 108, 14); climb(L, 105, 9, 13)               # 3
L.ground(109, 150, 5)
L.e("checkpoint", 112, 5)
L.e("rainbowGate", 146, 5)                                 # bubbles at 138-142
L.gem_row(114, 134, 6.2, 2.5)                              # 9
# Twist: a whirlwind beside a tall trunk with thorns low down: ride up, then kick the rest of the way
L.ground(151, 156, 5)
draft(L, 152, 5, 19, gems=6)                               # 6
L.ground(157, 175, 20); thorny(L, 157, 5, 10)
L.e("bee", 166, 23.5, range=2, axis="x", speed=1.2)
L.gem_row(160, 175, 20.8, 3.5)                             # 5
L.e("moonShard", 154, 26.5)                                # ride the whirl all the way up
L.gap(176, 200); glide(L, 176, 20.5, 7)                    # 7
L.e("moonShard", 159, 26)                                  # ride the whirl all the way up
L.ground(201, 240, 5)
L.e("checkpoint", 204, 5); L.e("puffball", 218, 5)
L.e("rainbowGate", 236, 5)                                 # bubbles at 228-232
L.gem_row(206, 216, 6.2, 2.5)                              # 5
L.e("goldenApple", 170, 24.5, index=1)
# Victory lap: whirl, glide, whirl, glide to the finish
L.gap(243, 285)
for x in (245, 262):
    draft(L, x, 0, 14, w=3, gems=4)                        # 8
    glide(L, x + 3, 13.5, 4)                               # 8
L.e("goldenApple", 263.5, 18, index=2)
L.ground(286, 298, 3)
L.e("goal", 292, 3)
L.top_up([(x + 0.5, 4.2) for x in range(45, 50)] + [(x + 0.5, 6.2) for x in range(220, 226)] + [(x + 0.5, 4.2) for x in range(287, 291)] + [(x + 0.5, 6.2) for x in range(136, 138)])
L.save()

# ---------------------------------------------------------------- 4-6 Treetop Flight
# Flight over the forest roof: bramble tops poke up from the treetops,
# storm clouds hang above them, fireflies everywhere (in the backdrop).
L = W4("w4-sky", "Treetop Flight", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # a soft roof of leaves (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def gate(x, gc, gap=6, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, 'x')                   # brambles up from the treetops
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a storm cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 6, 'x'); L.gem_arc(44, 53, 9.5, 2, 5)    # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 10), (97, 8), (110, 11), (123, 8.5), (136, 10.5), (149, 8.5)):
    gate(x, gc); L.gem_row(x - 1, x + 1, gc, 1)            # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
# Twist: bees between drifting clouds
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # a hollow tree to fly through
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 4-7 Woods Beat
# Rhythm run in the woods: hops, glide gaps, and tall trunks to kick up on the beat.
L = W4("w4-l6", "Woods Beat", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "woods"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop4(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop4(k)       # 12
L.e("checkpoint", bx(17), 3)
# B: trunks: jump on the beat, kick, kick, over the top and down
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
# C: glide gaps
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10)
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
# D: hop-hop-hop
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop4(k, n=3)  # 12
# E: a tall trunk, then a long glide from its top
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
# F: finale hops and a trunk
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop4(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()

# ---------------------------------------------------------------- 4-8 Old Grumblebark
L = W4("w4-boss", "Old Grumblebark", "boss", 34, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "grumblebark"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 26, 3, kind="grumblebark", x0=7, x1=33, ceil=15)
L.fill(9, 12, 8, 8, '='); L.fill(16, 19, 8, 8, '=')       # two branches to wait on
L.gem_arc(7, 14, 4, 4, 8); L.gem_arc(15, 22, 4, 4, 8)     # 16
L.gem_row(9, 12, 9.2, 1); L.gem_row(16, 19, 9.2, 1)        # 8
L.gem_row(9, 21, 12, 1)                                    # 13
L.gem_row(29, 31, 4.2, 1)                                  # 3
L.e("goldenApple", 10.5, 12.5, index=0); L.e("goldenApple", 17.5, 12.5, index=1); L.e("goldenApple", 26, 13.5, index=2)
L.e("goal", 20, 3, locked=True)
L.save()


# ================================================================ WORLD 5
# The Rainbow Castle. All four rainbow pieces are home; Sparklemane's horn
# shines (it lights dark rooms by itself). Every move so far comes together:
# two flaps, glide, wall-kick. The Grumble Storm sits on top of the castle.

def W5(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=5, theme="castle", **k)

# ---------------------------------------------------------------- 5-1 Castle Gate
L = W5("w5-l1", "Castle Gate", "mix", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: the outer wall: a spring up, then kick up the gate tower
L.e("spring", 17, 3); L.gem_col(17.5, 6, 10)               # 5
L.ground(20, 27, 9)
L.gem_row(21, 26, 9.8, 2.5)                                # 3
L.ground(28, 32, 17); climb(L, 28, 11, 16)                 # 3
L.gem_row(29, 31, 17.8, 1)                                 # 3
L.gap(33, 50); glide(L, 33, 17.5, 6)                       # 6
L.e("checkpoint", 54, 3)
L.e("rainbowGate", 70, 3)                                  # bubbles at 62-66
L.gem_row(55, 60, 4.2, 1.25)                               # 5
# Develop: the moat: bouncy cloud islands, then glide to the drawbridge
L.gap(74, 110)
L.fill(78, 81, 2, 2, '~'); L.fill(78, 81, 0, 1, '#'); L.gem_col(79.5, 5, 9)   # 5
L.fill(92, 95, 2, 2, '~'); L.fill(92, 95, 0, 1, '#'); L.gem_col(93.5, 5, 9)   # 5
glide(L, 82, 12, 3); glide(L, 96, 12, 3)                   # 6
L.e("goldenApple", 87, 15.5, index=0)
L.ground(111, 150, 5)
L.e("checkpoint", 114, 5); L.e("puffball", 128, 5)
L.e("rainbowGate", 146, 5)                                 # bubbles at 138-142
L.gem_row(116, 124, 6.2, 2)                                # 5
# Twist: the courtyard: kick up between two towers, a bee at the top, glide across
L.ground(151, 155, 16); L.ground(160, 163, 20)
L.ground(156, 159, 5)
climb(L, 151, 7, 15)                                       # 5
L.gem_row(152, 155, 16.8, 1.5)                             # 3
climb(L, 160, 18, 19)                                      # 1
L.e("bee", 158, 24, range=1.5, axis="x", speed=1.2)
L.gap(164, 190); glide(L, 164, 20.5, 7)                    # 7
L.e("goldenApple", 161.5, 26.5, index=1)
L.ground(191, 240, 5)
L.ground(204, 210, 13); L.fill(204, 204, 5, 7, '*'); L.fill(205, 209, 5, 7, '.'); L.e("moonShard", 207, 5.6)
climb(L, 204, 8, 12)                                       # 3
L.e("checkpoint", 194, 5)
L.e("rainbowGate", 236, 5)                                 # bubbles at 228-232
L.gem_row(212, 224, 6.2, 2)                                # 7
# Victory lap: up the steps to the great door
for i, x in enumerate((243, 249, 255, 261)):
    L.ground(x, x + 5, 7 + 2 * i); L.gem_row(x + 1, x + 4, 7.8 + 2 * i, 1.5)   # 3 each = 12
L.ground(267, 288, 13)
L.e("goldenApple", 264, 18.5, index=2)
L.e("goal", 282, 13)
L.top_up([(x + 0.5, 13.8) for x in range(268, 280)] + [(x + 0.5, 4.2) for x in range(50, 54)] + [(x + 0.5, 6.2) for x in range(130, 137)])
L.save()

# ---------------------------------------------------------------- 5-2 Crystal Halls
# Dark halls inside the castle: the horn shines; bump crystal doors open,
# kick up shafts, low ceilings.
L = W5("w5-l2", "Crystal Halls", "dark", 290)
L.extra = {"dark": True}
C = 16                                                     # the hall ceiling
L.fill(0, L.W - 1, C, L.H - 1, '#')
def lamp(x, y=3, h=1.3): L.e("glowShroom", x, y, h=h)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
for x in (8, 22, 40, 60): lamp(x)
# Introduce: a crystal door: bump it with a jump
L.fill(18, 18, 3, C - 1, '*')
L.gem_arc(14, 20, 4.2, 3, 4)                               # 4
L.e("checkpoint", 30, 3)
L.e("rainbowGate", 46, 3)                                  # bubbles at 38-42
L.gem_row(31, 36, 4.2, 1.25)                               # 5
# Develop: a shaft up through a hole in the ceiling to an upper hall, and back down
L.fill(52, 70, 9, 9, '#')                                  # an upper floor (top 10)
L.fill(52, 52, 3, 8, '#')                                  # a pillar under it: kick up its side...
climb(L, 52, 4, 8)                                         # 3
L.fill(53, 53, 3, 8, '.')
L.gem_row(53, 69, 10.8, 2)                                 # 9
L.fill(64, 66, 9, 9, '.')                                  # ...a hole to drop back down
L.e("goldenApple", 60, 14.2, index=0)
lamp(56, 10); lamp(68, 10)
L.gap(74, 84); L.fill(74, 84, 0, 0, '~')                   # a soft pit: bounce out
L.gem_arc(73, 85, 4.2, 4, 5)                               # 5
L.e("checkpoint", 90, 3); lamp(94); L.e("puffball", 104, 3)
L.e("rainbowGate", 118, 3)                                 # bubbles at 110-114
L.gem_row(91, 100, 4.2, 2)                                 # 5
# Twist: a tall hall (no ceiling here), crystal doors high up, kick up the walls
L.fill(122, 150, C, L.H - 1, '.')                          # open to a tall hall
L.fill(0, L.W - 1, L.H - 1, L.H - 1, '#')
L.ground(124, 127, 11); climb(L, 124, 5, 10)               # 3
L.ground(132, 135, 17); climb(L, 132, 13, 16)              # 2
L.fill(140, 140, 3, 22, '*')                               # a crystal wall: bump it from the side as you fall past
L.ground(141, 160, 3)
L.gem_row(124, 127, 11.8, 1.5); L.gem_row(132, 135, 17.8, 1.5)   # 3 + 3
glide(L, 136, 18, 3)                                       # 3
L.e("goldenApple", 133.5, 22.5, index=1)
for x in (130, 138, 146, 156): lamp(x, 3, 1.6)
L.e("checkpoint", 150, 3)
L.fill(166, 175, 3, 8, '#'); L.fill(167, 174, 3, 6, '.'); L.fill(166, 166, 3, 6, '*'); L.e("moonShard", 171, 3.6)   # a treasure room
L.gem_row(167, 174, 9.8, 1.5)                              # 6
L.e("rainbowGate", 196, 3)                                 # bubbles at 188-192
L.gem_row(177, 185, 4.2, 2)                                # 5
# Victory lap: a row of crystal doors, then up a stair to the finish
for x in (204, 212, 220):
    L.fill(x, x, 3, C - 1, '*'); L.gem_arc(x - 3, x + 3, 4.2, 3, 3)   # 9
L.e("bee", 230, 6.3, range=2, axis="x")
for i, x in enumerate((240, 246, 252)):
    L.ground(x, x + 5, 5 + 2 * i); L.gem_row(x + 1, x + 4, 5.8 + 2 * i, 1.5)   # 9
L.ground(258, 288, 11)
L.e("goldenApple", 262, 14.5, index=2)
lamp(262, 11); lamp(272, 11)
L.e("goal", 280, 11)
L.top_up([(x + 0.5, 11.8) for x in range(259, 278, 2)] + [(x + 0.5, 4.2) for x in range(152, 164)] + [(x + 0.5, 4.2) for x in range(23, 29)])
L.save()

# ---------------------------------------------------------------- 5-3 Floating Steps
# Castle stones floating over the clouds: crumbly steps, rainbow air (updrafts),
# bouncy clouds far below if you miss.
L = W5("w5-l3", "Floating Steps", "crumbleGlide", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: three crumbly steps up, then a glide
L.gap(16, 50); L.fill(16, 50, 0, 0, '~')
for i, x in enumerate((17, 23, 29)):
    L.fill(x, x + 2, 4 + 2 * i, 4 + 2 * i, 'c'); L.gem_row(x, x + 2, 5.8 + 2 * i, 1)   # 9
glide(L, 33, 10.5, 5)                                      # 5
L.e("checkpoint", 54, 3)
L.e("rainbowGate", 70, 3)                                  # bubbles at 62-66
L.gem_row(55, 60, 4.2, 1.25)                               # 5
# Develop: rainbow air up to a high step, a chain of steps across
L.gap(74, 130); L.fill(74, 130, 0, 0, '~')
draft(L, 76, 0, 14, w=3, gems=4)                           # 4
for x in (82, 90, 98, 106, 114):
    L.fill(x, x + 2, 12, 12, 'c'); L.gem_row(x, x + 2, 13.8, 1)   # 15
L.e("goldenApple", 102, 17.5, index=0)
glide(L, 117, 13.5, 3)                                     # 3
L.ground(131, 160, 5)
L.e("checkpoint", 134, 5); L.e("bee", 146, 8.3, range=2, axis="x")
L.e("rainbowGate", 156, 5)                                 # bubbles at 148-152
L.gem_row(136, 142, 6.2, 2)                                # 4
# Twist: a tower of crumbly steps with rainbow air beside it; kick off a pillar
L.gap(162, 210); L.fill(162, 210, 0, 0, '~')
L.fill(164, 166, 6, 6, 'c'); L.fill(170, 172, 9, 9, 'c'); L.fill(164, 166, 12, 12, 'c')
L.gem_row(164, 166, 7.8, 1); L.gem_row(170, 172, 10.8, 1); L.gem_row(164, 166, 13.8, 1)   # 9
L.ground(175, 177, 20); climb(L, 175, 15, 19)              # 3 (a floating pillar)
L.fill(175, 177, 0, 13, '.')
L.e("moonShard", 176, 24)
glide(L, 178, 19, 8)                                       # 8
L.e("goldenApple", 168, 17, index=1)
L.ground(211, 245, 5)
L.e("checkpoint", 214, 5)
L.e("rainbowGate", 240, 5)                                 # bubbles at 232-236
L.gem_row(216, 228, 6.2, 3)                                # 5
# Victory lap: rainbow air and a long glide over the cloud sea
L.gap(247, 285); L.fill(247, 285, 0, 0, '~')
draft(L, 249, 0, 16, w=3, gems=4)                          # 4
glide(L, 252, 15.5, 8)                                     # 8
L.e("goldenApple", 250.5, 20, index=2)
L.ground(286, 298, 3)
L.e("goal", 292, 3)
L.top_up([(x + 0.5, 4.2) for x in range(287, 291)] + [(x + 0.5, 6.2) for x in range(229, 233)] + [(x + 0.5, 4.2) for x in range(50, 54)] + [(x + 0.5, 6.2) for x in range(152, 160)])
L.save()

# ---------------------------------------------------------------- 5-4 Bell Tower
# Up the inside of the tall bell tower and down the other side: kicks, springs,
# rainbow air, a bee and a rain cloud. Every move at once.
L = W5("w5-l4", "Bell Tower", "mix", 260, H=34)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a spring and a kick up onto a ledge
L.e("spring", 16, 3); L.gem_col(16.5, 6, 10)               # 5
L.ground(19, 30, 11)
L.ground(25, 30, 17); climb(L, 25, 13, 16)                 # 2
L.gem_row(20, 23, 11.8, 1.5); L.gem_row(26, 29, 17.8, 1.5) # 6
L.gap(31, 48); glide(L, 31, 17.5, 6)                       # 6
L.e("checkpoint", 52, 3)
L.e("rainbowGate", 68, 3)                                  # bubbles at 60-64
L.gem_row(53, 58, 4.2, 1.25)                               # 5
# Develop: the tower: rainbow air up the middle, ledges to kick between
L.ground(72, 73, 28); L.ground(90, 91, 28)                 # the tower walls (open at the bottom to walk in)
L.fill(72, 73, 3, 6, '.'); L.fill(90, 91, 3, 6, '.')
draft(L, 80, 3, 12, w=2, gems=4)                           # 4
L.fill(74, 78, 14, 14, '='); L.fill(84, 89, 18, 18, '=')   # branches of the bell frame
L.fill(74, 79, 23, 23, '=')
L.gem_row(74, 78, 15, 2); L.gem_row(84, 89, 19, 2.5); L.gem_row(74, 79, 24, 2.5)   # 3 + 3 + 3
L.e("goldenApple", 81, 29, index=0)                        # up by the bell
L.fill(90, 91, 24, 27, '.')                                # a window out of the tower at the top
glide(L, 92, 25, 8)                                        # 8
L.ground(92, 140, 3)
L.e("checkpoint", 122, 3); L.e("puffball", 130, 3)
L.e("rainbowGate", 138, 3)                                 # bubbles at 130-134
# Twist: a rain cloud over a chain of kicks between pillars
L.ground(144, 147, 12); L.ground(152, 155, 16); L.ground(160, 163, 20)
climb(L, 144, 5, 11); climb(L, 152, 13, 15); climb(L, 160, 17, 19)   # 4 + 2 + 2
L.gem_row(144, 147, 12.8, 1.5); L.gem_row(152, 155, 16.8, 1.5); L.gem_row(160, 163, 20.8, 1.5)   # 9
L.e("rainCloud", 158, 26, range=3)
L.gap(164, 196); glide(L, 164, 20.5, 8)                    # 8
L.e("goldenApple", 161.5, 25, index=1)
L.ground(197, 230, 5)
L.ground(208, 213, 12); L.fill(208, 208, 5, 7, '*'); L.fill(209, 212, 5, 7, '.'); L.e("moonShard", 211, 5.6)
climb(L, 208, 7, 11)                                       # 3
L.e("checkpoint", 200, 5)
L.e("rainbowGate", 228, 5)                                 # bubbles at 220-224
# Victory lap
L.e("spring", 233, 5); L.ground(231, 236, 5); L.gap(237, 246)
glide(L, 236, 14, 4)                                       # 4
L.e("goldenApple", 233.5, 18, index=2)
L.ground(247, 258, 3)
L.e("goal", 253, 3)
L.top_up([(x + 0.5, 4.2) for x in range(93, 121, 2)] + [(x + 0.5, 6.2) for x in range(214, 219)] + [(x + 0.5, 4.2) for x in range(248, 252)] + [(x + 0.5, 4.2) for x in range(48, 52)])
L.save()

# ---------------------------------------------------------------- 5-5 Storm Ramparts
# Along the top of the castle wall under the Grumble Storm: rain clouds,
# bees, crumbly battlements, bouncy clouds over the gaps.
L = W5("w5-l5", "Storm Ramparts", "storm", 300)
L.ground(0, L.W - 1, 8)                                    # the rampart walkway, top 8
L.e("spawn", 3, 8); L.e("checkpoint", 3, 8)
L.gem_row(5, 13, 9.2, 2)                                   # 5
# Introduce: battlements to hop, a rain cloud: wait for it
for x in (17, 23): L.ground(x, x + 1, 10)
L.gem_arc(15, 21, 9.2, 3, 3); L.gem_arc(21, 27, 9.2, 3, 3) # 6
L.e("rainCloud", 36, 14.5, range=1.5)
L.gem_row(31, 41, 9.2, 2)                                  # 6
L.e("checkpoint", 46, 8)
L.e("rainbowGate", 62, 8)                                  # bubbles at 54-58
L.gem_row(47, 52, 9.2, 1.25)                               # 5
# Develop: gaps in the wall: bouncy clouds below, crumbly bridges across
L.gap(66, 76); L.fill(66, 76, 2, 2, '~'); L.fill(68, 74, 8, 8, 'c')   # (top 9: the bridge sits a bit high)
L.gem_row(68, 74, 9.8, 1.5)                                # 5
L.gap(82, 94); L.fill(82, 94, 2, 2, '~')
L.gem_arc(80, 96, 9.2, 5, 6)                               # 6: a long jump with a flap and a glide
L.e("bee", 105, 11.3, range=2, axis="x")
L.e("goldenApple", 88, 16, index=0)
L.e("checkpoint", 100, 8)
L.e("rainbowGate", 122, 8)                                 # bubbles at 114-118
L.gem_row(101, 110, 9.2, 2)                                # 5
# Twist: a tall tower on the wall: kick up, the storm rains on top; glide down the far side
L.ground(127, 132, 20); climb(L, 127, 10, 19)              # 5
L.e("rainCloud", 130, 26, range=2)
L.gem_row(128, 131, 20.8, 1.5)                             # 3
L.gap(133, 160); L.fill(133, 160, 2, 2, '~')
glide(L, 133, 20.5, 8)                                     # 8
L.e("goldenApple", 129.5, 24.5, index=1)
L.e("checkpoint", 166, 8)
L.e("rainCloud", 180, 14.5, range=2); L.e("rainCloud", 196, 14.5, range=2)
L.gem_row(170, 202, 9.2, 4)                                # 9
L.ground(208, 214, 14); L.fill(208, 208, 8, 10, '*'); L.fill(209, 213, 8, 10, '.'); L.e("moonShard", 211, 8.6)
climb(L, 208, 10, 13)                                      # 2
L.e("rainbowGate", 236, 8)                                 # bubbles at 228-232
# Victory lap: crumbly battlements up to the top of the gate, then down to the finish
for i, x in enumerate((242, 249, 256)):
    L.fill(x, x + 2, 10 + 2 * i, 10 + 2 * i, 'c'); L.gem_row(x, x + 2, 11.8 + 2 * i, 1)   # 9
L.gap(240, 262); L.fill(240, 262, 2, 2, '~')
L.e("goldenApple", 257, 18, index=2)
glide(L, 260, 15.5, 3)                                     # 3
L.e("goal", 290, 8)
L.top_up([(x + 0.5, 9.2) for x in range(264, 288, 2)] + [(x + 0.5, 9.2) for x in range(216, 226)] + [(x + 0.5, 9.2) for x in range(141, 160)])
L.save()

# ---------------------------------------------------------------- 5-6 Over the Towers
# Fly over the castle roofs to the top of the storm: tower spires below,
# storm clouds above, bees, and a bell arch to fly through.
L = W5("w5-sky", "Over the Towers", "flight", 340, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 323, 2, 2, '~')                                 # a soft sea of clouds below (bouncy)
L.fill(324, 338, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def spire(x, gc, gap=6, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a tower up from the clouds
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # the storm above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 10), (97, 9), (110, 10.5), (123, 9), (136, 10), (149, 9)):
    spire(x, gc, gap=6.5); L.gem_row(x - 1, x + 1, gc, 1)           # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 158, 9.5, float=True)
# Twist: storm clouds that bob up and down, and bees between them
L.storm(172, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(186, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.storm(200, 6, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=0.7)
L.gem_row(168, 176, 12, 2); L.gem_row(182, 190, 8, 2); L.gem_row(196, 204, 12, 2)   # 15
L.e("bee", 214, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 214, 6, index=1)
L.e("checkpoint", 228, 9.5, float=True)
L.fill(240, 249, 3, 13, "#"); L.fill(241, 248, 4, 12, "."); L.fill(240, 240, 4, 12, "*"); L.fill(249, 249, 4, 12, "*")   # the bell arch to fly through
L.e("moonShard", 244.5, 7.6)
L.gem_ring(262, 9, 2.2, 8); L.gem_ring(278, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 286, 13.8, index=2)
L.e("goal", 331, 6)
L.top_up([(300 + i * 1.6, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 5-7 Castle Beat
# Rhythm run along the castle halls to a bell tune: everything on the beat:
# hops, a spring, kicks up a pillar, glide gaps.
L = W5("w5-l6", "Castle Beat", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "castle"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop5(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop5(k)       # 12
L.e("checkpoint", bx(17), 3)
# B: pillars to kick up on the beat
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
# C: glide gaps over the cloud sea
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
# D: hop-hop-hop
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop5(k, n=3)  # 12
# E: a tall pillar, then a long glide from its top
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
# F: finale
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop5(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()

# ---------------------------------------------------------------- 5-8 The Grumble Storm
# On the castle's highest roof. The Grumble Storm drifts after you and rains,
# and lightning strikes where the floor sparkles. Then it sinks low, tired.
L = W5("w5-boss", "The Grumble Storm", "boss", 48, H=22)
L.want = 40
L.extra = {"noGates": True, "boss": "storm"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="storm", x0=7, x1=47)
L.gem_arc(7, 17, 4, 4, 10); L.gem_arc(18, 28, 4, 4, 10); L.gem_arc(29, 39, 4, 4, 10)   # 30
L.gem_row(40, 46, 4.2, 1)                                  # 7
L.e("goldenApple", 12, 9, index=0); L.e("goldenApple", 24, 9, index=1); L.e("goldenApple", 36, 9, index=2)
L.e("goal", 24, 3, locked=True)
L.top_up([(x + 0.5, 8.5) for x in range(14, 34)])
L.save()


# ================================================================ WORLD 6
# Cloud Kingdom (Act 2 starts). Wind currents push Sparklemane sideways:
# a tailwind carries a glide much further, a headwind makes running slow.
# Some winds come in gusts (on, then off). The friend to free here: Breeze.

def W6(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=6, theme="clouds", **k)

def wind(L, x, y, w, h, d=1, s=4, period=0, on=0.6, phase=0, gems=0):
    """A wind current: box from tile x, height y, w wide, h high, blowing d (+1 right, -1 left)."""
    e = dict(w=w, h=h, dir=d, s=s)
    if period: e.update(period=period, on=on, phase=phase)
    L.e("wind", x, y, **e)
    for i in range(gems):
        L.gems.append((round(x + (i + 0.5) * w / gems, 2), round(y + h / 2, 2)))

# ---------------------------------------------------------------- 6-1 Breezy Bridges
L = W6("w6-l1", "Breezy Bridges", "wind", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a tailwind on safe ground, then a tailwind over a gap: glide far
wind(L, 16, 3, 12, 4, gems=5)                              # 5
L.gap(32, 52); wind(L, 30, 3, 24, 9)
glide(L, 31, 6.5, 6, step=3.8)                             # 6
L.e("checkpoint", 58, 3)
L.e("rainbowGate", 74, 3)                                  # bubbles at 66-70
L.gem_row(59, 64, 4.2, 1.25)                               # 5
# Develop: a headwind: run slowly into it; then a tailwind gap with a bee
wind(L, 80, 3, 16, 5, d=-1, s=3, gems=6)                   # 6
L.gap(102, 124); wind(L, 100, 3, 26, 10)
L.e("bee", 113, 10, range=1.5, axis="y", speed=1.2)
glide(L, 101, 7, 5, step=3.8); L.gem_row(117, 123, 5.5, 2) # 5 + 4
L.e("goldenApple", 113, 15, index=0)
L.ground(125, 160, 3)
L.e("checkpoint", 128, 3); L.e("puffball", 140, 3)
L.e("rainbowGate", 156, 3)                                 # bubbles at 148-152
# Twist: a wind that pushes you back: jump across a gap into a headwind (flap!)
L.gap(165, 170); wind(L, 160, 3, 14, 8, d=-1, s=2.5)
L.gem_arc(163, 172, 4.2, 4, 5)                             # 5
L.ground(176, 182, 6); L.ground(186, 192, 9)
L.gem_row(177, 181, 6.8, 1); L.gem_row(187, 191, 9.8, 1)  # 5 + 5
L.gap(193, 222); wind(L, 192, 3, 32, 12)
glide(L, 193, 9.5, 8, step=3.8)                           # 8
L.e("goldenApple", 189, 15, index=1)
L.ground(223, 250, 3)
L.ground(232, 237, 9); L.fill(232, 232, 3, 5, '*'); L.fill(233, 236, 3, 5, '.'); L.e("moonShard", 235, 3.6)
climb(L, 232, 5, 8)                                        # 2
L.e("checkpoint", 226, 3)
L.e("rainbowGate", 248, 3)                                 # bubbles at 240-244
# Victory lap: one big tailwind and a long glide to the finish
L.gap(254, 278); wind(L, 252, 3, 28, 12)
L.e("spring", 251, 3); L.ground(249, 253, 3)
glide(L, 253, 13, 7, step=3.8)                             # 7
L.e("goldenApple", 251.5, 17, index=2)
L.ground(279, 288, 3)
L.e("goal", 284, 3)
L.top_up([(x + 0.5, 4.2) for x in range(126, 138, 2)] + [(x + 0.5, 4.2) for x in range(204, 222, 2)] + [(x + 0.5, 4.2) for x in range(280, 283)] + [(x + 0.5, 4.2) for x in range(238, 240)] + [(x + 0.5, 4.2) for x in range(97, 101)] + [(x + 0.5, 4.2) for x in range(150, 161)])
L.top_up([(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)])
L.save()

# ---------------------------------------------------------------- 6-2 Gusty Gaps
# Gusts: the wind blows for a while, then rests (the white streaks fade).
# Wait for a headwind to rest; ride a tailwind while it blows.
L = W6("w6-l2", "Gusty Gaps", "gust", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a gusty headwind on safe ground (feel it come and go)
wind(L, 16, 3, 14, 5, d=-1, s=5, period=3, on=0.5, gems=5) # 5
# a gusty tailwind over a gap: jump while it blows
L.gap(36, 50); wind(L, 33, 3, 20, 9, period=3, on=0.6)
glide(L, 34, 6.5, 4, step=3.8)                             # 4
L.e("checkpoint", 56, 3)
L.e("rainbowGate", 72, 3)                                  # bubbles at 64-68
L.gem_row(57, 62, 4.2, 1.25)                               # 5
# Develop: a strong gusty headwind over a gap: wait for it to rest, then jump
L.gap(80, 86); wind(L, 76, 3, 14, 9, d=-1, s=6, period=3.2, on=0.5)
L.gem_arc(78, 88, 4.2, 4, 5)                               # 5
L.ground(89, 120, 3)
L.e("bee", 104, 6, range=2, axis="x")
L.gem_row(92, 100, 4.2, 2); L.gem_row(108, 116, 4.2, 2)    # 5 + 5
L.e("goldenApple", 104, 10, index=0)
L.e("checkpoint", 122, 3)
L.e("rainbowGate", 140, 3)                                 # bubbles at 132-136
# Twist: two gusts take turns: a tailwind carries you to a cloud island, a second one onward
L.gap(146, 196)
wind(L, 144, 3, 16, 10, period=4, on=0.5)
L.ground(158, 166, 3); L.gem_row(160, 166, 3.8, 1.5)       # 5
wind(L, 166, 3, 18, 10, period=4, on=0.5, phase=2)
L.ground(183, 196, 3); L.gem_row(185, 190, 3.8, 1.25)      # 5
glide(L, 145, 7, 4, step=3.8); glide(L, 167, 7, 4, step=3.8)   # 8
L.e("goldenApple", 176, 12, index=1)
L.ground(197, 245, 3)
L.e("checkpoint", 200, 3); L.e("puffball", 212, 3)
L.ground(220, 225, 9); L.fill(220, 220, 3, 5, '*'); L.fill(221, 224, 3, 5, '.'); L.e("moonShard", 223, 3.6)
climb(L, 220, 5, 8)                                        # 2
L.e("rainbowGate", 242, 3)                                 # bubbles at 234-238
# Victory lap: a gusty tailwind and a long glide to the finish
L.e("spring", 249, 3)
L.gap(252, 276); wind(L, 250, 3, 28, 12, period=3, on=0.7)
glide(L, 251, 13, 7, step=3.8)                             # 7
L.e("goldenApple", 249.5, 17, index=2)
L.ground(277, 288, 3)
L.e("goal", 283, 3)
L.top_up([(x + 0.5, 4.2) for x in range(197, 211, 2)] + [(x + 0.5, 4.2) for x in range(226, 234)] + [(x + 0.5, 4.2) for x in range(278, 282)] + [(x + 0.5, 4.2) for x in range(122, 131)] + [(x + 0.5, 4.2) for x in range(51, 56)] + [(x + 0.5, 4.2) for x in range(243, 248)])
L.top_up([(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)])
L.save()

# ---------------------------------------------------------------- 6-3 Puff Towers
# Cloud puffs lift you (updrafts) and side winds carry you between cloud towers.
L = W6("w6-l3", "Puff Towers", "windUp", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: up a cloud puff, then a side wind at the top carries you onto a tower
draft(L, 16, 3, 12, gems=5)                                # 5
wind(L, 14, 13, 12, 4)
L.ground(24, 32, 12); L.gem_row(25, 31, 12.8, 1.5)         # 5
L.gap(33, 48); glide(L, 33, 12.5, 4, step=3.8)             # 4
L.e("checkpoint", 54, 3)
L.e("rainbowGate", 70, 3)                                  # bubbles at 62-66
L.gem_row(55, 60, 4.2, 1.25)                               # 5
# Develop: a puff in a pit; at the top the wind carries you onto the tall cloud
L.ground(72, 78, 6)
L.gap(79, 89); draft(L, 82, 0, 14, w=3, gems=5)            # 5
wind(L, 79, 13, 12, 4)
L.ground(89, 96, 12); L.gem_row(90, 95, 12.8, 1.5)         # 4
L.e("goldenApple", 83.5, 18, index=0)
L.gap(97, 110); glide(L, 97, 12.5, 4, step=3.8)            # 4
L.ground(111, 150, 3)
L.e("checkpoint", 114, 3); L.e("bee", 130, 6.3, range=2, axis="x")
L.e("rainbowGate", 146, 3)                                 # bubbles at 138-142
# Twist: a chain: puff, wind right, puff, wind right, high tower with the moon shard
L.gap(152, 212)
draft(L, 154, 0, 12, w=3, gems=4)                          # 4
wind(L, 152, 11, 20, 4)
draft(L, 172, 0, 18, w=3, gems=4)                          # 4
wind(L, 170, 17, 22, 4)
L.ground(193, 199, 13); L.gem_row(194, 198, 13.8, 1)       # 5
L.e("moonShard", 196, 17)
L.gap(200, 230); glide(L, 200, 13.5, 8, step=3.8)          # 8
L.e("goldenApple", 178, 22, index=1)
L.ground(231, 250, 3)
L.e("checkpoint", 234, 3)
L.e("rainbowGate", 248, 3)                                 # bubbles at 240-244
# Victory lap: one last puff and wind to the finish tower
draft(L, 252, 3, 11, gems=4)                               # 4
wind(L, 250, 13, 20, 4)
L.ground(254, 288, 3); L.fill(262, 288, 3, 11, '#')
L.gem_row(263, 278, 12.8, 2)                               # 8
L.e("goldenApple", 268, 16, index=2)
L.e("goal", 282, 12)
L.top_up([(x + 0.5, 4.2) for x in range(112, 128, 2)] + [(x + 0.5, 4.2) for x in range(232, 240)] + [(x + 0.5, 4.2) for x in range(49, 54)] + [(x + 0.5, 12.8) for x in range(280, 287)])
L.top_up([(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)])
L.save()

# ---------------------------------------------------------------- 6-4 Thistle Breeze
# Headwinds and tailwinds over thistle (bramble) patches: the wind can push you
# onto them, so jump with the wind, never into it.
L = W6("w6-l4", "Thistle Breeze", "windHazard", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a small thistle patch in a tailwind (it carries you over)
wind(L, 16, 3, 14, 6)
L.fill(22, 23, 3, 3, 'x'); L.gem_arc(19, 27, 4.2, 3, 5)    # 5
# a headwind before a thistle patch: jump early and flap
wind(L, 32, 3, 14, 7, d=-1, s=2.5)
L.fill(39, 40, 3, 3, 'x'); L.gem_arc(35, 44, 4.2, 4, 5)    # 5
L.e("checkpoint", 52, 3)
L.e("rainbowGate", 68, 3)                                  # bubbles at 60-64
L.gem_row(53, 58, 4.2, 1.25)                               # 5
# Develop: thistle floors under a tailwind with steps above
L.fill(74, 88, 3, 3, 'x')
wind(L, 72, 3, 22, 10)
for i, x in enumerate((76, 81, 86)):
    L.fill(x, x + 2, 6, 6, '='); L.gem_row(x, x + 2, 7, 1) # 3 each = 9
L.e("goldenApple", 82, 11, index=0)
L.e("checkpoint", 102, 3)
L.e("rainbowGate", 120, 3)                                 # bubbles at 112-116
L.gem_row(103, 110, 4.2, 2)                                # 4
# Twist: a gusty crosswind over a thistle pit with a cloud step in the middle
L.gap(126, 150); L.fill(126, 150, 0, 0, 'x')
L.ground(132, 140, 4)
wind(L, 124, 3, 28, 10, d=-1, s=4, period=3, on=0.5)
L.gem_arc(124, 136, 4.2, 4, 5); L.gem_arc(140, 152, 4.2, 4, 5)   # 10
L.e("goldenApple", 138, 9, index=1)
L.ground(151, 200, 3)
L.e("checkpoint", 154, 3); L.e("puffball", 168, 3)
L.ground(178, 183, 9); L.fill(178, 178, 3, 5, '*'); L.fill(179, 182, 3, 5, '.'); L.e("moonShard", 181, 3.6)
climb(L, 178, 5, 8)                                        # 2
L.e("rainbowGate", 198, 3)                                 # bubbles at 190-194
# Victory lap: thistle tops on cloud pillars in a big tailwind
L.e("spring", 201, 3)
L.gap(204, 256); wind(L, 202, 3, 56, 14)
for x in (212, 226, 240):
    L.ground(x, x + 3, 4); L.fill(x, x + 3, 4, 4, 'x')     # thistle-topped: glide over
glide(L, 205, 12.5, 18, step=3.6)                           # 18
L.e("goldenApple", 245, 13, index=2)
L.ground(257, 288, 3)
L.e("goal", 282, 3)
L.top_up([(x + 0.5, 4.2) for x in range(155, 167, 2)] + [(x + 0.5, 4.2) for x in range(184, 190)] + [(x + 0.5, 4.2) for x in range(272, 281)] + [(x + 0.5, 4.2) for x in range(46, 52)])
L.top_up([(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)])
L.save()

# ---------------------------------------------------------------- 6-5 Windmill Heights
# Up the cloud hills against the wind: crumbly steps, kicks up cloud walls,
# a long gusty glide down the far side.
L = W6("w6-l5", "Windmill Heights", "windClimb", 300)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: steps up into a headwind
for i, x in enumerate((15, 21, 27)):
    L.ground(x, x + 5, 5 + 2 * i); L.gem_row(x + 1, x + 4, 5.8 + 2 * i, 1)   # 4 each = 12
wind(L, 14, 4, 22, 10, d=-1, s=2.5)
L.ground(33, 46, 11)
L.gap(47, 60); glide(L, 47, 11.5, 4, step=3.8)             # 4
L.e("checkpoint", 64, 3)
L.e("rainbowGate", 80, 3)                                  # bubbles at 72-76
L.gem_row(65, 70, 4.2, 1.25)                               # 5
# Develop: a cloud wall to kick up while the wind pushes you onto it (helps!)
L.ground(88, 95, 14); climb(L, 88, 5, 13)                  # 5
wind(L, 80, 3, 8, 12)
L.gem_row(89, 94, 14.8, 1.25)                              # 5
L.gap(96, 112); wind(L, 95, 6, 18, 10)
glide(L, 96, 14.5, 4, step=3.8)                            # 4
L.e("goldenApple", 91.5, 19, index=0)
L.ground(113, 150, 3)
L.e("checkpoint", 116, 3)
L.e("rainbowGate", 146, 3)                                 # bubbles at 138-142
L.gem_row(118, 134, 4.2, 2)                                # 9
# Twist: crumbly steps in a gusty headwind; quick, before the next gust
L.gap(152, 186); L.fill(152, 186, 0, 0, '~')
for i, x in enumerate((154, 161, 168, 175)):
    L.fill(x, x + 2, 4 + i, 4 + i, 'c'); L.gem_row(x, x + 2, 5.8 + i, 1)   # 3 each = 12
wind(L, 152, 3, 34, 10, d=-1, s=3, period=3, on=0.45)
L.ground(181, 186, 8)
L.e("goldenApple", 171, 12, index=1)
L.ground(187, 240, 3)
L.e("checkpoint", 190, 3); L.e("bee", 206, 6.3, range=2, axis="x")
L.ground(214, 219, 9); L.fill(214, 214, 3, 5, '*'); L.fill(215, 218, 3, 5, '.'); L.e("moonShard", 217, 3.6)
climb(L, 214, 5, 8)                                        # 2
L.e("rainbowGate", 238, 3)                                 # bubbles at 230-234
# Victory lap: a spring and a gusty tailwind glide to the windmill top
L.e("spring", 245, 3)
L.gap(248, 278); wind(L, 246, 3, 34, 14, period=3, on=0.7)
glide(L, 247, 14, 9, step=3.8)                             # 9
L.e("goldenApple", 245.5, 18, index=2)
L.ground(279, 298, 3)
L.e("goal", 292, 3)
L.top_up([(x + 0.5, 4.2) for x in range(191, 205, 2)] + [(x + 0.5, 4.2) for x in range(220, 230)] + [(x + 0.5, 4.2) for x in range(286, 291)] + [(x + 0.5, 4.2) for x in range(60, 64)] + [(x + 0.5, 4.2) for x in range(239, 244)])
L.top_up([(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)])
L.save()

# ---------------------------------------------------------------- 6-6 Kite Race
# Fly with the kites: cloud pillars below, rain clouds above, bees, and a
# great cloud arch to fly through.
L = W6("w6-sky", "Kite Race", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a cloud pillar
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 10), (97, 9), (110, 10.5), (123, 9), (136, 10), (149, 9)):
    pillar(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the cloud arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 6-7 Cloud Beat
L = W6("w6-l6", "Cloud Beat", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "clouds"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop6(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop6(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop6(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop6(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()

# ---------------------------------------------------------------- 6-8 Sir Huffalot
# Thistles at the far left; the big puffy cloud on the right blows you toward them.
L = W6("w6-boss", "Sir Huffalot", "boss", 36, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "puff"}
L.fill(2, 4, 3, 3, 'x')                                    # the thistle patch the wind pushes you toward
L.e("spawn", 9, 3); L.e("checkpoint", 9, 3)
L.e("boss", 30, 3, kind="puff", x0=5, x1=35)
L.fill(12, 15, 8, 8, '='); L.fill(19, 22, 8, 8, '=')       # two cloud ledges
L.gem_arc(6, 14, 4, 4, 8); L.gem_arc(15, 24, 4, 4, 8)     # 16
L.gem_row(12, 15, 9.2, 1); L.gem_row(19, 22, 9.2, 1)       # 8
L.gem_row(9, 25, 12, 1.5)                                  # 11
L.e("goldenApple", 13.5, 12.8, index=0); L.e("goldenApple", 20.5, 12.8, index=1); L.e("goldenApple", 30, 9.5, index=2)
L.e("goal", 22, 3, locked=True)
L.top_up([(x + 0.5, 4.2) for x in range(6, 26)])
L.save()


# ================================================================ WORLD 7
# Frosty Peaks. Slippery ice sheets (slow to speed up, slow to stop) and the
# new horn stomp: in the air, press Stomp to slam straight down. A stomp on
# top of an ice block smashes it. The friend to free here: Snowdrop.

def W7(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=7, theme="frost", **k)

def ice(L, x, y, w):
    """A slippery ice sheet on the ground surface at height y, from tile x, w wide."""
    L.e("ice", x, y, w=w)

def plug(L, x, y, w=2, h=2):
    """An ice block (stomp on top to smash it): carves the tiles and places the block."""
    L.fill(x, x + w - 1, y, y + h - 1, '.')
    L.e("iceBlock", x, y, w=w, h=h)

def top_up7(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)])

# ---------------------------------------------------------------- 7-1 Slippery Slopes
L = W7("w7-l1", "Slippery Slopes", "ice", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: an ice sheet (feel the slide), a small gap at its end
ice(L, 16, 3, 16); L.gem_row(17, 30, 4.2, 2.5)             # 6
L.gap(33, 37); L.gem_arc(31, 39, 4.2, 3, 4)                # 4
# the first ice plug: stand on the block in the floor, stomp, drop into the tunnel
L.ground(42, 74, 9)                                        # a snowy plateau...
L.fill(40, 41, 3, 5, '#')                                  # a step up
L.gem_row(43, 47, 9.8, 1)                                  # 5
L.fill(48, 74, 3, 5, '.')                                  # ...with a tunnel inside (rows 3-5)
plug(L, 48, 6, 2, 3)                                       # the plug: a shaft from the plateau down to the tunnel
L.fill(72, 74, 9, 22, '#'); thorny(L, 72, 9, 22)           # a tall thorny cliff: no way over, only through
L.gem_row(50, 70, 4.2, 2)                                  # 11
L.e("checkpoint", 52, 3)
L.ground(75, 110, 3)
L.e("rainbowGate", 96, 3)                                  # bubbles at 88-92
L.gem_row(76, 86, 4.2, 2)                                  # 6
# Develop: a long ice slope with brambles at the end: slow down early!
ice(L, 112, 3, 22); L.ground(112, 140, 3)
L.fill(136, 137, 3, 3, 'x')
L.gem_row(113, 131, 4.2, 3); L.gem_arc(133, 140, 4.2, 3, 4)   # 7 + 4
L.e("goldenApple", 136.5, 8.5, index=0)
L.e("checkpoint", 144, 3)
L.e("rainbowGate", 162, 3)                                 # bubbles at 154-158
# Twist: stomp down through a stack of two ice plugs to a hidden room with the moon shard
L.ground(166, 196, 10)
L.fill(166, 167, 3, 9, '#'); climb(L, 166, 4, 9)             # 3: kick up
L.fill(168, 194, 3, 6, '.')                                # a lower room
plug(L, 168, 7, 2, 3)
L.e("moonShard", 182, 3.6)
L.gem_row(171, 193, 4.2, 2)                                # 12
L.fill(195, 196, 3, 9, '#')
L.fill(193, 194, 7, 9, '.')                                # an open shaft on the far side: kick back up
L.e("goldenApple", 182, 13.5, index=1)
L.gem_row(197, 205, 11.8, 2)                               # 5
L.ground(197, 206, 10)
L.gap(207, 222); glide(L, 207, 10.5, 4, step=3.8)          # 4
L.ground(223, 250, 3)
L.e("checkpoint", 226, 3)
L.e("rainbowGate", 248, 3)                                 # bubbles at 240-244
# Victory lap: an ice sheet into a spring, a glide to the finish
ice(L, 252, 3, 12); L.e("spring", 265, 3)
L.gap(267, 278); glide(L, 266, 12, 3, step=3.8)            # 3
L.e("goldenApple", 265.5, 16, index=2)
L.ground(279, 288, 3)
L.e("goal", 284, 3)
top_up7(L, [(x + 0.5, 4.2) for x in range(227, 239, 2)] + [(x + 0.5, 4.2) for x in range(145, 153)] + [(x + 0.5, 4.2) for x in range(280, 283)])
L.save()

def stomp_tunnel(L, x0, x1, T=9):
    """A snowy plateau x0..x1 (top T) with a thorny cliff at its right end. The
    only way on is down: an ice plug at x0+6 drops you into a tunnel (rows 3-5)
    that runs under the cliff. A step at x0-2 helps you up. Gems: 11."""
    L.fill(x0 - 2, x0 - 1, 3, T - 4, '#')
    L.ground(x0, x1, T)
    L.fill(x1 - 2, x1, T, T + 13, '#'); thorny(L, x1 - 2, T, T + 13)
    L.fill(x0 + 6, x1, 3, 5, '.')
    plug(L, x0 + 6, 6, 2, T - 6)
    L.gem_row(x0 + 1, x0 + 5, T + 0.8, 1)                  # 5
    L.gem_row(x0 + 9, x1 - 2, 4.2, (x1 - x0 - 11) / 5)    # 6

# ---------------------------------------------------------------- 7-2 Frozen Lake
L = W7("w7-l2", "Frozen Lake", "ice", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: ice islands over icy water (a gap): slide, then jump from the edge
ice(L, 15, 3, 10); L.gap(26, 30); ice(L, 31, 3, 8); L.gap(40, 44); ice(L, 45, 3, 8)
L.gem_arc(24, 32, 4.2, 3, 4); L.gem_arc(38, 46, 4.2, 3, 4) # 8
L.e("checkpoint", 56, 3)
L.e("rainbowGate", 72, 3)                                  # bubbles at 64-68
L.gem_row(57, 62, 4.2, 1.25)                               # 5
# Develop: a stomp tunnel
stomp_tunnel(L, 78, 108)                                   # 11
L.ground(109, 140, 3)
L.e("checkpoint", 112, 3); L.e("puffball", 126, 3)
L.e("rainbowGate", 138, 3)                                 # bubbles at 130-134
# Twist: a long ice sheet with three small gaps: keep your speed and hop
L.ground(142, 200, 3); ice(L, 142, 3, 58)
for x in (152, 166, 180):
    L.gap(x, x + 2); L.gem_arc(x - 3, x + 5, 4.2, 3, 4)    # 12
L.e("goldenApple", 167, 8, index=0)
L.ground(186, 191, 9); L.fill(186, 186, 3, 5, '*'); L.fill(187, 190, 3, 5, '.'); L.e("moonShard", 189, 3.6)
climb(L, 186, 5, 8)                                        # 2
L.e("checkpoint", 204, 3)
L.e("rainbowGate", 222, 3)                                 # bubbles at 214-218
L.gem_row(205, 212, 4.2, 2)                                # 4
# Victory lap: ice to a spring, kick up, glide
ice(L, 226, 3, 10); L.e("spring", 237, 3)
L.ground(242, 247, 14); climb(L, 242, 8, 13)               # 3
L.e("goldenApple", 244.5, 18, index=1)
L.gap(248, 270); glide(L, 248, 14.5, 6, step=3.8)          # 6
L.e("goldenApple", 260, 16, index=2)
L.ground(271, 288, 3)
L.e("goal", 282, 3)
top_up7(L, [(x + 0.5, 4.2) for x in range(113, 125, 2)] + [(x + 0.5, 4.2) for x in range(272, 281)] + [(x + 0.5, 4.2) for x in range(192, 203)])
L.save()

# ---------------------------------------------------------------- 7-3 Snowball Slide
L = W7("w7-l3", "Snowball Slide", "ice", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: snowballs (puffballs) on ice: jump them, or stomp on them
ice(L, 15, 3, 30); L.e("puffball", 28, 3); L.e("puffball", 40, 3)
L.gem_arc(24, 32, 4.2, 3, 4); L.gem_arc(36, 44, 4.2, 3, 4) # 8
L.e("checkpoint", 50, 3)
L.e("rainbowGate", 66, 3)                                  # bubbles at 58-62
L.gem_row(51, 56, 4.2, 1.25)                               # 5
# Develop: ice steps up a hill
for i, x in enumerate((70, 77, 84)):
    L.ground(x, x + 6, 5 + 2 * i); ice(L, x, 5 + 2 * i, 7); L.gem_row(x + 1, x + 5, 5.8 + 2 * i, 1)   # 5 each = 15
L.ground(91, 100, 11)
L.gap(101, 116); glide(L, 101, 11.5, 4, step=3.8)          # 4
L.e("goldenApple", 87, 15, index=0)
L.ground(117, 150, 3)
L.e("checkpoint", 120, 3)
L.e("rainbowGate", 146, 3)                                 # bubbles at 138-142
# Twist: a stomp tunnel with snowballs inside
stomp_tunnel(L, 154, 186)                                  # 11
L.e("puffball", 176, 3)
L.ground(187, 240, 3)
L.e("checkpoint", 190, 3)
L.ground(204, 209, 9); L.fill(204, 204, 3, 5, '*'); L.fill(205, 208, 3, 5, '.'); L.e("moonShard", 207, 3.6)
climb(L, 204, 5, 8)                                        # 2
L.e("goldenApple", 206.5, 13, index=1)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(212, 224, 4.2, 2)                                # 7
# Victory lap: a long ice run with snowballs, a spring and a glide
ice(L, 240, 3, 14); L.e("puffball", 248, 3); L.e("spring", 255, 3)
L.gap(258, 272); glide(L, 256, 12, 4, step=3.8)            # 4
L.e("goldenApple", 255.5, 16, index=2)
L.ground(273, 288, 3)
L.e("goal", 282, 3)
top_up7(L, [(x + 0.5, 4.2) for x in range(121, 135, 2)] + [(x + 0.5, 4.2) for x in range(274, 281)] + [(x + 0.5, 4.2) for x in range(191, 203)])
L.save()

# ---------------------------------------------------------------- 7-4 Avalanche Pass
L = W7("w7-l4", "Avalanche Pass", "stomp", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: an ice-block wall: climb the step, stomp the top block, then the next
L.fill(16, 17, 3, 5, '#')
L.e("iceBlock", 20, 3, w=2, h=4)                           # a tall ice block in the way...
L.ground(18, 19, 7)                                        # ...with a ledge beside it to stomp from
L.gem_row(18, 21, 7.8, 1)                                  # 4
L.gem_row(22, 34, 4.2, 2)                                  # 7
L.e("checkpoint", 38, 3)
L.e("rainbowGate", 54, 3)                                  # bubbles at 46-50
# Develop: two stomp tunnels in a row
stomp_tunnel(L, 60, 90)                                    # 11
L.ground(91, 96, 3)
stomp_tunnel(L, 100, 128)                                  # 11
L.ground(129, 160, 3)
L.e("checkpoint", 132, 3)
L.e("rainbowGate", 156, 3)                                 # bubbles at 148-152
L.e("goldenApple", 95, 7, index=0)
# Twist: crumbly snow steps over a pit, then ice
L.gap(162, 190); L.fill(162, 190, 0, 0, '~')
for i, x in enumerate((164, 171, 178)):
    L.fill(x, x + 2, 4 + i, 4 + i, 'c'); L.gem_row(x, x + 2, 5.8 + i, 1)   # 9
L.ground(185, 230, 3); ice(L, 191, 3, 20)
L.e("goldenApple", 178, 11, index=1)
L.ground(214, 219, 9); L.fill(214, 214, 3, 5, '*'); L.fill(215, 218, 3, 5, '.'); L.e("moonShard", 217, 3.6)
climb(L, 214, 5, 8)                                        # 2
L.e("checkpoint", 222, 3)
L.e("rainbowGate", 240, 3)                                 # bubbles at 232-236
L.ground(230, 250, 3)
# Victory lap: a spring, kick, glide
L.e("spring", 245, 3)
L.gap(250, 272); glide(L, 248, 13, 6, step=3.8)            # 6
L.e("goldenApple", 247, 17, index=2)
L.ground(273, 288, 3)
L.e("goal", 282, 3)
top_up7(L, [(x + 0.5, 4.2) for x in range(133, 147, 2)] + [(x + 0.5, 4.2) for x in range(274, 281)] + [(x + 0.5, 4.2) for x in range(192, 212, 2)] + [(x + 0.5, 4.2) for x in range(223, 231)])
L.save()

# ---------------------------------------------------------------- 7-5 Glacier Cave
L = W7("w7-l5", "Glacier Cave", "dark", 290)
L.extra = {"dark": True}
L.fill(0, L.W - 1, 16, L.H - 1, '#')
def lamp7(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
for x in (8, 24, 44, 64): lamp7(x)
# Introduce: an ice floor in the dark, a gap
ice(L, 15, 3, 14); L.gap(30, 33); L.gem_arc(27, 36, 4.2, 3, 4)   # 4
L.e("checkpoint", 40, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(41, 48, 4.2, 2)                                  # 4
# Develop: an ice plug in the floor drops you to a lower cave (the floor here is raised)
L.ground(62, 100, 7)
L.fill(60, 61, 3, 4, '#')
L.fill(66, 100, 3, 4, '.')                                 # a low cave under the floor
plug(L, 66, 5, 2, 2)
L.fill(98, 100, 7, 15, '#')                                # a wall down to the ceiling
L.gem_row(63, 65, 7.8, 1); L.gem_row(69, 96, 3.6, 3)       # 3 + 10
L.ground(101, 140, 3)
L.e("checkpoint", 104, 3); lamp7(110); lamp7(130)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
# Twist: crystal doors on ice
L.ground(142, 200, 3); ice(L, 142, 3, 56)
for x in (154, 168, 182):
    L.fill(x, x, 3, 15, '*'); L.gem_arc(x - 3, x + 3, 4.2, 3, 3)   # 9
L.e("goldenApple", 168, 9, index=0)
for x in (150, 164, 178, 194): lamp7(x)
L.e("checkpoint", 204, 3)
L.fill(210, 219, 3, 8, '#'); L.fill(211, 218, 3, 6, '.'); L.fill(210, 210, 3, 6, '*'); L.fill(219, 219, 3, 6, '*'); L.e("moonShard", 215, 3.6)   # a treasure room (crystal doors both sides)
L.gem_row(211, 218, 9.8, 1.5)                              # 6
L.e("goldenApple", 214.5, 12.5, index=1)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
# Victory lap: up a stair to the finish
for i, x in enumerate((240, 246, 252)):
    L.ground(x, x + 5, 5 + 2 * i); L.gem_row(x + 1, x + 4, 5.8 + 2 * i, 1.5)   # 9
L.ground(258, 288, 11)
L.e("goldenApple", 262, 14.5, index=2)
lamp7(262, 11); lamp7(274, 11)
L.e("goal", 280, 11)
top_up7(L, [(x + 0.5, 11.8) for x in range(259, 278, 2)] + [(x + 0.5, 4.2) for x in range(105, 127, 2)] + [(x + 0.5, 4.2) for x in range(220, 227)] + [(x + 0.5, 4.2) for x in range(186, 200, 2)])
L.save()


# ---------------------------------------------------------------- 7-6 Snowflake Flight (sky, like 6-6)
L = W7("w7-sky", "Snowflake Flight", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft snow below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar7(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # an ice pillar
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 9.5), (97, 10.5), (110, 9), (123, 10), (136, 9.5), (149, 10)):
    pillar7(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the ice arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 7-7 Jingle Run
L = W7("w7-l6", "Jingle Run", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "frost"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop7(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop7(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop7(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop7(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()


# ---------------------------------------------------------------- 7-8 Grumblefrost
# A snow cave: Grumblefrost charges wall to wall; each bonk shakes icicles loose.
L = Level("w7-boss", "Grumblefrost", "boss", 36, H=20, world=7, theme="frost")
L.want = 40
C = 14
L.fill(0, L.W - 1, C, L.H - 1, '#')
L.extra = {"noGates": True, "boss": "yeti"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 27, 3, kind="yeti", x0=7, x1=35, ceil=C)
L.fill(10, 12, 7, 7, '='); L.fill(29, 31, 7, 7, '=')
ice(L, 7, 3, 28)
L.gem_arc(8, 16, 4, 4, 8); L.gem_arc(17, 25, 4, 4, 8); L.gem_arc(26, 34, 4, 4, 8)   # 24
L.gem_row(10, 12, 8.2, 1); L.gem_row(29, 31, 8.2, 1)       # 6
L.gem_row(17, 26, 10.5, 1)                                 # 10
L.e("goldenApple", 11, 11, index=0); L.e("goldenApple", 30, 11, index=1); L.e("goldenApple", 21.5, 12, index=2)
L.e("goal", 21, 3, locked=True)
L.save()


# ================================================================ WORLD 8
# Bubble Lagoon. New move: swimming. In water every Jump press is a stroke up
# (as many as you like); you sink slowly; a stroke at the surface leaps you out
# onto the bank. Big bubbles rise from the sea floor: touch one to ride it up,
# press Jump to hop off. The friend to free here: Coral.
# The land here is higher (top 7), so pools can be 5 deep.

def W8(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=8, theme="lagoon", **k)

def pool(L, x0, x1, top=7, floor=2):
    """A pool of water from x0 to x1: the surface is level with the ground (top)."""
    L.fill(x0, x1, floor, top - 1, '.')
    L.e("water", x0, floor, w=x1 - x0 + 1, h=top - floor)

def bubble(L, x, y, top, speed=2, phase=0):
    L.e("bubble", x, y, top=top, speed=speed, phase=phase)

def top_up8(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 8.2) for x in range(2, 4)] + [(x + 0.25, 9.4) for x in range(5, 14)] + [(x + 0.75, 10.6) for x in range(5, 14)])

# ---------------------------------------------------------------- 8-1 Splash Cove
L = W8("w8-l1", "Splash Cove", "swim", 290)
L.ground(1, 288, 7)
L.e("spawn", 3, 7); L.e("checkpoint", 3, 7)
L.gem_row(5, 13, 8.2, 2)                                   # 5
# Introduce: a pool. Jump in, tap to swim, leap out at the far side
pool(L, 16, 30); L.gem_row(18, 28, 4, 2.5)                 # 5
pool(L, 36, 54); L.gem_arc(38, 52, 3.5, 2.5, 6)            # 6 (a dip to the bottom)
L.fill(44, 46, 2, 4, '#')                                  # a rock on the pool floor
L.e("goldenApple", 45, 3 + 2.6, index=0)
L.e("checkpoint", 58, 7)
L.e("rainbowGate", 74, 7)                                  # bubbles at 66-70
L.gem_row(59, 64, 8.2, 1.25)                               # 5
# Develop: a bubble ride up a high cliff
pool(L, 78, 83)
for ph in (0, 0.33, 0.66): bubble(L, 83, 2.5, 17, speed=2.2, phase=ph)   # bubbles rise right by the cliff
L.gem_col(83, 10, 13)                                      # 4
L.ground(84, 104, 15); L.fill(84, 104, 7, 14, '#')
L.gem_row(86, 102, 16.2, 2)                                # 9
L.e("moonShard", 100, 16.6)
L.ground(105, 140, 7)
L.gem_arc(103, 110, 16, 2, 4)                              # 4
L.e("checkpoint", 112, 7)
L.e("rainbowGate", 138, 7)                                 # bubbles at 130-134
# Twist: swim under a rock wall
pool(L, 144, 170)
L.fill(152, 160, 5, 22, '#')                               # the wall: swim under it (rows 2-4)
L.gem_row(146, 150, 4, 1); L.gem_row(152, 160, 3.4, 2); L.gem_row(162, 168, 4, 1.5)   # 5 + 5 + 5
L.e("goldenApple", 156, 2.6 + 0.9, index=1)
L.e("checkpoint", 174, 7)
# a pit with bubbles rising out of it: ride one, hop off to the far side
L.gap(182, 196)
for ph in (0, 0.33, 0.66): bubble(L, 189, 0.5, 12, speed=2.4, phase=ph)
L.gem_col(189, 8, 10)                                      # 3
glide(L, 190, 12, 2, step=3)                               # 2
L.ground(197, 240, 7)
L.e("checkpoint", 200, 7)
L.e("rainbowGate", 236, 7)                                 # bubbles at 228-232
L.gem_row(201, 224, 8.2, 2)                                # 12
# Victory lap: a long pool, a spring, a glide to the finish
pool(L, 242, 258); L.gem_row(244, 256, 4, 2)               # 7
L.e("spring", 261, 7)
L.gap(264, 274); glide(L, 262, 16, 4, step=3.6)            # 4
L.e("goldenApple", 261.5, 20, index=2)
L.ground(275, 288, 7)
L.e("goal", 282, 7)
top_up8(L, [(x + 0.5, 8.2) for x in range(276, 281)] + [(x + 0.5, 8.2) for x in range(113, 128, 2)])
L.save()

def bubble_col(L, x, y0, top, n=3, speed=2.4):
    """A column of n bubbles at tile x, rising from y0 to top, evenly spaced in time."""
    for i in range(n): bubble(L, x, y0, top, speed=speed, phase=i / n)

# ---------------------------------------------------------------- 8-2 Bubble Bay
L = W8("w8-l2", "Bubble Bay", "bubble", 290)
L.ground(1, 288, 7)
L.e("spawn", 3, 7); L.e("checkpoint", 3, 7)
L.gem_row(5, 13, 8.2, 2)                                   # 5
# Introduce: a pit with a bubble column in the middle: ride, hop off
L.gap(20, 32); bubble_col(L, 26, 0.5, 12)
L.gem_col(26, 8, 11)                                       # 4
glide(L, 27, 13, 2, step=3)                                # 2
# a pool whose bubbles rise out of the water to a high ledge
pool(L, 40, 55); bubble_col(L, 54, 2.5, 15, speed=2.2)
L.gem_row(42, 52, 4, 2.5)                                  # 5
L.ground(56, 66, 14); L.fill(56, 66, 7, 13, '#'); L.gem_row(57, 65, 15.2, 2)   # 5
L.e("goldenApple", 61, 18.5, index=0)
L.e("checkpoint", 72, 7)
L.e("rainbowGate", 90, 7)                                  # bubbles at 82-86
L.gem_row(73, 80, 8.2, 2)                                  # 4
# Develop: a long pit: bubble, stone pillar, bubble, pillar, bubble
L.gap(96, 140)
for x in (101, 117, 133): bubble_col(L, x, 0.5, 13); L.gem_col(x, 9, 12)   # 12
for x in (108, 124): L.fill(x, x + 2, 0, 8, '#'); L.gem_row(x, x + 2, 9.8, 1)   # 6
L.e("moonShard", 125, 15.5)
L.e("checkpoint", 144, 7)
L.e("rainbowGate", 162, 7)                                 # bubbles at 154-162
# Twist: bubbles rising through a deep pool with a ceiling of brambles: hop off before the top!
pool(L, 168, 190); bubble_col(L, 176, 2.5, 18, speed=2); bubble_col(L, 186, 2.5, 18, speed=2)
L.fill(170, 189, 21, 21, 'x')                              # brambles overhead
L.ground(191, 200, 15); L.fill(191, 200, 7, 14, '#')
L.gem_col(176, 9, 14); L.gem_col(186, 9, 14)               # 12
L.e("goldenApple", 181, 16, index=1)
L.ground(201, 240, 7)
L.gem_arc(199, 206, 15.5, 2, 4)                            # 4
L.e("checkpoint", 210, 7)
L.e("rainbowGate", 236, 7)                                 # bubbles at 228-232
L.gem_row(211, 224, 8.2, 2)                                # 7
# Victory lap: one more bubble pit, then the finish
L.gap(246, 262); bubble_col(L, 254, 0.5, 13)
L.gem_col(254, 8, 12)                                      # 5
glide(L, 255, 14, 2, step=3)                               # 2
L.e("goldenApple", 254, 17, index=2)
L.ground(263, 288, 7)
L.e("goal", 282, 7)
top_up8(L, [(x + 0.5, 8.2) for x in range(264, 280, 2)] + [(x + 0.5, 8.2) for x in range(145, 152)])
L.save()

# ---------------------------------------------------------------- 8-3 Coral Caves
L = W8("w8-l3", "Coral Caves", "swim", 290)
L.ground(1, 288, 7)
L.e("spawn", 3, 7); L.e("checkpoint", 3, 7)
L.gem_row(5, 13, 8.2, 2)                                   # 5
# Introduce: a long swim with coral (brambles) on the floor: stay up!
pool(L, 16, 46); L.fill(22, 40, 2, 2, 'x')
L.gem_row(18, 44, 5, 2)                                    # 14
L.e("checkpoint", 50, 7)
L.e("rainbowGate", 68, 7)                                  # bubbles at 60-64
L.gem_row(51, 56, 8.2, 1.25)                               # 5
# Develop: an underwater zig-zag: rock walls from above and below
pool(L, 74, 120)
for i, x in enumerate(range(80, 116, 8)):
    if i % 2 == 0: L.fill(x, x + 1, 2, 4, '#')            # a rock from the floor: swim over
    else: L.fill(x, x + 1, 5, 18, '#')                     # a wall from above: swim under
    L.gem_row(x - 2, x + 3, 5.5 if i % 2 == 0 else 3, 1.5)  # 4 each = 20
L.fill(74, 120, 19, 19, '#')                               # a ceiling over the cave
L.e("goldenApple", 100, 3, index=0)
L.e("checkpoint", 124, 7)
L.e("rainbowGate", 142, 7)                                 # bubbles at 134-138
# Twist: a hidden grotto under the floor, reached by swimming down a shaft
pool(L, 148, 150, floor=2)
L.fill(151, 168, 2, 4, '.'); L.e("water", 151, 2, w=18, h=3)   # a flooded tunnel to the right
L.e("moonShard", 165, 2.6)
L.gem_row(152, 167, 3, 2)                                  # 8
L.e("goldenApple", 166, 4.2, index=1)
L.e("checkpoint", 172, 7)
# bubbles out of a pit up to a high reef
L.gap(178, 186); bubble_col(L, 182, 0.5, 15)
L.ground(187, 200, 14); L.fill(187, 200, 7, 13, '#')
L.gem_col(182, 9, 13); L.gem_row(188, 199, 15.2, 2)       # 5 + 6
L.ground(201, 240, 7)
L.e("checkpoint", 204, 7)
L.e("rainbowGate", 236, 7)                                 # bubbles at 228-232
L.gem_row(205, 224, 8.2, 2)                                # 10
# Victory lap: a pool, a spring and a glide
pool(L, 242, 256); L.gem_row(244, 254, 4, 2)               # 6
L.e("spring", 259, 7)
L.gap(262, 274); glide(L, 260, 16, 4, step=3.6)            # 4
L.e("goldenApple", 259.5, 20, index=2)
L.ground(275, 288, 7)
L.e("goal", 282, 7)
top_up8(L, [(x + 0.5, 8.2) for x in range(276, 281)])
L.save()


# ---------------------------------------------------------------- 8-6 Seagull Sky (sky, like 6-6)
L = W8("w8-sky", "Seagull Sky", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft foam below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar8(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a sea stack
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 10), (97, 9), (110, 10), (123, 9.5), (136, 10.5), (149, 9)):
    pillar8(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the rock arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 8-7 Steel Drum Beat
L = W8("w8-l6", "Steel Drum Beat", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "lagoon"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop8(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop8(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop8(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop8(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()



# ---------------------------------------------------------------- 8-4 Jellyfish Reef
L = W8("w8-l4", "Jellyfish Reef", "jelly", 290)
L.ground(1, 288, 7)
L.e("spawn", 3, 7); L.e("checkpoint", 3, 7)
L.gem_row(5, 13, 8.2, 2)                                   # 5
# Introduce: jellyfish bob near the surface of a deep pool: swim low to pass
pool(L, 16, 44, floor=1)                                   # deeper: swim low, under the jellyfish
for i, x in enumerate((26, 36)): L.e("bee", x, 5.8, range=0.9, axis="y", speed=1.2, phase=i * 1.5)
L.gem_row(18, 42, 2, 2.5)                                  # 10
L.e("checkpoint", 48, 7)
L.e("rainbowGate", 66, 7)                                  # bubbles at 58-62
L.gem_row(49, 54, 8.2, 1.25)                               # 5
# Develop: jellyfish over a bubble pit
L.gap(72, 100); bubble_col(L, 78, 0.5, 13); bubble_col(L, 92, 0.5, 13)
L.e("bee", 85, 13, range=2, axis="y", speed=1.4)
L.gem_col(78, 9, 12); L.gem_col(92, 9, 12)                 # 8
L.e("goldenApple", 85, 17.5, index=0)
L.e("checkpoint", 104, 7)
L.e("rainbowGate", 122, 7)                                 # bubbles at 114-118
# Twist: a deep reef with jellyfish drifting side to side; a hidden cave at the bottom
pool(L, 128, 170, floor=1)
L.fill(136, 138, 1, 3, '#'); L.fill(150, 152, 1, 3, '#')   # coral rocks
for i, y in enumerate((2.1, 6.3)): L.e("bee", 144 + i * 12, y, range=4, axis="x", speed=1.3, phase=i * 2)   # one on the floor, one at the top: swim through the middle
L.gem_row(130, 168, 5.5, 3)                                # 13
L.fill(160, 168, 1, 1, '.'); L.e("moonShard", 164, 1.6)
L.e("goldenApple", 145, 2.2, index=1)
L.e("checkpoint", 174, 7)
# a stair of floating reef ledges with jellyfish between
for i, x in enumerate((180, 188, 196)):
    L.ground(x, x + 4, 9 + 2 * i); L.fill(x, x + 4, 7, 8 + 2 * i, '#'); L.gem_row(x, x + 4, 9.8 + 2 * i, 1)   # 15
L.e("bee", 186, 7.5, range=2, axis="x", speed=1.2)                # a jellyfish drifting along the sand under the ledges
L.ground(201, 240, 7)
L.gem_arc(199, 206, 13.5, 2, 4)                            # 4
L.e("checkpoint", 210, 7)
L.e("rainbowGate", 236, 7)                                 # bubbles at 228-232
L.gem_row(211, 224, 8.2, 2)                                # 7
# Victory lap: a pool, a spring, a glide
pool(L, 242, 256); L.gem_row(244, 254, 4, 2)               # 6
L.e("spring", 259, 7)
L.gap(262, 274); glide(L, 260, 16, 4, step=3.6)            # 4
L.e("goldenApple", 259.5, 20, index=2)
L.ground(275, 288, 7)
L.e("goal", 282, 7)
top_up8(L, [(x + 0.5, 8.2) for x in range(276, 281)] + [(x + 0.5, 8.2) for x in range(105, 113)])
L.save()

# ---------------------------------------------------------------- 8-5 Sunken Ship
L = W8("w8-l5", "Sunken Ship", "dark", 290)
L.extra = {"dark": True}
L.ground(1, 288, 7)
L.fill(0, L.W - 1, 20, L.H - 1, '#')                       # a deck overhead: inside the ship
def lamp8(x, y=7): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 7); L.e("checkpoint", 3, 7)
for x in (8, 26, 46, 64): lamp8(x)
L.gem_row(5, 13, 8.2, 2)                                   # 5
# Introduce: a flooded hold
pool(L, 16, 40); L.gem_row(18, 38, 4, 2.5)                 # 9
L.fill(26, 28, 2, 4, '#')
L.e("checkpoint", 44, 7)
L.e("rainbowGate", 62, 7)                                  # bubbles at 54-58
L.gem_row(45, 50, 8.2, 1.25)                               # 5
# Develop: a cabin wall: swim under it through the flooded hold
pool(L, 68, 100)
L.fill(80, 86, 5, 19, '#')
L.gem_row(70, 78, 4, 2); L.gem_row(80, 86, 3.2, 2); L.gem_row(88, 98, 4, 2)   # 5 + 4 + 6
for x in (72, 92): lamp8(x, 2)
L.e("goldenApple", 83, 2.6 + 0.9, index=0)
L.e("checkpoint", 104, 7); lamp8(110); lamp8(130)
L.e("rainbowGate", 136, 7)                                 # bubbles at 128-132
# Twist: crystal doors and a treasure room
for x in (146, 160): L.fill(x, x, 7, 19, '*'); L.gem_arc(x - 3, x + 3, 8.2, 3, 3)   # 6
L.fill(170, 180, 7, 12, '#'); L.fill(171, 179, 7, 10, '.'); L.fill(170, 170, 7, 10, '*'); L.fill(180, 180, 7, 10, '*')
L.e("moonShard", 175, 7.6); L.gem_row(171, 179, 13.8, 1.5)   # 6
L.e("goldenApple", 175, 16.5, index=1)
for x in (150, 166, 184): lamp8(x)
L.e("checkpoint", 188, 7)
# bubbles up through the hatch to the deck... and out!
pool(L, 196, 204); bubble_col(L, 203, 2.5, 18, speed=2.2)
L.fill(205, 230, 7, 14, '#'); L.ground(205, 230, 15)
L.gem_col(203, 9, 14); L.gem_row(206, 228, 16.2, 2)        # 6 + 12
lamp8(214, 15); lamp8(226, 15)
L.ground(231, 288, 7)
L.e("rainbowGate", 250, 7)                                 # bubbles at 242-246
L.e("goldenApple", 262, 10.5, index=2)
lamp8(256); lamp8(272)
L.e("goal", 280, 7)
top_up8(L, [(x + 0.5, 8.2) for x in range(232, 241)] + [(x + 0.5, 8.2) for x in range(252, 278, 2)] + [(x + 0.5, 8.2) for x in range(105, 127, 2)])
L.save()

# ---------------------------------------------------------------- 8-8 Captain Pinch
L = W8("w8-boss", "Captain Pinch", "boss", 40, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "crab"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="crab", x0=7, x1=39)
L.fill(11, 14, 8, 8, '='); L.fill(32, 35, 8, 8, '=')      # two driftwood ledges
L.gem_arc(8, 17, 4, 4, 8); L.gem_arc(18, 27, 4, 4, 8); L.gem_arc(28, 37, 4, 4, 8)   # 24
L.gem_row(11, 14, 9.2, 1); L.gem_row(32, 35, 9.2, 1)       # 8
L.gem_row(19, 26, 12, 1)                                   # 8
L.e("goldenApple", 12.5, 12, index=0); L.e("goldenApple", 33.5, 12, index=1); L.e("goldenApple", 22.5, 14, index=2)
L.e("goal", 22, 3, locked=True)
L.save()


# ================================================================ WORLD 9
# Tinker Gardens. New: gear wheels (platforms that ride round a big turning
# gear), floor switches that swap red and blue blocks (red solid at the start; a blue switch makes blue solid and red open, a red switch the other way),
# and moving brass plates. The friend to free here: Cogsworth.

def W9(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=9, theme="tinker", **k)

def wheel(L, cx, cy, R=3.5, n=3, period=8, w=3, d=1):
    """A gear wheel at (cx, cy) with n plates riding round it (radius R)."""
    for i in range(n): L.e("mover", cx, cy, w=w, axis="circle", range=R, period=period, phase=i / n, dir=d)

def sw(L, x, y=3, c="blue"):
    """A floor switch: stepping on it makes the blocks of its colour (c) solid, the others open."""
    L.e("switch", x, y, color=c)
def red(L, x, y, w=1, h=1):
    L.fill(x, x + w - 1, y, y + h - 1, '.'); L.e("swBlock", x, y, w=w, h=h, color="red")
def blue(L, x, y, w=1, h=1):
    L.fill(x, x + w - 1, y, y + h - 1, '.'); L.e("swBlock", x, y, w=w, h=h, color="blue")

def top_up9(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)])

# ---------------------------------------------------------------- 9-1 Cogwheel Path
L = W9("w9-l1", "Cogwheel Path", "gear", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a gear wheel over a pit: hop on a plate, ride, hop off
L.gap(18, 29); wheel(L, 23.5, 5, R=4, n=4)
L.gem_ring(23.5, 6, 4, 8)                                  # 8
# Introduce switches: a red wall, a switch in front of it. Step on it!
sw(L, 42); red(L, 48, 3, 1, 6); L.fill(48, 48, 9, 20, '#')
L.gem_row(43, 47, 4.2, 1)                                  # 5
L.e("checkpoint", 54, 3)
L.e("rainbowGate", 72, 3)                                  # bubbles at 64-68
L.gem_row(55, 62, 4.2, 2)                                  # 4
# Develop: the switch also turned the blue blocks on: a blue bridge over a pit
L.gap(84, 98); blue(L, 84, 2, 15, 1)
L.gem_row(85, 97, 3.8, 2)                                  # 7
red(L, 100, 3, 1, 5); L.fill(100, 100, 8, 20, '#')         # (red is off now, so this wall is open)
L.e("goldenApple", 91, 8, index=0)
L.e("checkpoint", 104, 3)
# a second switch turns red back on: red steps up to a high ledge
sw(L, 110, c="red")
for i in range(4): red(L, 114 + i * 3, 4 + i * 2, 2, 1); L.gem_row(114 + i * 3, 115 + i * 3, 5.8 + i * 2, 1)   # 8
L.ground(126, 136, 11); L.gem_row(127, 135, 11.8, 2)      # 5
L.e("moonShard", 135, 12.6)
L.ground(137, 160, 3)
L.e("checkpoint", 140, 3)
L.e("rainbowGate", 156, 3)                                 # bubbles at 148-152
# Twist: two gear wheels in a row over a long pit
L.gap(164, 187); wheel(L, 169.5, 5, R=4, n=4); wheel(L, 181.5, 5, R=4, n=4, d=-1)
L.gem_ring(169.5, 6, 4, 8); L.gem_ring(181.5, 6, 4, 8)     # 16
L.e("goldenApple", 175.5, 12, index=1)
L.ground(188, 240, 3)
L.e("checkpoint", 204, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(205, 224, 4.2, 2)                                # 10
# Victory lap: a moving plate over a pit, a spring, a glide
L.gap(244, 258); L.e("mover", 244, 3, w=3, axis="x", range=11, period=4.5)
L.gem_row(246, 256, 4.6, 2)                                # 6
L.e("spring", 261, 3)
L.gap(263, 274); glide(L, 262, 12, 4, step=3.6)            # 4
L.e("goldenApple", 261.5, 16, index=2)
L.ground(275, 288, 3)
L.e("goal", 282, 3)
top_up9(L, [(x + 0.5, 4.2) for x in range(276, 281)] + [(x + 0.5, 4.2) for x in range(141, 147)])
L.save()


# ---------------------------------------------------------------- 9-6 Kite Factory (sky, like 6-6)
L = W9("w9-sky", "Kite Factory", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft cushions below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar9(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a brass tower
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 9), (97, 10), (110, 9.5), (123, 10.5), (136, 9), (149, 10)):
    pillar9(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the brass arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 9-7 Tick-Tock Beat
L = W9("w9-l6", "Tick-Tock Beat", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "tinker"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop9(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop9(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop9(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop9(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()




# ---------------------------------------------------------------- 9-2 Switch Garden
L = W9("w9-l2", "Switch Garden", "switch", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a red wall and a blue pit-bridge: one switch swaps both
sw(L, 18); red(L, 24, 3, 1, 5); L.fill(24, 24, 8, 20, '#')
L.gap(28, 40); blue(L, 28, 2, 13, 1)
L.gem_row(19, 23, 4.2, 1); L.gem_row(29, 39, 3.8, 2.5)    # 5 + 5
# then a blue wall: the red switch turns blue off (and red on: a red bridge)
sw(L, 46, c="red"); blue(L, 52, 3, 1, 5); L.fill(52, 52, 8, 20, '#')
L.gap(56, 68); red(L, 56, 2, 13, 1)
L.gem_row(47, 51, 4.2, 1); L.gem_row(57, 67, 3.8, 2.5)    # 5 + 5
L.e("checkpoint", 72, 3)
L.e("rainbowGate", 90, 3)                                  # bubbles at 82-86
L.gem_row(73, 80, 4.2, 2)                                  # 4
# Develop: a switch on a high ledge; jump up, step on it, a blue stair appears
L.ground(96, 100, 7); L.fill(94, 95, 3, 4, '#')
sw(L, 98, 7)
for i in range(3): blue(L, 103 + i * 3, 8 + i * 2, 2, 1); L.gem_row(103 + i * 3, 104 + i * 3, 9.8 + i * 2, 1)   # 6
L.ground(112, 122, 14); L.fill(112, 122, 3, 13, '#')
L.gem_row(113, 121, 14.8, 2)                               # 5
L.e("goldenApple", 117, 18, index=0)
L.ground(123, 160, 3)
L.e("checkpoint", 126, 3)
L.e("rainbowGate", 156, 3)                                 # bubbles at 148-152
# Twist: back and forth: red switch, red bridge, blue switch, blue bridge, red switch, red bridge
sw(L, 162, c="red")
L.gap(166, 214)
red(L, 166, 2, 10, 1); L.ground(176, 178, 3); sw(L, 177)
blue(L, 179, 2, 10, 1); L.ground(189, 191, 3); sw(L, 190, c="red")
red(L, 192, 2, 10, 1); L.ground(202, 204, 3)
L.gap(205, 214); L.e("mover", 205, 3, w=3, axis="x", range=7, period=3.5)
L.gem_row(167, 175, 3.8, 2); L.gem_row(180, 188, 3.8, 2); L.gem_row(193, 201, 3.8, 2)   # 15
L.e("moonShard", 190.5, 7)
L.ground(215, 250, 3)
L.e("checkpoint", 218, 3)
L.e("rainbowGate", 246, 3)                                 # bubbles at 238-242
L.gem_row(219, 234, 4.2, 2)                                # 8
L.e("goldenApple", 177.5, 8, index=1)
# Victory lap: a wheel to the finish
L.gap(254, 266); wheel(L, 259.5, 5, R=4, n=4)
L.gem_ring(259.5, 6, 4, 8)                                 # 8
L.e("goldenApple", 260, 13, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up9(L, [(x + 0.5, 4.2) for x in range(268, 280, 2)] + [(x + 0.5, 4.2) for x in range(127, 147, 2)])
L.save()

# ---------------------------------------------------------------- 9-3 Gearworks
L = W9("w9-l3", "Gearworks", "gear", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a wheel up to a high ledge
L.ground(26, 40, 11); L.fill(26, 40, 3, 10, '#')
wheel(L, 21.5, 7, R=4, n=4)
L.gem_ring(21.5, 7, 4, 8)                                  # 8
L.gem_row(27, 39, 11.8, 2)                                 # 7
L.e("goldenApple", 33, 15, index=0)
L.ground(41, 60, 3)
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: up and down plates (brass lifts) over a deep pit
L.gap(64, 95)
for x in (64, 72, 80, 88): L.e("mover", x, 3, w=3, axis="y", range=5, period=4, pause=0.15)   # all together: hop across at the top
L.gem_row(65, 95, 9.5, 2)                                  # 16
L.ground(101, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
# Twist: a wheel, a switch island and its bridge, then a sliding plate
L.gap(144, 190); wheel(L, 149.5, 5, R=4, n=4)
L.ground(155, 162, 3); sw(L, 161)                          # a little island with a switch at its far end
blue(L, 163, 2, 10, 1)                                     # the switch turns this bridge on
L.ground(173, 175, 3)
L.e("mover", 176, 3, w=3, axis="x", range=11, period=4.5)   # a sliding plate to the far side
L.gem_row(161, 173, 3.8, 2)                                # 7
L.gem_ring(149.5, 6, 4, 8)                                 # 8
L.e("moonShard", 182, 7.5)
L.ground(191, 240, 3)
L.e("checkpoint", 194, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(195, 224, 4.2, 3)                                # 10
L.e("goldenApple", 165, 9, index=1)
# Victory lap: a sideways plate, a spring, a glide
L.gap(244, 258); L.e("mover", 244, 3, w=3, axis="x", range=11, period=4.5)
L.e("spring", 261, 3)
L.gap(263, 274); glide(L, 262, 12, 4, step=3.6)            # 4
L.e("goldenApple", 261.5, 16, index=2)
L.ground(275, 288, 3)
L.e("goal", 282, 3)
top_up9(L, [(x + 0.5, 4.2) for x in range(276, 281)] + [(x + 0.5, 4.2) for x in range(105, 127, 2)])
L.save()

# ---------------------------------------------------------------- 9-4 Clocktower Climb
L = W9("w9-l4", "Clocktower Climb", "climb", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a tower to wall-kick up, a switch on top opens the way down the far side
L.ground(18, 26, 13); climb(L, 18, 4, 12)                  # 5
sw(L, 24, 13)
L.ground(27, 40, 3)
red(L, 34, 3, 1, 6); L.fill(34, 34, 9, 20, '#')            # the red door
L.gem_row(27, 33, 4.2, 1.5)                                # 5
L.e("goldenApple", 21.5, 17, index=0)
L.e("checkpoint", 44, 3)
L.e("rainbowGate", 62, 3)                                  # bubbles at 54-58
L.gem_row(45, 52, 4.2, 2)                                  # 4
# Develop: brass lifts up a tall clock face
L.ground(70, 72, 3)
L.e("mover", 73, 3, w=3, axis="y", range=6, period=4)
L.ground(77, 80, 10)
L.e("mover", 81, 10, w=3, axis="y", range=6, period=4, phase=0.5)
L.ground(85, 96, 17); L.fill(85, 96, 3, 16, '#')
L.gem_col(74, 5, 9); L.gem_col(82, 12, 16); L.gem_row(86, 95, 17.8, 2)   # 5 + 5 + 5
L.e("moonShard", 95, 18.6)
L.gap(73, 76); L.gap(81, 84)
L.ground(97, 140, 3)
L.gem_arc(95, 102, 17.5, 2, 4)                             # 4
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
# Twist: a big wheel to climb on to a high gate, then down
L.ground(153, 163, 13); L.fill(153, 163, 3, 12, '#')
wheel(L, 145.5, 8, R=5, n=5, period=10)
L.gem_ring(145.5, 8, 5, 10)                                # 10
L.gem_row(154, 162, 13.8, 2)                               # 5
L.e("goldenApple", 158, 17, index=1)
L.ground(164, 240, 3)
L.e("checkpoint", 168, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(167, 224, 4.2, 4)                                # 15
# Victory lap: two sideways plates
L.gap(244, 270)
L.e("mover", 244, 3, w=3, axis="x", range=10, period=4); L.e("mover", 257, 4.5, w=3, axis="x", range=10, period=4, phase=0.5)
L.gem_row(246, 268, 6, 3)                                  # 8
L.e("goldenApple", 257, 10, index=2)
L.ground(271, 288, 3)
L.e("goal", 282, 3)
top_up9(L, [(x + 0.5, 4.2) for x in range(272, 281)] + [(x + 0.5, 4.2) for x in range(105, 127, 2)])
L.save()

# ---------------------------------------------------------------- 9-5 Midnight Workshop
L = W9("w9-l5", "Midnight Workshop", "dark", 290)
L.extra = {"dark": True}
L.fill(0, L.W - 1, 16, L.H - 1, '#')
def lamp9(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
for x in (8, 24, 44, 64): lamp9(x)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: switches in the dark
sw(L, 18); red(L, 24, 3, 1, 13); blue(L, 34, 3, 1, 13); sw(L, 30, c="red")
L.gem_row(19, 23, 4.2, 1); L.gem_row(25, 33, 4.2, 2)       # 5 + 5
L.e("checkpoint", 40, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(41, 48, 4.2, 2)                                  # 4
# Develop: a plate across a dark pit
L.gap(64, 80); L.e("mover", 64, 3, w=3, axis="x", range=13, period=5)
L.gem_row(66, 78, 4.6, 2)                                  # 7
L.ground(81, 140, 3)
L.e("checkpoint", 84, 3); lamp9(90); lamp9(110); lamp9(130)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
# Twist: crystal doors and a switch-locked treasure room
for x in (146, 160): L.fill(x, x, 3, 15, '*'); L.gem_arc(x - 3, x + 3, 4.2, 3, 3)   # 6
sw(L, 166)                                                  # (blue on: opens the red doors of the room)
L.fill(170, 180, 3, 8, '#'); L.fill(171, 179, 3, 6, '.'); red(L, 170, 3, 1, 4); red(L, 180, 3, 1, 4)
L.e("moonShard", 175, 3.6); L.gem_row(171, 179, 9.8, 1.5)   # 6
L.e("goldenApple", 175, 12.5, index=0)
for x in (150, 166, 184): lamp9(x)
L.ground(181, 200, 3)
L.e("checkpoint", 188, 3)
L.e("rainbowGate", 222, 3)                                 # bubbles at 214-218
L.gem_row(189, 210, 4.2, 2)                                # 11
L.e("goldenApple", 205, 8, index=1)
# Victory lap: a wheel up to the exit
L.ground(226, 229, 3)
L.gap(230, 238); wheel(L, 235.5, 5, R=4, n=4)
L.ground(241, 288, 11); L.fill(241, 288, 3, 10, '#')
L.gem_ring(235.5, 5.5, 4, 8)                               # 8
L.e("goldenApple", 262, 14.5, index=2)
lamp9(250, 11); lamp9(270, 11)
L.e("goal", 280, 11)
top_up9(L, [(x + 0.5, 11.8) for x in range(242, 278, 2)] + [(x + 0.5, 4.2) for x in range(85, 127, 2)])
L.save()

# ---------------------------------------------------------------- 9-8 Sprocket
# A wind-up robot. Same pattern as Rumblestone: it charges wall to wall;
# each bonk shakes loose bolts from the ceiling; then it is dizzy.
L = Level("w9-boss", "Sprocket", "boss", 36, H=20, world=9, theme="tinker")
L.want = 40
C = 14
L.fill(0, L.W - 1, C, L.H - 1, '#')
L.extra = {"noGates": True, "boss": "robot"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 27, 3, kind="robot", x0=7, x1=35, ceil=C)
L.fill(10, 12, 7, 7, '='); L.fill(29, 31, 7, 7, '=')
L.gem_arc(8, 16, 4, 4, 8); L.gem_arc(17, 25, 4, 4, 8); L.gem_arc(26, 34, 4, 4, 8)   # 24
L.gem_row(10, 12, 8.2, 1); L.gem_row(29, 31, 8.2, 1)       # 6
L.gem_row(17, 26, 10.5, 1)                                 # 10
L.e("goldenApple", 11, 11, index=0); L.e("goldenApple", 30, 11, index=1); L.e("goldenApple", 21.5, 12, index=2)
L.e("goal", 21, 3, locked=True)
L.save()


# ================================================================ WORLD 10
# Moonrise Observatory (the end of Act 2). Night levels. New: star steps, ledges
# of starlight that are only there while Sparklemane's horn is close (they light
# up as she comes near), and telescopes: stand on one and it shows a hidden star
# bridge for 8 seconds (it blinks before it fades). The friend: Stella.

def W10(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=10, theme="moon", **k)

def star(L, x, y, w=3):
    """A star step: a starlight ledge (top at y) that appears when you come near."""
    L.e("starStep", x, y, w=w)

def scope(L, x, y=3, group="a", time=8):
    L.e("telescope", x, y, group=group, time=time)

def sbridge(L, x, y, w, group="a"):
    L.e("starBridge", x, y, w=w, group=group)

def top_up10(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)])

# ---------------------------------------------------------------- 10-1 Starlight Steps
L = W10("w10-l1", "Starlight Steps", "stars", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: star steps over a pit: they light up as you come close
L.gap(18, 40)
for x in (21, 28, 35): star(L, x, 4); L.gem_row(x, x + 2, 4.8, 1)   # 9
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: star steps going up to a high ledge
for i, x in enumerate((70, 75, 80, 85)): star(L, x, 5 + 2 * i, 4); L.gem_row(x, x + 2, 5.8 + 2 * i, 1)   # 12
L.ground(90, 100, 13); L.fill(90, 100, 3, 12, '#'); L.gem_row(91, 99, 13.8, 2)   # 5
L.e("goldenApple", 95, 17, index=0)
L.ground(101, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
# Twist: a long pit with star steps far apart: flap and glide between
L.gap(144, 190)
for x in (147, 158, 169, 180): star(L, x, 6); L.gem_arc(x - 3, x + 3, 6.8, 2.5, 4)   # 16
L.e("moonShard", 186, 10.5)
L.ground(191, 240, 3)
L.e("checkpoint", 194, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(195, 224, 4.2, 3)                                # 10
L.e("goldenApple", 169.5, 12, index=1)
# Victory lap: a spring and a glide over star steps
L.e("spring", 243, 3)
L.gap(246, 266); star(L, 255, 7)
glide(L, 245, 13, 3, step=3.6); L.gem_row(255, 257, 7.8, 1)   # 3 + 3
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up10(L, [(x + 0.5, 4.2) for x in range(274, 281)] + [(x + 0.5, 4.2) for x in range(105, 127, 2)])
L.save()

# ---------------------------------------------------------------- 10-2 Telescope Hill
L = W10("w10-l2", "Telescope Hill", "telescope", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: stand on the telescope: a star bridge appears over the pit. Hurry!
scope(L, 15, group="a", time=8)
L.gap(19, 40); sbridge(L, 19, 3, 22, group="a")
L.gem_row(20, 39, 3.8, 2)                                  # 10
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: a telescope on a ledge shows stairs up to a high gate
L.ground(68, 74, 7); L.fill(66, 67, 3, 4, '#'); scope(L, 73, 7, group="b", time=9)   # (the telescope at the far end of the ledge)
for i in range(3): sbridge(L, 76 + i * 4, 9 + i * 2, 3, group="b"); L.gem_row(76 + i * 4, 78 + i * 4, 9.8 + i * 2, 1)   # 9
L.ground(88, 98, 15); L.fill(88, 98, 3, 14, '#'); L.gem_row(89, 97, 15.8, 2)   # 5
L.e("goldenApple", 92.5, 19, index=0)
L.ground(99, 140, 3)
L.gem_arc(97, 104, 15.5, 2, 4)                             # 4
L.e("checkpoint", 108, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
# Twist: two telescopes: the first bridge leads to the second telescope
scope(L, 142, group="c", time=6)
L.gap(146, 196); sbridge(L, 146, 3, 18, group="c")
L.ground(164, 167, 3); scope(L, 165, group="d", time=8)
sbridge(L, 168, 3, 28, group="d")
L.gem_row(147, 162, 3.8, 2); L.gem_row(169, 195, 3.8, 3)  # 8 + 9
L.e("moonShard", 165.5, 8)
L.ground(197, 240, 3)
L.e("checkpoint", 200, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(201, 224, 4.2, 3)                                # 8
L.e("goldenApple", 180, 8, index=1)
# Victory lap: star steps to the finish
L.gap(244, 270)
for x in (247, 255, 263): star(L, x, 5); L.gem_row(x, x + 2, 5.8, 1)   # 9
L.e("goldenApple", 255.5, 10, index=2)
L.ground(271, 288, 3)
L.e("goal", 282, 3)
top_up10(L, [(x + 0.5, 4.2) for x in range(272, 281)] + [(x + 0.5, 4.2) for x in range(109, 127, 2)])
L.save()

# ---------------------------------------------------------------- 10-3 Comet Climb
L = W10("w10-l3", "Comet Climb", "stars", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a tall wall with star steps beside it
L.ground(28, 40, 15); L.fill(28, 40, 3, 14, '#')
for i, y in enumerate((5, 8, 11)): star(L, 18 + i * 3, y, 3); L.gem_row(18 + i * 3, 20 + i * 3, y + 0.8, 1)   # 9
L.gem_row(29, 39, 15.8, 2)                                 # 6
L.e("goldenApple", 34, 19, index=0)
L.ground(41, 60, 3)
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: a shaft to wall-kick up, star steps at the top to cross a pit
L.ground(64, 66, 14); climb(L, 64, 4, 13)                  # 5
L.gap(67, 92)
for x in (70, 77, 84): star(L, x, 13); L.gem_row(x, x + 2, 13.8, 1)   # 9
L.ground(93, 140, 3)
L.e("checkpoint", 96, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(97, 124, 4.2, 3)                                 # 10
# Twist: star steps mixed with moving plates
L.gap(144, 190)
star(L, 146, 5); L.e("mover", 150, 5, w=3, axis="x", range=10, period=4); star(L, 166, 7); star(L, 173, 8); star(L, 180, 9)
L.gem_row(146, 148, 5.8, 1); L.gem_row(166, 168, 7.8, 1); L.gem_row(180, 182, 9.8, 1)   # 9
L.e("moonShard", 174, 14)
L.ground(191, 240, 3)
L.e("checkpoint", 194, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(195, 224, 4.2, 3)                                # 10
L.e("goldenApple", 160, 9, index=1)
# Victory lap: a spring up to star steps
L.e("spring", 243, 3)
L.gap(246, 272); star(L, 250, 10); star(L, 260, 8)
L.gem_row(250, 252, 10.8, 1); L.gem_row(260, 262, 8.8, 1)  # 6
L.e("goldenApple", 243.5, 17, index=2)
L.ground(273, 288, 3)
L.e("goal", 282, 3)
top_up10(L, [(x + 0.5, 4.2) for x in range(274, 281)] + [(x + 0.5, 4.2) for x in range(42, 49)])
L.save()

# ---------------------------------------------------------------- 10-4 Night Garden
L = W10("w10-l4", "Night Garden", "telescope", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: thorny night roses (brambles) under a star bridge
scope(L, 15, group="a", time=7)
L.fill(19, 40, 3, 3, 'x'); sbridge(L, 19, 6, 22, group="a")
L.gem_row(20, 39, 6.8, 2)                                  # 10
L.ground(41, 60, 3)
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: star steps over bramble beds, with crystal doors
L.fill(64, 96, 3, 3, 'x')                                   # a bed of night roses (brambles)
for x in (66, 74, 82, 90): star(L, x, 6); L.gem_row(x, x + 2, 6.8, 1)   # 12
L.fill(98, 98, 4, 15, '*'); L.fill(64, 100, 0, 2, '#')
L.e("goldenApple", 86, 11, index=0)
L.ground(101, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 3)                                # 8
# Twist: a telescope bridge that leads to a second set of star steps
scope(L, 142, group="b", time=6)
L.gap(146, 194); sbridge(L, 146, 3, 14, group="b")
for x in (163, 171, 179, 187): star(L, x, 5 + (x - 163) // 8); L.gem_row(x, x + 2, 5.8 + (x - 163) // 8, 1)   # 12
L.gem_row(147, 158, 3.8, 2)                                # 6
L.e("moonShard", 175, 11)
L.ground(195, 240, 3)
L.e("checkpoint", 198, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(199, 224, 4.2, 3)                                # 9
L.e("goldenApple", 171, 11, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 272); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(273, 288, 3)
L.e("goal", 282, 3)
top_up10(L, [(x + 0.5, 4.2) for x in range(274, 281)] + [(x + 0.5, 4.2) for x in range(42, 49)] + [(x + 0.5, 4.2) for x in range(225, 228)])
L.save()

# ---------------------------------------------------------------- 10-5 The Dark Side
L = W10("w10-l5", "The Dark Side", "dark", 290)
L.extra = {"dark": True}
L.fill(0, L.W - 1, 16, L.H - 1, '#')
def lamp10(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
for x in (8, 26, 44, 64): lamp10(x)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: star steps in the dark: your horn finds them
L.gap(18, 40)
for x in (21, 28, 35): star(L, x, 4); L.gem_row(x, x + 2, 4.8, 1)   # 9
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: a telescope bridge across a dark chasm
scope(L, 70, group="a", time=8)
L.gap(74, 100); sbridge(L, 74, 3, 27, group="a")
L.gem_row(75, 99, 3.8, 3)                                  # 9
L.ground(101, 140, 3)
L.e("checkpoint", 104, 3); lamp10(110); lamp10(130)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
# Twist: crystal doors and a treasure room up on star steps
for x in (146, 160): L.fill(x, x, 3, 15, '*'); L.gem_arc(x - 3, x + 3, 4.2, 3, 3)   # 6
L.fill(170, 180, 8, 13, '#'); L.fill(171, 179, 8, 11, '.'); L.fill(170, 170, 8, 11, '*')
star(L, 166, 6, 3)
L.e("moonShard", 175, 8.6); L.gem_row(171, 179, 8.8, 1.5)  # 6
L.e("goldenApple", 175, 14.5, index=0)
for x in (150, 166, 184): lamp10(x)
L.e("checkpoint", 188, 3)
L.e("rainbowGate", 222, 3)                                 # bubbles at 214-218
L.gem_row(189, 210, 4.2, 2)                                # 11
L.e("goldenApple", 205, 8, index=1)
# Victory lap: star steps up to the exit
for i, x in enumerate((228, 234, 240)): star(L, x, 5 + 2 * i); L.gem_row(x, x + 2, 5.8 + 2 * i, 1)   # 9
L.ground(246, 288, 11); L.fill(246, 288, 3, 10, '#')
L.e("goldenApple", 262, 14.5, index=2)
lamp10(250, 11); lamp10(270, 11)
L.e("goal", 280, 11)
top_up10(L, [(x + 0.5, 11.8) for x in range(247, 278, 2)] + [(x + 0.5, 4.2) for x in range(105, 127, 2)])
L.save()

# ---------------------------------------------------------------- 10-6 Shooting Stars (sky, like 6-6)
L = W10("w10-sky", "Shooting Stars", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar10(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a stone pillar
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 10.5), (97, 9), (110, 10), (123, 9), (136, 10), (149, 9.5)):
    pillar10(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the stone arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 10-7 Moonlight Waltz
L = W10("w10-l6", "Moonlight Waltz", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "moon"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop10(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop10(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop10(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop10(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()





# ---------------------------------------------------------------- 10-8 Duskwing
L = W10("w10-boss", "Duskwing", "boss", 48, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "moth"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="moth", x0=7, x1=47)
L.fill(12, 15, 7, 7, '='); L.fill(39, 42, 7, 7, '=')      # two stone ledges to hop from
L.gem_arc(8, 18, 4, 4, 8); L.gem_arc(22, 32, 4, 4, 8); L.gem_arc(36, 46, 4, 4, 8)   # 24
L.gem_row(12, 15, 8.2, 1); L.gem_row(39, 42, 8.2, 1)       # 8
L.gem_row(24, 31, 11, 1)                                   # 8
L.e("goldenApple", 13.5, 11, index=0); L.e("goldenApple", 40.5, 11, index=1); L.e("goldenApple", 27.5, 12, index=2)
L.e("goal", 27, 3, locked=True)
L.save()


# ================================================================ WORLD 11
# Firefly Marsh (Act 3 begins: gather the moonlight). New: lily pads that sink
# a second after you stand on them (they come back), murky bog water over the
# pits, and fireflies that fly ahead to light the way in the dark.

def W11(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=11, theme="marsh", **k)

def bog(L, x0, x1, pads=(), w=3, sink=None):
    """A pit of murky water from x0 to x1 with lily pads at the given x."""
    L.gap(x0, x1); L.e("bog", x0, 3, w=x1 - x0 + 1)
    for x in pads:
        if sink: L.e("lily", x, 3, w=w, sink=sink)
        else: L.e("lily", x, 3, w=w)

def top_up11(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)] + [(x + 0.5, 4.2) for x in range(201, 224, 2)])

# ---------------------------------------------------------------- 11-1 Lily Pond
L = W11("w11-l1", "Lily Pond", "lily", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: lily pads close together over the bog
bog(L, 18, 40, pads=(21, 26, 31, 36))
for x in (21, 26, 31, 36): L.gem_row(x, x + 1, 4.2, 1)    # 8
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: a wider bog, pads further apart, a mossy log in the middle
bog(L, 70, 110, pads=(73, 79, 98, 104))
L.ground(85, 92, 5); L.fill(85, 92, 0, 4, '#')
for x in (73, 79, 98, 104): L.gem_arc(x - 1, x + 3, 4.2, 1.5, 3)   # 12
L.gem_row(86, 91, 5.8, 1)                                  # 6
L.e("goldenApple", 88.5, 10, index=0)
L.ground(111, 140, 3)
L.e("checkpoint", 114, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(115, 126, 4.2, 2)                                # 6
# Twist: quick-sinking pads and a bee over the bog
bog(L, 144, 190, pads=(147, 153, 159, 165, 171, 177, 183), sink=0.6)
L.e("bee", 165, 9.5, range=2, axis="x", speed=1.2)
for x in (147, 153, 159, 165, 171, 177, 183): L.gem_row(x, x + 1, 4.2, 1)   # 14
L.e("moonShard", 162, 9)
L.ground(191, 240, 3)
L.e("checkpoint", 194, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(195, 224, 4.2, 3)                                # 10
L.e("goldenApple", 174, 9, index=1)
# Victory lap: a spring and a glide over the bog
L.e("spring", 243, 3)
bog(L, 246, 266, pads=(256,))
glide(L, 245, 13, 3, step=3.6); L.gem_row(256, 257, 4.2, 1)   # 3 + 2
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up11(L, [(x + 0.5, 4.2) for x in range(268, 281)] + [(x + 0.5, 4.2) for x in range(41, 46)])
L.save()

# ---------------------------------------------------------------- 11-2 Reed Ridge
L = W11("w11-l2", "Reed Ridge", "lily", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: thorny reeds (brambles) to hop, then a bog with pads
L.fill(18, 19, 3, 3, 'x'); L.fill(26, 27, 3, 3, 'x'); L.gem_arc(16, 22, 4.5, 2.5, 4); L.gem_arc(24, 30, 4.5, 2.5, 4)   # 8
bog(L, 34, 50, pads=(37, 43))
L.gem_row(37, 38, 4.2, 1); L.gem_row(43, 44, 4.2, 1)       # 4
L.e("checkpoint", 54, 3)
L.e("rainbowGate", 72, 3)                                  # bubbles at 64-68
L.gem_row(55, 62, 4.2, 2)                                  # 4
# Develop: a ridge of ledges above the bog, lily pads to rest on below
bog(L, 78, 124, pads=(85, 101, 117))
for x, y in ((80, 6), (90, 8), (95, 6), (106, 8), (111, 6), (121, 7)): L.fill(x, x + 2, y - 1, y - 1, '='); L.gem_row(x, x + 2, y + 0.8, 1)   # 18
L.e("goldenApple", 92, 12, index=0)
L.ground(125, 150, 3)
L.e("checkpoint", 128, 3)
L.e("rainbowGate", 146, 3)                                 # bubbles at 138-142
L.gem_row(129, 136, 4.2, 2)                                # 4
# Twist: a high ridge with reed beds below; one lily pad halfway
L.ground(154, 160, 7); L.fill(154, 160, 3, 6, '#')
bog(L, 161, 192, pads=(176,))
L.fill(166, 168, 6, 6, '='); L.fill(183, 185, 5, 5, '=')
L.gem_row(166, 168, 6.8, 1); L.gem_row(183, 185, 5.8, 1); L.gem_row(177, 178, 4.2, 1)   # 8
L.e("moonShard", 177.5, 10)
L.ground(193, 240, 3)
L.e("checkpoint", 200, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(201, 224, 4.2, 3)                                # 8
L.e("goldenApple", 167, 10, index=1)
# Victory lap
L.e("spring", 243, 3)
bog(L, 246, 266); glide(L, 245, 13, 5, step=4)             # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up11(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 11-3 Willow Hollow
L = W11("w11-l3", "Willow Hollow", "lily", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: floating logs (moving plates) over the bog
bog(L, 18, 44)
L.e("mover", 18, 3, w=3, axis="x", range=23, period=6)
L.gem_row(22, 40, 4.6, 3)                                  # 7
L.e("checkpoint", 50, 3)
L.e("rainbowGate", 68, 3)                                  # bubbles at 60-64
L.gem_row(51, 58, 4.2, 2)                                  # 4
# Develop: a willow wall to wall-kick, lily pads at the bottom
L.ground(74, 76, 3); L.ground(77, 79, 12); L.fill(77, 79, 3, 11, '#'); climb(L, 77, 4, 11)   # 5
bog(L, 80, 106, pads=(84, 90, 96, 102))
for x in (84, 90, 96, 102): L.gem_row(x, x + 1, 4.2, 1)   # 8
L.gem_arc(80, 92, 12.5, 2, 6)                              # 6
L.e("goldenApple", 86, 14, index=0)
L.ground(107, 140, 3)
L.e("checkpoint", 110, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(111, 126, 4.2, 2)                                # 8
# Twist: logs and lily pads in turn
bog(L, 144, 187, pads=(180,)); L.ground(160, 162, 3)          # a mossy island to wait on for the next log
L.e("mover", 144, 3, w=3, axis="x", range=13, period=4.5)
L.e("mover", 163, 3, w=3, axis="x", range=14, period=4.5)
L.gem_row(147, 157, 4.6, 2); L.gem_row(165, 177, 4.6, 2); L.gem_row(180, 181, 4.2, 1)   # 6 + 7 + 2
L.e("moonShard", 170, 9)
L.ground(188, 240, 3)
L.e("checkpoint", 196, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(197, 224, 4.2, 3)                                # 10
L.e("goldenApple", 161.5, 9, index=1)
# Victory lap
L.e("spring", 243, 3)
bog(L, 246, 266, pads=(256,)); glide(L, 245, 13, 3, step=3.6)   # 3
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up11(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 11-4 Buzzing Bog
L = W11("w11-l4", "Buzzing Bog", "lily", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: bees over the lily pads
bog(L, 18, 44, pads=(21, 27, 33, 39))
L.e("bee", 30, 9, range=2.5, axis="x", speed=1.4)       # high up: only a problem if you flap
for x in (21, 27, 33, 39): L.gem_row(x, x + 1, 4.2, 1)    # 8
L.e("checkpoint", 50, 3)
L.e("rainbowGate", 68, 3)                                  # bubbles at 60-64
L.gem_row(51, 58, 4.2, 2)                                  # 4
# Develop: bouncy toadstools between the pads
bog(L, 74, 112, pads=(78, 98))
L.fill(86, 87, 3, 3, '~'); L.fill(92, 93, 3, 3, '~'); L.fill(86, 93, 0, 2, '#')
L.fill(104, 106, 6, 6, '=')
L.gem_col(86.5, 6, 10); L.gem_col(92.5, 6, 10); L.gem_row(78, 79, 4.2, 1); L.gem_row(98, 99, 4.2, 1); L.gem_row(104, 106, 6.8, 1)   # 10 + 4 + 3
L.e("goldenApple", 89.5, 12, index=0)
L.ground(113, 140, 3)
L.e("checkpoint", 116, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(117, 126, 4.2, 2)                                # 5
# Twist: a long bog: quick pads, bees and a log
bog(L, 144, 194, pads=(147, 175, 181, 187), sink=0.7); L.ground(153, 156, 3)   # an island to wait on for the log
L.e("mover", 157, 3, w=3, axis="x", range=13, period=4.5)
L.e("bee", 164, 7, range=2, axis="y", speed=1.4); L.e("bee", 184, 9.2, range=2, axis="x", speed=1.2)
for x in (147, 153, 175, 181, 187): L.gem_row(x, x + 1, 4.2, 1)   # 10
L.gem_row(158, 170, 4.6, 2)                                # 7
L.e("moonShard", 170, 10)
L.ground(195, 240, 3)
L.e("checkpoint", 198, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(199, 224, 4.2, 3)                                # 9
L.e("goldenApple", 178, 9, index=1)
# Victory lap
L.e("spring", 243, 3)
bog(L, 246, 266); glide(L, 245, 13, 5, step=4)             # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up11(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 11-5 Firefly Night
L = W11("w11-l5", "Firefly Night", "dark", 290)
L.extra = {"dark": True}
def lamp11(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
lamp11(8)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: fireflies fly ahead over the lily pads
L.e("fireflies", 14, 5, path=[[14, 5], [22, 5], [28, 5], [34, 5], [40, 5], [48, 5]])
bog(L, 18, 44, pads=(21, 27, 33, 39))
for x in (21, 27, 33, 39): L.gem_row(x, x + 1, 4.2, 1)    # 8
L.e("checkpoint", 50, 3); lamp11(56)
L.e("rainbowGate", 68, 3)                                  # bubbles at 60-64
L.gem_row(51, 58, 4.2, 2)                                  # 4
# Develop: fireflies show the way up a ridge of ledges
L.e("fireflies", 74, 5, path=[[74, 5], [80, 8], [87, 10], [94, 12], [101, 10], [108, 7], [116, 5]])
bog(L, 76, 112)
for x, y in ((78, 6), (85, 8), (92, 10), (99, 8), (106, 6)): L.fill(x, x + 2, y - 1, y - 1, '='); L.gem_row(x, x + 2, y + 0.8, 1)   # 15
L.e("goldenApple", 93, 14, index=0)
L.ground(113, 140, 3)
L.e("checkpoint", 116, 3); lamp11(120); lamp11(132)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(117, 126, 4.2, 2)                                # 5
# Twist: a long dark bog with pads, a log and fireflies
L.e("fireflies", 142, 5, path=[[142, 5], [148, 5], [154, 5], [166, 5], [176, 5], [182, 5], [188, 5], [196, 5]])
bog(L, 144, 192, pads=(147, 175, 181, 187)); L.ground(153, 156, 3)   # an island to wait on for the log
L.e("mover", 157, 3, w=3, axis="x", range=13, period=4.5)
for x in (147, 153, 175, 181, 187): L.gem_row(x, x + 1, 4.2, 1)   # 10
L.gem_row(158, 170, 4.6, 2)                                # 7
L.e("moonShard", 170, 9)
L.ground(193, 240, 3)
L.e("checkpoint", 196, 3); lamp11(204); lamp11(220)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(197, 224, 4.2, 3)                                # 10
L.e("goldenApple", 178, 9, index=1)
# Victory lap
L.e("fireflies", 241, 5, path=[[241, 5], [250, 9], [258, 9], [268, 5], [280, 5]])
L.e("spring", 243, 3)
bog(L, 246, 266, pads=(256,)); glide(L, 245, 13, 3, step=3.6)   # 3
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3); lamp11(276)
L.e("goal", 282, 3)
top_up11(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 11-6 Dragonfly Flight (sky, like 6-6)
L = W11("w11-sky", "Dragonfly Flight", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar11(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a willow trunk
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 9.5), (97, 10.5), (110, 9), (123, 10), (136, 9.5), (149, 10.5)):
    pillar11(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the willow arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 11-7 Frog Chorus
L = W11("w11-l6", "Frog Chorus", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "marsh"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop11(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop11(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop11(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop11(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()






# ---------------------------------------------------------------- 11-8 Old Croaker
L = W11("w11-boss", "Old Croaker", "boss", 40, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "frog"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="frog", x0=7, x1=39)
L.fill(11, 14, 8, 8, '='); L.fill(32, 35, 8, 8, '=')      # two mossy logs
L.gem_arc(8, 17, 4, 4, 8); L.gem_arc(18, 27, 4, 4, 8); L.gem_arc(28, 37, 4, 4, 8)   # 24
L.gem_row(11, 14, 9.2, 1); L.gem_row(32, 35, 9.2, 1)       # 8
L.gem_row(19, 26, 12, 1)                                   # 8
L.e("goldenApple", 12.5, 12, index=0); L.e("goldenApple", 33.5, 12, index=1); L.e("goldenApple", 22.5, 14, index=2)
L.e("goal", 22, 3, locked=True)
L.save()


# ================================================================ WORLD 12
# Starsand Desert (Act 3). New: sand slides that carry you fast (jump off the
# end for a long leap) and sinking sand (slow; stand still and you sink, so
# your jumps get small). Cacti are brambles.

def W12(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=12, theme="desert", **k)

def slide(L, x, y, w, dir=1):
    L.e("slide", x, y, w=w, dir=dir)

def sand(L, x, y, w):
    L.e("sand", x, y, w=w)

def top_up12(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)] + [(x + 0.5, 4.2) for x in range(201, 224, 2)])

# ---------------------------------------------------------------- 12-1 Dune Slide
L = W12("w12-l1", "Dune Slide", "slide", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a sand slide, then a wide gap: jump off the end for a long leap
slide(L, 16, 3, 14)
L.gem_row(17, 29, 4.2, 2)                                  # 7
L.gap(31, 40); L.gem_arc(30, 41, 5, 3, 6)                  # 6
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: dunes stepping down, each with a slide and a gap
L.ground(68, 78, 7); L.fill(68, 78, 3, 6, '#'); slide(L, 70, 7, 9)
L.gem_row(70, 78, 7.8, 2)                                 # 5
L.gap(79, 86)
L.ground(87, 97, 5); L.fill(87, 97, 3, 4, '#'); slide(L, 88, 5, 10)
L.gem_row(88, 97, 5.8, 2)                                  # 5
L.gap(98, 106)
L.e("goldenApple", 82.5, 12, index=0)
L.ground(107, 140, 3)
L.gem_arc(97, 108, 6.5, 2, 6)                              # 6
L.e("checkpoint", 112, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(113, 126, 4.2, 2)                                # 7
# Twist: a long slide with cacti to jump at full speed, then a wide gap
slide(L, 142, 3, 34)
L.fill(152, 152, 3, 3, 'x'); L.fill(164, 164, 3, 3, 'x')
L.gem_arc(149, 155, 5, 2, 4); L.gem_arc(161, 167, 5, 2, 4) # 8
L.gap(177, 186); L.gem_arc(176, 187, 6, 3.5, 7)            # 7
L.e("moonShard", 181.5, 10.5)
L.ground(187, 240, 3)
L.e("checkpoint", 194, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(195, 224, 4.2, 3)                                # 10
L.e("goldenApple", 158, 9, index=1)
# Victory lap: a spring and a glide
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up12(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 12-2 Sinking Sands
L = W12("w12-l2", "Sinking Sands", "sand", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a pool of sinking sand with a low rock: keep moving to jump it
sand(L, 18, 3, 16); L.fill(26, 26, 3, 4, '#')
L.gem_row(18, 25, 4.2, 2); L.gem_row(27, 33, 4.2, 2); L.gem_row(26, 26, 5.8, 1)   # 4 + 4 + 1
L.e("checkpoint", 40, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(41, 48, 4.2, 2)                                  # 4
# Develop: rock steps rising out of the sand
sand(L, 62, 3, 27)
for k, x in enumerate((65, 71, 77, 83)): L.fill(x, x + 2, 3, 3 + k, '#'); L.gem_row(x, x + 1, 4.8 + k, 1)   # 8
L.ground(89, 98, 8); L.fill(89, 98, 3, 7, '#'); L.gem_row(90, 98, 8.8, 2)   # 5
L.e("goldenApple", 95, 12, index=0)
L.ground(99, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: a slide that throws you over a long sand pool to a high ledge
slide(L, 142, 3, 14)
sand(L, 156, 3, 26); L.fill(168, 169, 3, 4, '#')
L.ground(182, 186, 6); L.fill(182, 186, 3, 5, '#')
L.gem_arc(155, 167, 5.5, 2.5, 7); L.gem_row(182, 186, 6.8, 1)   # 7 + 5
L.e("moonShard", 168.5, 9)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 184, 10, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up12(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 12-3 Cactus Canyon
L = W12("w12-l3", "Cactus Canyon", "slide", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: cactus patches to hop
for x in (18, 25, 32): L.fill(x, x + 1, 3, 3, 'x'); L.gem_arc(x - 2, x + 3, 4.6, 2.5, 4)   # 12
L.e("checkpoint", 40, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(41, 48, 4.2, 2)                                  # 4
# Develop: a canyon wall to wall-kick, then slide down the far side
L.ground(64, 66, 3); L.ground(67, 69, 12); L.fill(67, 69, 3, 11, '#'); climb(L, 67, 4, 11)   # 5
L.ground(70, 84, 12); L.fill(70, 84, 3, 11, '#'); slide(L, 71, 12, 13)
L.gem_row(71, 83, 12.8, 2)                                 # 7
L.gap(85, 100); L.gem_arc(84, 101, 11, 3, 8)               # 8
L.e("goldenApple", 92.5, 16, index=0)
L.ground(101, 140, 3)
L.e("checkpoint", 106, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(107, 126, 4.2, 2)                                # 10
# Twist: sinking sand, then a slide, cacti between
sand(L, 142, 3, 12); L.fill(147, 147, 3, 3, 'x')
slide(L, 156, 3, 18); L.fill(162, 162, 3, 3, 'x')
L.gap(175, 185)
L.gem_row(142, 146, 4.2, 1); L.gem_row(148, 153, 4.2, 1); L.gem_arc(159, 165, 5, 2, 4); L.gem_arc(174, 186, 6, 3, 7)   # 5 + 6 + 4 + 7
L.e("moonShard", 180, 10)
L.ground(186, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 162.5, 9, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up12(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 12-4 Oasis
L = W12("w12-l4", "Oasis", "sand", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: crumbly sandstone over a gap
L.gap(18, 36)
for x in (19, 24, 29): L.fill(x, x + 2, 2, 2, 'c'); L.gem_row(x, x + 2, 3.8, 1)   # 9  (each piece crumbles on its own)
L.fill(34, 36, 2, 2, 'c')
L.e("checkpoint", 42, 3)
L.e("rainbowGate", 60, 3)                                  # bubbles at 52-56
L.gem_row(43, 50, 4.2, 2)                                  # 4
# Develop: the oasis pool: swim across, sinking sand on the far bank
L.fill(64, 90, 1, 2, '.'); L.e("water", 64, 0, w=27, h=3)
L.fill(64, 90, 0, 0, '#')
L.gem_row(66, 88, 2.2, 2)                                  # 12
sand(L, 91, 3, 10); L.fill(96, 96, 3, 4, '#'); L.gem_row(96, 96, 5.8, 1)   # 1
L.e("goldenApple", 77, 8, index=0)
L.ground(101, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: palms on moving plates over a gap, then crumbly steps up
L.gap(144, 190)
L.e("mover", 144, 3, w=3, axis="x", range=13, period=4.5)
L.ground(160, 162, 3)
for k, x in enumerate((165, 171, 177)): L.fill(x, x + 2, 3 + k * 2, 3 + k * 2, 'c'); L.gem_row(x, x + 2, 4.8 + k * 2, 1)   # 9
L.ground(183, 190, 8); L.fill(183, 190, 3, 7, '#')
L.gem_row(145, 157, 4.6, 2); L.gem_row(184, 189, 8.8, 1)   # 7 + 6
L.e("moonShard", 186.5, 12)
L.ground(191, 240, 3)
L.e("checkpoint", 194, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(195, 224, 4.2, 3)                                # 10
L.e("goldenApple", 161, 8, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up12(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 12-5 Starlit Tomb
L = W12("w12-l5", "Starlit Tomb", "dark", 290)
L.extra = {"dark": True}
L.fill(0, L.W - 1, 16, L.H - 1, '#')
def lamp12(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
for x in (8, 30, 50, 64): lamp12(x)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a slide in the dark, then a long leap
slide(L, 16, 3, 12); L.gap(29, 37); L.gem_arc(28, 38, 5, 2.5, 6)   # 6
L.gem_row(17, 27, 4.2, 2)                                  # 6
L.e("checkpoint", 42, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
L.gem_row(43, 54, 4.2, 2)                                  # 6
# Develop: crystal doors and sinking sand
sand(L, 70, 3, 24)
for x in (76, 86): L.fill(x, x, 3, 15, '*'); L.gem_arc(x - 3, x + 3, 4.2, 2, 3)   # 6
L.ground(95, 140, 3)
L.e("checkpoint", 98, 3); lamp12(104); lamp12(124)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(99, 126, 4.2, 2)                                 # 14
L.e("goldenApple", 81, 8, index=0)
# Twist: a treasure room up on crumbly steps
L.fill(150, 160, 8, 13, '#'); L.fill(151, 159, 8, 11, '.'); L.fill(150, 150, 8, 11, '*')
L.fill(144, 146, 5, 5, 'c')
L.e("moonShard", 155, 8.6); L.gem_row(151, 159, 8.8, 1.5)  # 6
L.e("goldenApple", 155, 14.5, index=1)
for x in (144, 166, 184): lamp12(x)
L.e("checkpoint", 168, 3)
L.e("rainbowGate", 222, 3)                                 # bubbles at 214-218
L.gem_row(169, 210, 4.2, 3)                                # 14
# Victory lap: a slide to the exit
slide(L, 226, 3, 14); L.gap(241, 251)
L.gem_arc(240, 252, 5.5, 3, 6)                             # 6
L.ground(252, 288, 3)
L.e("goldenApple", 262, 8, index=2)
lamp12(256); lamp12(276)
L.e("goal", 280, 3)
top_up12(L, [(x + 0.5, 4.2) for x in range(253, 278, 2)])
L.save()

# ---------------------------------------------------------------- 12-6 Shooting Star Sky (sky, like 6-6)
L = W12("w12-sky", "Shooting Star Sky", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar12(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a sandstone tower
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 10), (97, 9), (110, 10.5), (123, 9.5), (136, 10.5), (149, 9)):
    pillar12(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the sandstone arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 12-7 Desert Drums
L = W12("w12-l6", "Desert Drums", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "desert"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop12(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop12(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop12(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop12(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()







# ---------------------------------------------------------------- 12-8 Whirly Dune
L = W12("w12-boss", "Whirly Dune", "boss", 36, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "puff"}
L.fill(2, 4, 3, 3, 'x')                                    # the cactus patch the wind pushes you toward
L.e("spawn", 9, 3); L.e("checkpoint", 9, 3)
L.e("boss", 30, 3, kind="puff", look="dust", x0=5, x1=35)
L.fill(12, 15, 8, 8, '='); L.fill(19, 22, 8, 8, '=')       # two sandstone ledges
L.gem_arc(6, 14, 4, 4, 8); L.gem_arc(15, 24, 4, 4, 8)     # 16
L.gem_row(12, 15, 9.2, 1); L.gem_row(19, 22, 9.2, 1)       # 8
L.gem_row(9, 25, 12, 1.5)                                  # 11
L.e("goldenApple", 13.5, 12.8, index=0); L.e("goldenApple", 20.5, 12.8, index=1); L.e("goldenApple", 30, 9.5, index=2)
L.e("goal", 22, 3, locked=True)
L.top_up([(x + 0.5, 4.2) for x in range(6, 26)])
L.save()


# ================================================================ WORLD 13
# Ember Hills (Act 3). New: steam geysers. A vent hisses (a little steam),
# then puffs: stand on it when it puffs and it launches you up high. Some vents
# puff all the time. Hot coals are brambles.

def W13(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=13, theme="ember", **k)

def geyser(L, x, y=3, period=3, phase=0, h=6, on=1.1):
    L.e("geyser", x, y, period=period, phase=phase, h=h, on=on)

def top_up13(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)] + [(x + 0.5, 4.2) for x in range(201, 224, 2)])

# ---------------------------------------------------------------- 13-1 Steam Vents
L = W13("w13-l1", "Steam Vents", "geyser", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a vent that puffs all the time, up onto a high ledge
geyser(L, 18, period=0)
L.gem_col(18.5, 5, 12)                                     # 8
L.ground(21, 34, 11); L.fill(21, 34, 3, 10, '#'); L.gem_row(22, 33, 11.8, 2)   # 6
L.e("goldenApple", 27.5, 15, index=0)
L.ground(35, 60, 3)
L.e("checkpoint", 40, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(41, 48, 4.2, 2)                                  # 4
# Develop: vents that puff now and then: wait for the hiss
geyser(L, 64)
L.ground(66, 74, 10); L.fill(66, 74, 3, 9, '#'); L.gem_row(67, 73, 10.8, 2)   # 4
L.gap(75, 84); L.gem_arc(74, 85, 11, 2, 6)                 # 6
L.ground(85, 92, 7); L.fill(85, 92, 3, 6, '#'); L.gem_row(86, 91, 7.8, 2)   # 3
L.ground(93, 140, 3)
L.e("checkpoint", 98, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(99, 126, 4.2, 2)                                 # 14
# Twist: hot coals: a vent throws you over to an island with another vent
geyser(L, 141, period=0)
L.fill(144, 156, 3, 3, 'x'); L.fill(144, 156, 0, 2, '#')
L.ground(157, 158, 3); geyser(L, 157, period=0, h=5)
L.fill(159, 172, 3, 3, 'x'); L.fill(159, 172, 0, 2, '#')
L.gem_arc(143, 157, 5.5, 2.5, 7); L.gem_arc(158, 173, 8, 3.5, 8)   # 15
L.e("moonShard", 165, 13)
L.ground(173, 240, 3)
L.e("checkpoint", 178, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(179, 224, 4.2, 3)                                # 16
L.e("goldenApple", 150, 10, index=1)
# Victory lap: a spring and a glide
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up13(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 13-2 Hissing Hollow
L = W13("w13-l2", "Hissing Hollow", "geyser", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a vent in a pit: it lifts you out
L.fill(18, 24, 1, 2, '.'); geyser(L, 21, 1, period=2.4)
L.ground(25, 27, 8); L.fill(25, 27, 3, 7, '#')
L.gem_col(21.5, 3, 9); L.gem_row(25, 27, 8.8, 1)           # 7 + 3
L.ground(28, 60, 3)
L.e("checkpoint", 34, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(35, 48, 4.2, 2)                                  # 7
# Develop: a tall wall: vent, ledge, vent, ledge
geyser(L, 63, period=2.6)
L.ground(66, 70, 9); L.fill(66, 70, 3, 8, '#'); geyser(L, 69, 9, period=2.6, phase=0.5)
L.ground(72, 80, 15); L.fill(71, 80, 3, 14, '#')
L.gem_row(66, 68, 9.8, 1); L.gem_row(73, 79, 15.8, 2)      # 3 + 4
L.e("goldenApple", 76, 19, index=0)
L.gap(81, 92); L.gem_arc(80, 93, 14, 3, 7)                 # 7
L.ground(93, 140, 3)
L.e("checkpoint", 98, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(99, 126, 4.2, 2)                                 # 14
# Twist: vents over a lava gap: hop from puff to puff
L.gap(144, 186)
for k, x in enumerate((148, 158, 168, 178)): L.ground(x, x + 1, 3); geyser(L, x, period=0, h=4)
L.gem_arc(143, 149, 6, 2, 4); L.gem_arc(149, 159, 7.5, 2.5, 5); L.gem_arc(159, 169, 7.5, 2.5, 5); L.gem_arc(169, 179, 7.5, 2.5, 5); L.gem_arc(179, 188, 7, 2.5, 5)   # 24
L.e("moonShard", 163.5, 12)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 4)                                # 8
L.e("goldenApple", 173.5, 12, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up13(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 13-3 Coal Creek
L = W13("w13-l3", "Coal Creek", "geyser", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: hot coal patches to jump
for x in (18, 25, 32): L.fill(x, x + 1, 3, 3, 'x'); L.gem_arc(x - 2, x + 3, 4.6, 2.5, 4)   # 12
L.e("checkpoint", 40, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(41, 48, 4.2, 2)                                  # 4
# Develop: moving basalt plates over a lava gap, a vent at the end
L.gap(62, 92)
L.e("mover", 62, 3, w=3, axis="x", range=12, period=4.5)
L.ground(77, 79, 3)
L.e("mover", 80, 3, w=3, axis="x", range=9, period=4)
L.gem_row(63, 73, 4.6, 2); L.gem_row(81, 89, 4.6, 2)       # 6 + 5
L.ground(93, 140, 3)
L.e("checkpoint", 98, 3)
geyser(L, 104, period=0); L.ground(106, 112, 12); L.fill(106, 112, 3, 11, '#')
L.gem_row(107, 111, 12.8, 1); L.gem_col(104.5, 5, 11)      # 5 + 7
L.e("goldenApple", 109, 16, index=0)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(113, 126, 4.2, 2)                                # 7
# Twist: coals with vents between: ride the puffs over
L.fill(144, 184, 3, 3, 'x'); L.fill(144, 184, 0, 2, '#')
for x in (150, 162, 174): L.fill(x, x + 1, 3, 3, '#'); geyser(L, x, 4, period=0, h=4)
L.gem_arc(143, 151, 7, 2.5, 5); L.gem_arc(151, 163, 8, 3, 6); L.gem_arc(163, 175, 8, 3, 6); L.gem_arc(175, 186, 7.5, 2.5, 5)   # 22
L.e("moonShard", 168.5, 12)
L.ground(185, 240, 3)
L.e("checkpoint", 190, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(191, 224, 4.2, 4)                                # 9
L.e("goldenApple", 156.5, 12, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up13(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 13-4 Chimney Climb
L = W13("w13-l4", "Chimney Climb", "geyser", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a rock chimney: wall-kick up, a vent helps at the bottom
L.ground(18, 20, 3); geyser(L, 19, period=0, h=4)
L.ground(21, 23, 14); L.fill(21, 23, 3, 13, '#'); climb(L, 21, 7, 13)   # 4
L.ground(24, 40, 14); L.fill(24, 40, 3, 13, '#'); L.gem_row(25, 39, 14.8, 2)   # 8
L.e("goldenApple", 32, 18, index=0)
L.ground(41, 60, 3)
L.gem_arc(39, 46, 12, 2, 4)                                # 4
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: timed vents up a staircase of ledges
for k, x in enumerate((64, 72, 80)):                       # a solid staircase, each step too tall to jump
    L.ground(x, x + 7, 6 + k * 4); L.fill(x, x + 7, 3, 5 + k * 4, '#')
    if k < 2: geyser(L, x + 6, 6 + k * 4, period=2.6, phase=0.3 + k * 0.3)
    L.gem_row(x, x + 3, 6.8 + k * 4, 1)                    # 12
geyser(L, 62, period=2.6, phase=0.1)
L.ground(88, 92, 14); L.fill(88, 92, 3, 13, '#'); L.gem_row(88, 92, 14.8, 2)   # 3
L.gap(93, 104); L.gem_arc(92, 105, 13, 3, 7)               # 7
L.ground(105, 140, 3)
L.e("checkpoint", 108, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(109, 126, 4.2, 2)                                # 9
# Twist: vent, high ledge, vent on the ledge, then a long glide down
geyser(L, 143, period=0)
L.ground(145, 150, 11); L.fill(145, 150, 3, 10, '#'); geyser(L, 149, 11, period=0, h=5)
L.gap(151, 184)
L.gem_col(143.5, 5, 11); L.gem_row(145, 148, 11.8, 1); glide(L, 152, 17, 8, step=4)   # 7 + 4 + 8
L.e("moonShard", 165, 20)
L.ground(185, 240, 3)
L.e("checkpoint", 190, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(191, 224, 4.2, 4)                                # 9
L.e("goldenApple", 175, 17, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up13(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 13-5 Inside the Volcano
L = W13("w13-l5", "Inside the Volcano", "dark", 290)
L.extra = {"dark": True}
L.fill(0, L.W - 1, 18, L.H - 1, '#')
def lamp13(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
for x in (8, 30, 50, 64): lamp13(x)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: coal patches in the dark
for x in (18, 25, 32): L.fill(x, x + 1, 3, 3, 'x'); L.gem_arc(x - 2, x + 3, 4.6, 2.5, 4)   # 12
L.e("checkpoint", 42, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
L.gem_row(43, 54, 4.2, 2)                                  # 6
# Develop: a vent up to a crystal door on a high ledge
geyser(L, 70, period=0)
L.ground(72, 92, 11); L.fill(72, 92, 3, 10, '#'); L.fill(82, 82, 12, 17, '*')
L.gem_col(70.5, 5, 11); L.gem_row(73, 81, 11.8, 2); L.gem_row(83, 91, 11.8, 2)   # 7 + 5 + 5
L.e("goldenApple", 87, 15, index=0); lamp13(76, 11); lamp13(88, 11)
L.ground(93, 140, 3)
L.e("checkpoint", 98, 3); lamp13(104); lamp13(124)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(99, 126, 4.2, 2)                                 # 14
# Twist: vents over the lava, one after another
L.gap(144, 186)
for x in (148, 158, 168, 178): L.ground(x, x + 1, 3); geyser(L, x, period=0, h=4); lamp13(x, 3)
L.gem_arc(149, 159, 7.5, 2.5, 5); L.gem_arc(159, 169, 7.5, 2.5, 5); L.gem_arc(169, 179, 7.5, 2.5, 5)   # 15
L.e("moonShard", 163.5, 12)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3); lamp13(200); lamp13(220)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 4)                                # 8
L.e("goldenApple", 173.5, 12, index=1)
# Victory lap: a vent up to the exit ledge
geyser(L, 244, period=0)
L.ground(246, 288, 11); L.fill(246, 288, 3, 10, '#')
L.gem_col(244.5, 5, 11)                                    # 7
L.e("goldenApple", 262, 14.5, index=2)
lamp13(250, 11); lamp13(270, 11)
L.e("goal", 280, 11)
top_up13(L, [(x + 0.5, 11.8) for x in range(247, 278, 2)])
L.save()

# ---------------------------------------------------------------- 13-6 Ember Sky (sky, like 6-6)
L = W13("w13-sky", "Ember Sky", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar13(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a basalt column
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 9), (97, 10), (110, 9.5), (123, 10.5), (136, 9), (149, 10)):
    pillar13(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the basalt arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 13-7 Fire Dance
L = W13("w13-l6", "Fire Dance", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "ember"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop13(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop13(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop13(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop13(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()








# ---------------------------------------------------------------- 13-8 Puffy the Ember Drake
L = W13("w13-boss", "Puffy the Ember Drake", "boss", 48, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "drake"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="drake", x0=7, x1=47)
L.fill(12, 15, 7, 7, '='); L.fill(39, 42, 7, 7, '=')      # two basalt ledges
L.gem_arc(8, 18, 4, 4, 8); L.gem_arc(22, 32, 4, 4, 8); L.gem_arc(36, 46, 4, 4, 8)   # 24
L.gem_row(12, 15, 8.2, 1); L.gem_row(39, 42, 8.2, 1)       # 8
L.gem_row(24, 31, 11, 1)                                   # 8
L.e("goldenApple", 13.5, 11, index=0); L.e("goldenApple", 40.5, 11, index=1); L.e("goldenApple", 27.5, 12, index=2)
L.e("goal", 27, 3, locked=True)
L.save()


# ================================================================ WORLD 14
# Sleepy Ghost Manor (Act 3). New: sleepy ghosts you stand on (they wobble,
# then nod off and fade away for a moment), friendly ghosts that carry you
# (moving plates), and see-through walls: they look solid but you walk right
# through them, into secret rooms. Thorny roses are brambles.

def W14(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=14, theme="manor", **k)

def sleepy(L, x, y, w=3, period=4, phase=0, awake=2.6):
    L.e("sleepy", x, y, w=w, period=period, phase=phase, awake=awake)

def fake(L, x, y, w=2, h=4):
    L.e("fakeWall", x, y, w=w, h=h)

def top_up14(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)] + [(x + 0.5, 4.2) for x in range(201, 224, 2)])

# ---------------------------------------------------------------- 14-1 Sleepy Ghosts
L = W14("w14-l1", "Sleepy Ghosts", "sleepy", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: three sleepy ghosts over a gap: they nod off one after another
L.gap(18, 40)
for k, x in enumerate((21, 28, 35)): sleepy(L, x, 4, phase=0.65 - k * 0.15); L.gem_row(x, x + 2, 4.8, 1)   # 9
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: friendly ghosts carry you over a wide gap
L.gap(70, 104)
L.e("mover", 70, 3, w=3, axis="x", range=14, period=5)
L.ground(87, 89, 3)
L.e("mover", 90, 3, w=3, axis="x", range=11, period=4.5)
L.gem_row(71, 83, 4.6, 2); L.gem_row(91, 101, 4.6, 2)      # 7 + 6
L.e("goldenApple", 88, 8, index=0)
L.ground(105, 140, 3)
L.e("checkpoint", 108, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(109, 126, 4.2, 2)                                # 9
# Twist: sleepy ghosts rising like stairs to a high balcony
L.gap(144, 186)
for k, x in enumerate((147, 153, 159, 165)): sleepy(L, x, 4 + k * 2, phase=0.65 - k * 0.15); L.gem_row(x, x + 2, 4.8 + k * 2, 1)   # 12
L.ground(171, 179, 11); L.fill(171, 179, 3, 10, '#'); L.gem_row(172, 178, 11.8, 2)   # 4
L.gem_arc(179, 188, 10, 2, 6)                              # 6
L.e("moonShard", 175, 15)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 162, 13, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up14(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 14-2 Secret Passages
L = W14("w14-l2", "Secret Passages", "fakewall", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: the way on looks blocked, but the wall is see-through
L.fill(18, 30, 8, 14, '#'); fake(L, 18, 3, 2, 5)
L.gem_row(20, 29, 4.2, 2)                                  # 5
L.e("checkpoint", 36, 3)
L.e("rainbowGate", 54, 3)                                  # bubbles at 46-50
L.gem_row(37, 44, 4.2, 2)                                  # 4
# Develop: a secret room under the floor, behind a fake wall
L.ground(58, 100, 6); L.fill(58, 100, 3, 5, '#')
L.fill(58, 100, 3, 4, '.'); fake(L, 58, 3, 1, 3); fake(L, 100, 3, 1, 3)   # a secret tunnel through the block; both doors are see-through
L.gem_row(60, 89, 3.8, 2); L.gem_row(59, 99, 6.8, 3)       # 15 + 14
L.e("goldenApple", 86, 4, index=0)
L.ground(101, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: sleepy ghosts up to a balcony; the moon shard is in a hidden attic
L.gap(144, 172)
for k, x in enumerate((147, 154, 161)): sleepy(L, x, 5 + k * 2, phase=0.65 - k * 0.15); L.gem_row(x, x + 2, 5.8 + k * 2, 1)   # 9
L.ground(167, 190, 10); L.fill(167, 190, 3, 9, '#')
L.fill(176, 188, 13, 16, '#'); L.fill(176, 187, 13, 15, '.'); fake(L, 176, 13, 1, 3)
L.e("moonShard", 182, 13.6); L.gem_row(178, 186, 13.8, 2)  # 5
L.ground(191, 240, 3)
L.gem_row(168, 175, 10.8, 2)                               # 4
L.e("checkpoint", 194, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(195, 224, 4.2, 3)                                # 10
L.e("goldenApple", 170, 14, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up14(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 14-3 Haunted Hall
L = W14("w14-l3", "Haunted Hall", "sleepy", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: creaky floorboards (they crumble) over a gap
L.gap(18, 36)
for x in (19, 24, 29): L.fill(x, x + 2, 2, 2, 'c'); L.gem_row(x, x + 2, 3.8, 1)   # 9
L.fill(34, 36, 2, 2, 'c')
L.e("checkpoint", 42, 3)
L.e("rainbowGate", 60, 3)                                  # bubbles at 52-56
L.gem_row(43, 50, 4.2, 2)                                  # 4
# Develop: thorny roses with friendly ghosts above
L.fill(64, 100, 3, 3, 'x'); L.fill(64, 100, 0, 2, '#')
L.e("mover", 64, 6, w=3, axis="x", range=15, period=5)
L.fill(81, 85, 3, 3, '.'); L.ground(81, 85, 3); L.fill(81, 85, 0, 2, '#')   # a safe rug between the roses
L.e("mover", 86, 6, w=3, axis="x", range=11, period=4.5)
L.gem_row(65, 79, 7.6, 2); L.gem_row(86, 99, 7.6, 2)       # 8 + 7
L.e("goldenApple", 83.5, 9, index=0)
L.ground(101, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: sleepy ghosts with crumbly boards in between
L.gap(144, 183)
sleepy(L, 147, 4, phase=0.65, awake=3.2); L.fill(153, 155, 3, 3, "c"); sleepy(L, 159, 4, phase=0.5, awake=3.2); L.fill(165, 167, 3, 3, "c"); sleepy(L, 171, 4, phase=0.35, awake=3.2); L.fill(177, 179, 3, 3, 'c')
for x in (147, 153, 159, 165, 171, 177): L.gem_row(x, x + 2, 4.8, 1)   # 18
L.e("moonShard", 166, 9)
L.ground(184, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 160, 9, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up14(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 14-4 Creaky Attic
L = W14("w14-l4", "Creaky Attic", "fakewall", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a tall chimney to wall-kick up, a secret room at the top
L.ground(18, 20, 3); L.ground(21, 23, 13); L.fill(21, 23, 3, 12, '#'); climb(L, 21, 4, 12)   # 5
L.ground(24, 44, 13); L.fill(24, 44, 3, 12, '#')
L.fill(32, 42, 13, 17, '#'); L.fill(32, 42, 13, 15, '.'); fake(L, 32, 13, 1, 3); fake(L, 42, 13, 1, 3)   # an attic room with see-through doors
L.gem_row(25, 31, 13.8, 2); L.gem_row(34, 40, 13.8, 1)     # 4 + 7
L.e("goldenApple", 37, 14.5, index=0)
L.ground(45, 64, 3)
L.gem_arc(44, 50, 12, 2, 4)                                # 4
L.e("checkpoint", 50, 3)
L.e("rainbowGate", 62, 3)                                  # bubbles at 54-58
# Develop: sleepy ghosts over thorny roses, a see-through wall on the far side
L.fill(68, 100, 3, 3, 'x'); L.fill(68, 100, 0, 2, '#')
for k, x in enumerate((70, 77, 84, 91)): sleepy(L, x, 6, phase=0.65 - k * 0.15); L.gem_row(x, x + 2, 6.8, 1)   # 12
L.ground(101, 140, 3)
L.fill(104, 114, 7, 12, '#'); fake(L, 104, 3, 2, 4)                 # looks like a wall, but walk right through
L.e("checkpoint", 116, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(103, 126, 4.2, 2)                                # 12
# Twist: friendly ghosts up and down
L.gap(144, 186)
L.e("mover", 146, 3, w=3, axis="y", range=6, period=4)
L.ground(152, 156, 9); L.fill(152, 156, 3, 8, '#')
L.e("mover", 158, 9, w=3, axis="x", range=13, period=4.5)
L.ground(174, 176, 9)
L.e("mover", 179, 3, w=3, axis="y", range=6, period=4, phase=0.5)
L.gem_col(147.5, 5, 9); L.gem_row(152, 156, 9.8, 1); L.gem_row(159, 171, 10.6, 2)   # 5 + 5 + 7
L.e("moonShard", 165, 14)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 175, 13, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up14(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 14-5 The Cellar
L = W14("w14-l5", "The Cellar", "dark", 290)
L.extra = {"dark": True}
L.fill(0, L.W - 1, 16, L.H - 1, '#')
def lamp14(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
for x in (8, 30, 50, 64): lamp14(x)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: sleepy ghosts glow a little in the dark
L.gap(18, 40)
for k, x in enumerate((21, 28, 35)): sleepy(L, x, 4, phase=0.65 - k * 0.15); L.gem_row(x, x + 2, 4.8, 1)   # 9
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: see-through walls and crystal doors
for x in (72, 84): fake(L, x, 3, 1, 12); L.fill(x + 6, x + 6, 3, 15, '*'); L.gem_arc(x + 3, x + 9, 4.2, 2, 3)   # 6
L.gem_row(70, 96, 4.2, 4)                                  # 7
L.ground(97, 140, 3)
L.e("checkpoint", 100, 3); lamp14(106); lamp14(124)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(101, 126, 4.2, 2)                                # 13
L.e("goldenApple", 81, 8, index=0)
# Twist: a hidden treasure room behind a see-through wall
L.fill(150, 166, 3, 15, '#'); L.fill(150, 166, 3, 8, '.'); fake(L, 150, 3, 2, 6); fake(L, 165, 3, 2, 6)   # a treasure room you walk into
L.e("moonShard", 160, 3.6); L.gem_row(153, 163, 3.8, 1.5)  # 8
L.e("goldenApple", 158, 7, index=1)
for x in (146, 170, 184): lamp14(x)
L.e("checkpoint", 172, 3)
L.e("rainbowGate", 222, 3)                                 # bubbles at 214-218
L.gem_row(173, 210, 4.2, 3)                                # 13
# Victory lap: ghosts carry you to the exit
L.gap(228, 252); L.e("mover", 228, 3, w=3, axis="x", range=21, period=6)
L.gem_row(229, 249, 4.6, 2)                                # 11
L.ground(253, 288, 3)
L.e("goldenApple", 262, 8, index=2)
lamp14(256); lamp14(276)
L.e("goal", 280, 3)
top_up14(L, [(x + 0.5, 4.2) for x in range(254, 278, 2)])
L.save()

# ---------------------------------------------------------------- 14-6 Bat Flight (sky, like 6-6)
L = W14("w14-sky", "Bat Flight", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar14(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a chimney stack
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 10.5), (97, 9.5), (110, 9), (123, 10), (136, 10.5), (149, 9)):
    pillar14(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the stone arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 14-7 Spooky Shuffle
L = W14("w14-l6", "Spooky Shuffle", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "manor"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop14(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop14(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop14(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop14(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()









# ---------------------------------------------------------------- 14-8 Grandpa Snooze
L = W14("w14-boss", "Grandpa Snooze", "boss", 36, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "puff"}
L.fill(2, 4, 3, 3, 'x')                                    # the thorny roses the yawn pushes you toward
L.e("spawn", 9, 3); L.e("checkpoint", 9, 3)
L.e("boss", 30, 3, kind="puff", look="ghost", x0=5, x1=35)
L.fill(12, 15, 8, 8, '='); L.fill(19, 22, 8, 8, '=')       # two bookshelf ledges
L.gem_arc(6, 14, 4, 4, 8); L.gem_arc(15, 24, 4, 4, 8)     # 16
L.gem_row(12, 15, 9.2, 1); L.gem_row(19, 22, 9.2, 1)       # 8
L.gem_row(9, 25, 12, 1.5)                                  # 11
L.e("goldenApple", 13.5, 12.8, index=0); L.e("goldenApple", 20.5, 12.8, index=1); L.e("goldenApple", 30, 9.5, index=2)
L.e("goal", 22, 3, locked=True)
L.top_up([(x + 0.5, 4.2) for x in range(6, 26)])
L.save()


# ================================================================ WORLD 15
# Silver Lake (the end of Act 3). New: magic mirrors. Run through one and the
# world flips between the sun side and the moon side: gold blocks are solid on
# the sun side, silver blocks on the moon side. Every level starts on the sun
# side. Reeds are brambles.

def W15(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=15, theme="lake", **k)

def mirror(L, x, y=3, h=3.2):
    L.e("mirror", x, y, h=h)

def sunb(L, x, y, w=1, h=1):
    L.e("swBlock", x, y, w=w, h=h, color="sun")

def moonb(L, x, y, w=1, h=1):
    L.e("swBlock", x, y, w=w, h=h, color="moon")

def top_up15(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)] + [(x + 0.5, 4.2) for x in range(201, 224, 2)])

# ---------------------------------------------------------------- 15-1 Mirror, Mirror
L = W15("w15-l1", "Mirror, Mirror", "mirror", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a gold wall blocks the way: run through the mirror and it opens,
# and a silver bridge appears over the gap
mirror(L, 15)                                              # -> moon side
sunb(L, 20, 3, 2, 10)
L.gap(26, 36); moonb(L, 26, 2, 11, 1)
L.gem_row(26, 36, 3.8, 2)                                  # 6
L.ground(37, 60, 3)
mirror(L, 40)                                              # -> sun side
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(41, 48, 4.2, 2)                                  # 4
# Develop: a gold bridge, a mirror on an island, then a silver bridge
L.gap(64, 90)
sunb(L, 64, 2, 12, 1); L.ground(76, 78, 3); mirror(L, 77); moonb(L, 79, 2, 12, 1)   # -> moon side
L.gem_row(64, 75, 3.8, 2); L.gem_row(79, 90, 3.8, 2)       # 6 + 6
L.e("goldenApple", 77.5, 8.5, index=0)
L.ground(91, 140, 3)
mirror(L, 94)                                              # -> sun side
L.e("checkpoint", 98, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(99, 126, 4.2, 2)                                 # 14
# Twist: mirror after mirror over a long gap
L.gap(144, 186)
sunb(L, 144, 2, 9, 1); L.ground(153, 154, 3); mirror(L, 153)   # -> moon
moonb(L, 155, 2, 9, 1); L.ground(164, 165, 3); mirror(L, 164)  # -> sun
sunb(L, 166, 2, 9, 1); L.ground(175, 176, 3); mirror(L, 175)   # -> moon
moonb(L, 177, 2, 10, 1)
for x0 in (144, 155, 166, 177): L.gem_row(x0, x0 + 8, 3.8, 2)   # 20
L.e("moonShard", 165, 9)
L.ground(187, 240, 3)
mirror(L, 190)                                             # -> sun
L.e("checkpoint", 194, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(195, 224, 4.2, 3)                                # 10
L.e("goldenApple", 159, 8, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up15(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 15-2 Two Sides
L = W15("w15-l2", "Two Sides", "mirror", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: silver steps up to a ledge appear only on the moon side
mirror(L, 15)                                              # -> moon
for k, x in enumerate((19, 23, 27)): moonb(L, x, 3 + k * 2, 3, 1); L.gem_row(x, x + 2, 4.8 + k * 2, 1)   # 9
L.ground(31, 40, 9); L.fill(31, 40, 3, 8, '#'); mirror(L, 36, 9)   # -> sun
L.gem_row(31, 35, 9.8, 2)                                  # 3
L.e("goldenApple", 38, 13, index=0)
L.ground(41, 60, 3)
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: the lake: swim across, a gold wall in the water opens on the moon side
L.fill(64, 96, 1, 2, '.'); L.e("water", 64, 0, w=33, h=3); L.fill(64, 96, 0, 0, '#')
mirror(L, 62)                                              # -> moon
sunb(L, 80, 1, 1, 12)
L.gem_row(66, 94, 2.2, 2)                                  # 15
L.ground(97, 140, 3)
mirror(L, 100)                                             # -> sun
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: reeds below; gold and silver ledges in a zigzag, mirrors on them
L.fill(144, 186, 3, 3, 'x'); L.fill(144, 186, 0, 2, '#')
sunb(L, 145, 5, 4, 1)
L.ground(150, 151, 6); L.fill(150, 151, 4, 5, '#'); mirror(L, 150, 6)      # posts hold the mirrors (never a block: it would vanish under you)
moonb(L, 153, 7, 4, 1)
L.ground(158, 159, 8); L.fill(158, 159, 4, 7, '#'); mirror(L, 158, 8)
sunb(L, 161, 7, 4, 1)
L.ground(166, 167, 6); L.fill(166, 167, 4, 5, '#'); mirror(L, 166, 6)
moonb(L, 169, 5, 4, 1); moonb(L, 175, 4, 12, 1)
for x0, y, n in ((145, 5, 4), (150, 6, 2), (153, 7, 4), (158, 8, 2), (161, 7, 4), (166, 6, 2), (169, 5, 4)): L.gem_row(x0, x0 + n - 1, y + 0.8, 1)   # 22
L.e("moonShard", 158.5, 12)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 4)                                # 8
L.e("goldenApple", 162, 12, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up15(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 15-3 Birch Grove
L = W15("w15-l3", "Birch Grove", "mirror", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: reeds to hop
for x in (18, 25, 32): L.fill(x, x + 1, 3, 3, 'x'); L.gem_arc(x - 2, x + 3, 4.6, 2.5, 4)   # 12
L.e("checkpoint", 40, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(41, 48, 4.2, 2)                                  # 4
# Develop: a birch wall to wall-kick, a mirror on top, a silver bridge down
L.ground(64, 66, 3); L.ground(67, 69, 12); L.fill(67, 69, 3, 11, '#'); climb(L, 67, 4, 11)   # 5
L.ground(70, 74, 12); L.fill(70, 74, 3, 11, '#'); mirror(L, 72, 12)   # -> moon
L.gap(75, 100)
for k, x in enumerate((76, 82, 88, 94)): moonb(L, x, 10 - k * 2, 4, 1); L.gem_row(x, x + 3, 10.8 - k * 2, 1)   # 16
L.e("goldenApple", 86, 14, index=0)
L.ground(101, 140, 3)
mirror(L, 104)                                             # -> sun
L.e("checkpoint", 108, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(109, 126, 4.2, 2)                                # 9
# Twist: crumbly boards and mirrors together
L.gap(144, 186)
L.fill(145, 147, 2, 2, 'c'); L.ground(150, 151, 3); mirror(L, 150)   # -> moon
moonb(L, 153, 2, 5, 1); L.fill(160, 162, 2, 2, 'c'); L.ground(165, 166, 3); mirror(L, 165)   # -> sun
sunb(L, 168, 2, 5, 1); L.fill(175, 177, 2, 2, 'c'); L.fill(180, 182, 2, 2, 'c')
for x0, n in ((145, 3), (153, 5), (160, 3), (168, 5), (175, 3), (180, 3)): L.gem_row(x0, x0 + n - 1, 3.8, 1)   # 22
L.e("moonShard", 163, 9)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 157, 8, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up15(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 15-4 Reflections
L = W15("w15-l4", "Reflections", "mirror", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a gold roof and a silver floor: which side do you need?
L.gap(18, 40)
mirror(L, 15)                                              # -> moon
moonb(L, 18, 2, 23, 1); sunb(L, 26, 3, 2, 8); sunb(L, 33, 3, 2, 8)
L.gem_row(18, 40, 3.8, 3)                                  # 8
L.ground(41, 60, 3)
mirror(L, 44)                                              # -> sun
L.e("checkpoint", 48, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(49, 54, 4.2, 2)                                  # 3
# Develop: a moving plate between two mirrors
L.gap(64, 96)
L.e("mover", 64, 3, w=3, axis="x", range=12, period=4.5)
L.ground(79, 81, 3); mirror(L, 80)                         # -> moon
moonb(L, 82, 2, 15, 1)
L.gem_row(65, 75, 4.6, 2); L.gem_row(82, 96, 3.8, 2)       # 6 + 8
L.e("goldenApple", 80.5, 8.5, index=0)
L.ground(97, 140, 3)
mirror(L, 100)                                             # -> sun
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: a mirror in the middle of a jump: flip in mid-air
L.gap(144, 186)
sunb(L, 144, 2, 8, 1); mirror(L, 156, 3, 6)                # -> moon (jump through it)
moonb(L, 160, 2, 8, 1); L.ground(168, 169, 3); mirror(L, 172, 3, 6)   # -> sun
sunb(L, 176, 2, 11, 1)
L.gem_row(144, 151, 3.8, 2); L.gem_arc(151, 160, 6, 2.5, 5); L.gem_row(160, 167, 3.8, 2); L.gem_arc(169, 176, 6, 2.5, 4); L.gem_row(176, 186, 3.8, 2)   # 4+5+4+4+6
L.e("moonShard", 156.5, 11)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 172.5, 11, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up15(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 15-5 Moonlit Shore
L = W15("w15-l5", "Moonlit Shore", "dark", 290)
L.extra = {"dark": True}
L.fill(0, L.W - 1, 16, L.H - 1, '#')
def lamp15(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
for x in (8, 44, 64): lamp15(x)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: the mirror opens the way in the dark
mirror(L, 15)                                              # -> moon
sunb(L, 20, 3, 2, 13)
L.gap(26, 36); moonb(L, 26, 2, 11, 1)
L.gem_row(26, 36, 3.8, 2)                                  # 6
L.ground(37, 60, 3)
mirror(L, 40)                                              # -> sun
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 64, 3)                                  # bubbles at 56-60
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: crystal doors and a gold bridge
L.gap(70, 92); sunb(L, 70, 2, 23, 1)
for x in (76, 86): L.fill(x, x, 3, 15, '*'); L.gem_arc(x - 3, x + 3, 4.2, 2, 3)   # 6
L.gem_row(70, 92, 3.8, 3)                                  # 8
L.ground(93, 140, 3)
L.e("checkpoint", 98, 3); lamp15(104); lamp15(124)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(99, 126, 4.2, 2)                                 # 14
L.e("goldenApple", 81, 8, index=0)
# Twist: a treasure room behind a silver wall (open on the sun side) on a ledge
L.fill(150, 160, 7, 13, '#'); L.fill(151, 159, 8, 11, '.'); L.fill(150, 150, 8, 11, '.'); L.fill(160, 160, 8, 11, '.'); moonb(L, 150, 8, 1, 4)
L.fill(144, 146, 5, 5, '=')
L.e("moonShard", 155, 8.6); L.gem_row(151, 159, 8.8, 1.5)  # 6
L.e("goldenApple", 155, 14.5, index=1)
for x in (144, 166, 184): lamp15(x)
L.e("checkpoint", 168, 3)
L.e("rainbowGate", 222, 3)                                 # bubbles at 214-218
L.gem_row(169, 210, 4.2, 3)                                # 14
# Victory lap: mirror and a silver bridge to the exit
mirror(L, 226)                                             # -> moon
L.gap(230, 250); moonb(L, 230, 2, 21, 1)
L.gem_row(230, 250, 3.8, 2)                                # 11
L.ground(251, 288, 3)
L.e("goldenApple", 262, 8, index=2)
lamp15(256); lamp15(276)
L.e("goal", 280, 3)
top_up15(L, [(x + 0.5, 4.2) for x in range(252, 278, 2)])
L.save()

# ---------------------------------------------------------------- 15-6 Swan Flight (sky, like 6-6)
L = W15("w15-sky", "Swan Flight", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar15(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a birch trunk
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 9.5), (97, 9), (110, 10), (123, 10.5), (136, 9.5), (149, 10)):
    pillar15(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the silver arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 15-7 Moonlight Sonata
L = W15("w15-l6", "Moonlight Sonata", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "lake"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop15(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop15(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop15(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop15(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()










# ---------------------------------------------------------------- 15-8 Glimmerfin
L = W15("w15-boss", "Glimmerfin", "boss", 40, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "fish"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="fish", x0=7, x1=39)
L.fill(11, 14, 8, 8, '='); L.fill(32, 35, 8, 8, '=')      # two driftwood ledges
L.gem_arc(8, 17, 4, 4, 8); L.gem_arc(18, 27, 4, 4, 8); L.gem_arc(28, 37, 4, 4, 8)   # 24
L.gem_row(11, 14, 9.2, 1); L.gem_row(32, 35, 9.2, 1)       # 8
L.gem_row(19, 26, 12, 1)                                   # 8
L.e("goldenApple", 12.5, 12, index=0); L.e("goldenApple", 33.5, 12, index=1); L.e("goldenApple", 22.5, 14, index=2)
L.e("goal", 22, 3, locked=True)
L.save()


# ================================================================ WORLD 16
# Dreamy Clouds (Act 4 begins). New: dream bubbles flip gravity. A pink bubble
# (arrow up) makes Sparklemane fall UP and run along the ceiling; a blue bubble
# (arrow down) puts her the right way up. While upside down, Jump jumps "down"
# from the ceiling. Ceilings are rows 10-11; a hole in the ceiling is a pit.
# Upside-down stretches use only plain ground and brambles (no movers, water,
# bouncy or crumbly clouds).

def W16(lid, name, gimmick, W, **k):
    L = Level(lid, name, gimmick, W, world=16, theme="dream", **k)
    L.ceils = []
    plain = L.save
    def save():   # (ground() and gap() clear the columns above them, so ceilings go back in last)
        for x0, x1, y in L.ceils: L.fill(x0, x1, y, y + 1, '#')
        plain()
    L.save = save
    return L

def orb(L, x, up=True):
    # pink orbs sit on the floor; blue orbs hang just under the ceiling
    L.e("flipOrb", x, 3 if up else 8.6, dir="up" if up else "down")

def ceil(L, x0, x1, y=10):
    L.fill(x0, x1, y, y + 1, '#'); L.ceils.append((x0, x1, y))

UPY = 9.2   # gem height along the ceiling (where Sparklemane is when upside down)

def top_up16(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)] + [(x + 0.5, 4.2) for x in range(201, 224, 2)])

# ---------------------------------------------------------------- 16-1 Upside Down
L = W16("w16-l1", "Upside Down", "flip", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: fall up, run along the ceiling over a gap, come back down
L.ground(0, 22, 3); ceil(L, 14, 46)
orb(L, 17, True)
L.gem_row(19, 41, UPY, 2)                                  # 12
orb(L, 42, False)
L.ground(35, 60, 3)
L.e("checkpoint", 48, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(49, 54, 4.2, 2)                                  # 3
# Develop: holes in the ceiling to jump over
L.ground(61, 64, 3); orb(L, 62, True)
ceil(L, 60, 71); ceil(L, 76, 85); ceil(L, 90, 100)
L.gem_row(64, 70, UPY, 2); L.gem_arc(71, 76, UPY, -2, 3); L.gem_row(77, 84, UPY, 2); L.gem_arc(85, 90, UPY, -2, 3); L.gem_row(91, 96, UPY, 2)   # 4+3+4+3+3
orb(L, 98, False)
L.e("goldenApple", 81, 6.5, index=0)
L.ground(98, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: brambles hanging from the ceiling, a pit below
L.ground(141, 144, 3); orb(L, 142, True)
ceil(L, 141, 188)
for x in (152, 162, 172): L.fill(x, x + 1, 9, 9, 'x'); L.gem_arc(x - 2, x + 3, UPY, -2.5, 4)   # 12
L.gem_row(145, 149, UPY, 2); L.gem_row(176, 184, UPY, 2)   # 3 + 5
L.e("moonShard", 167, 6)
orb(L, 186, False)
L.ground(186, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 4)                                # 8
L.e("goldenApple", 157, 6.5, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up16(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 16-2 Pillow Fort
L = W16("w16-l2", "Pillow Fort", "flip", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a pillow wall blocks the floor: go over it on the ceiling
L.ground(0, 60, 3); ceil(L, 16, 44)
orb(L, 18, True)
L.fill(26, 30, 3, 7, '#')                                  # the pillow wall (room to pass under the ceiling)
L.gem_row(20, 24, UPY, 2); L.gem_row(32, 40, UPY, 2)       # 3 + 5
orb(L, 41, False)
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: ceiling steps going up and down (the ceiling is the floor now)
L.ground(61, 64, 3); orb(L, 62, True)
ceil(L, 60, 70); ceil(L, 71, 78, 9); ceil(L, 79, 86, 8); ceil(L, 87, 94, 9); ceil(L, 95, 100)
for x0, y in ((63, 10), (71, 9), (79, 8), (87, 9), (95, 10)): L.gem_row(x0, x0 + 5, y - 0.8, 2)   # 15
L.e("goldenApple", 82, 5.5, index=0)
orb(L, 99, False)
L.ground(99, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: flip, flip back, flip again: floor and ceiling take turns
L.ground(141, 150, 3); orb(L, 146, True)
ceil(L, 144, 160); orb(L, 158, False)
L.ground(158, 166, 3); orb(L, 164, True)
ceil(L, 162, 178); orb(L, 176, False)
L.ground(176, 240, 3)
L.gem_row(148, 156, UPY, 2); L.gem_row(159, 163, 4.2, 2); L.gem_row(166, 174, UPY, 2)   # 5 + 3 + 5
L.e("moonShard", 161, 7)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(180, 224, 4.2, 3)                                # 15
L.e("goldenApple", 170, 6, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up16(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 16-3 Sweet Dreams
L = W16("w16-l3", "Sweet Dreams", "flip", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: brambles on the floor, a safe ceiling above
L.ground(0, 60, 3); ceil(L, 16, 44)
L.fill(22, 38, 3, 3, 'x')
orb(L, 18, True)
L.gem_row(20, 40, UPY, 2)                                  # 11
orb(L, 41, False)
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: a normal jump-and-run over cloud steps
for k, x in enumerate((64, 69, 74)): L.fill(x, x + 3, 3, 3 + k, '#'); L.gem_row(x, x + 2, 4.8 + k, 1)   # 9
L.gap(78, 84)
L.e("goldenApple", 81, 9, index=0)
L.ground(85, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: upside down with holes AND brambles
L.ground(141, 144, 3); orb(L, 142, True)
ceil(L, 141, 160); ceil(L, 165, 175); ceil(L, 180, 190)
L.fill(152, 153, 9, 9, 'x'); L.fill(170, 171, 9, 9, 'x')
L.gem_row(145, 150, UPY, 2); L.gem_arc(150, 155, UPY, -2.5, 3); L.gem_arc(159, 166, UPY, -2, 4); L.gem_arc(168, 173, UPY, -2.5, 3); L.gem_arc(174, 181, UPY, -2, 4)   # 3+3+4+3+4
L.e("moonShard", 162.5, 6.5)
orb(L, 188, False)
L.ground(188, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 177.5, 6.5, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up16(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 16-4 Topsy-Turvy
L = W16("w16-l4", "Topsy-Turvy", "flip", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: the floor ends; flip up to cross on the ceiling, then wings work upside down too
L.ground(0, 20, 3); orb(L, 17, True)
ceil(L, 14, 30); ceil(L, 36, 46)
L.gem_row(19, 29, UPY, 2); L.gem_arc(30, 36, UPY, -2.5, 4); L.gem_row(37, 41, UPY, 2)   # 6+4+3
orb(L, 43, False)
L.ground(43, 60, 3)
L.e("checkpoint", 48, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(49, 54, 4.2, 2)                                  # 3
# Develop: wall-kick up a pillow tower to reach a pink bubble at the top
L.ground(61, 66, 3); L.fill(67, 69, 3, 9, '#'); climb(L, 67, 4, 9)   # 5
ceil(L, 60, 96, 12)
L.e("flipOrb", 71, 10, dir="up")
L.gem_row(72, 94, 10.2, 2)                                 # 12
L.e("flipOrb", 94, 10.6, dir="down")
L.gap(70, 96)
L.e("goldenApple", 82, 7, index=0)
L.ground(97, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: two long holes in the ceiling: jump (down) and flap across
L.ground(141, 144, 3); orb(L, 142, True)
ceil(L, 141, 158); ceil(L, 165, 172); ceil(L, 179, 190)
L.gem_row(145, 156, UPY, 2); L.gem_arc(158, 165, UPY, -2.5, 4); L.gem_arc(172, 179, UPY, -2.5, 4)   # 6+4+4
L.e("moonShard", 168.5, 7)
orb(L, 188, False)
L.ground(188, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 4)                                # 8
L.e("goldenApple", 175.5, 6.5, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up16(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 16-5 Night Light
L = W16("w16-l5", "Night Light", "dark", 290)
L.extra = {"dark": True}
def lamp16(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: in the dark, glowing bubbles show the way up and down
L.ground(0, 22, 3); ceil(L, 14, 46); orb(L, 17, True)
for x in (8, 48): lamp16(x)
L.gem_row(19, 41, UPY, 2)                                  # 12
orb(L, 42, False)
L.ground(35, 60, 3)
L.e("checkpoint", 48, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(49, 54, 4.2, 2)                                  # 3
# Develop: crystal doors on the floor: go around them on the ceiling
L.ground(61, 100, 3); ceil(L, 64, 96)
for x in (72, 84): L.fill(x, x, 3, 7, '*')
orb(L, 66, True); orb(L, 94, False)
L.gem_row(68, 92, UPY, 2)                                  # 13
lamp16(62); lamp16(98)
L.e("goldenApple", 78, 6, index=0)
L.ground(100, 140, 3)
L.e("checkpoint", 104, 3); lamp16(110); lamp16(130)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: a ceiling with holes in the dark
L.ground(141, 144, 3); orb(L, 142, True)
ceil(L, 141, 160); ceil(L, 165, 190)
L.gem_row(145, 158, UPY, 2); L.gem_arc(159, 167, UPY, -2.5, 5); L.gem_row(169, 183, UPY, 2)   # 7+5+8
L.e("moonShard", 163, 6.5)
orb(L, 188, False)
L.ground(188, 288, 3)
for x in (150, 175, 196, 220, 256, 276): lamp16(x)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 156, 6, index=1)
L.e("goldenApple", 262, 8, index=2)
L.e("goal", 280, 3)
top_up16(L, [(x + 0.5, 4.2) for x in range(242, 278, 2)])
L.save()

# ---------------------------------------------------------------- 16-6 Pillow Flight (sky, like 6-6)
L = W16("w16-sky", "Pillow Flight", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar16(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a pillow tower
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 10), (97, 10.5), (110, 9.5), (123, 9), (136, 10), (149, 10.5)):
    pillar16(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the dream arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 16-7 Lullaby Run
L = W16("w16-l6", "Lullaby Run", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "dream"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop16(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop16(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop16(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop16(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()











# ---------------------------------------------------------------- 16-8 Dozy the Dream Sheep
L = W16("w16-boss", "Dozy the Dream Sheep", "boss", 48, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "sheep"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="sheep", x0=7, x1=47)
L.fill(12, 15, 7, 7, '='); L.fill(39, 42, 7, 7, '=')      # two pillow ledges
L.gem_arc(8, 18, 4, 4, 8); L.gem_arc(22, 32, 4, 4, 8); L.gem_arc(36, 46, 4, 4, 8)   # 24
L.gem_row(12, 15, 8.2, 1); L.gem_row(39, 42, 8.2, 1)       # 8
L.gem_row(24, 31, 11, 1)                                   # 8
L.e("goldenApple", 13.5, 11, index=0); L.e("goldenApple", 40.5, 11, index=1); L.e("goldenApple", 27.5, 12, index=2)
L.e("goal", 27, 3, locked=True)
L.save()


# ================================================================ WORLD 17
# Toybox Tower. New: wind-up toy cars (stand still until you hop on, then
# drive to the end; left alone they drive back home), jack-in-the-boxes (stand
# on the lid: when it wobbles it is about to pop you up high) and toy blocks
# (the crumble tiles look like coloured blocks here). Marbles are brambles.

def W17(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=17, theme="toybox", **k)

def car(L, x, y=3, range=12, w=3, period=3):
    L.e("mover", x, y, w=w, axis="wind", range=range, period=period)

def jack(L, x, y=3, period=2.6, phase=0):
    # the box fills tile (x, y); stand on its lid at y + 1
    L.fill(x, x, y, y, '#'); L.e("jack", x, y + 1, period=period, phase=phase)

def blocks(L, x0, x1, y=2):
    # toy blocks in 3-wide pieces with a solid post between them (a crumble
    # group falls all at once, and a 1-tile gap would be a trap)
    for x in range(x0, x1 + 1, 4):
        L.fill(x, min(x + 2, x1), y, y, 'c')
        if x + 3 <= x1: L.fill(x + 3, x + 3, 0, y, '#')

def top_up17(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)] + [(x + 0.5, 4.2) for x in range(201, 224, 2)])

# ---------------------------------------------------------------- 17-1 Wind-Up Cars
L = W17("w17-l1", "Wind-Up Cars", "toys", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a toy car waits at the edge of a gap: hop on and it drives you over
L.gap(19, 36); car(L, 19, 3, range=14)
L.gem_row(21, 35, 4.6, 2)                                  # 8
L.ground(37, 60, 3)
L.e("checkpoint", 42, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(43, 54, 4.2, 2)                                  # 6
# Develop: a jack-in-the-box throws you up to a shelf
jack(L, 66, 3)
L.ground(70, 92, 12); L.fill(70, 92, 3, 11, '#')
L.gem_col(66.5, 6, 11); L.gem_row(71, 90, 12.8, 2)         # 5 + 10
L.e("goldenApple", 81, 16, index=0)
L.ground(93, 140, 3)
L.e("checkpoint", 98, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(99, 126, 4.2, 2)                                 # 14
# Twist: toy blocks, a car, toy blocks again over a pit
L.gap(144, 186)
blocks(L, 145, 155); car(L, 156, 3, range=17); blocks(L, 177, 186)
L.gem_row(145, 155, 3.8, 2); L.gem_row(160, 175, 3.6, 2); L.gem_row(177, 186, 3.8, 2)   # 6 + 8 + 5
L.e("moonShard", 167, 8)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 150, 7, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up17(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 17-2 Jack in the Box
L = W17("w17-l2", "Jack in the Box", "toys", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: up the shelves with jack-in-the-boxes
jack(L, 18, 3)
L.ground(22, 30, 10); L.fill(22, 30, 3, 9, '#'); jack(L, 27, 10, phase=0.5)
L.ground(31, 40, 17); L.fill(31, 40, 3, 16, '#')
L.gem_col(18.5, 6, 10); L.gem_row(22, 26, 10.8, 2); L.gem_row(32, 39, 17.8, 2)   # 4 + 3 + 4
L.e("goldenApple", 36, 21, index=0)
L.ground(41, 60, 3)
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(47, 54, 4.2, 2)                                  # 4
# Develop: a jack in a pit throws you over a tall block wall
L.fill(72, 75, 3, 10, '#')
jack(L, 68, 3)
L.gem_arc(68, 80, 9, 6, 7)                                 # 7
L.ground(76, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(80, 126, 4.2, 2)                                 # 24
# Twist: jacks on little posts over marbles
L.fill(144, 183, 3, 3, 'x'); L.fill(144, 183, 0, 2, '#')
for k, x in enumerate((146, 156, 166, 176)): L.fill(x - 1, x + 1, 3, 4, '#'); jack(L, x, 5, phase=0.25 * k); L.gem_arc(x + 1, x + 9, 6.5, 4, 5)   # 20
L.e("moonShard", 171, 13)
L.ground(184, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 4)                                # 8
L.e("goldenApple", 161, 13, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up17(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 17-3 Block Party
L = W17("w17-l3", "Block Party", "toys", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a toy-block bridge (keep running!)
L.gap(18, 38); blocks(L, 18, 38)
L.gem_row(18, 38, 3.8, 2)                                  # 11
L.ground(39, 60, 3)
L.e("checkpoint", 44, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(45, 54, 4.2, 2)                                  # 5
# Develop: block steps up a wall, wall-kick the toy chest
for k, x in enumerate((63, 67, 71)): L.fill(x, x + 2, 4 + 2 * k, 4 + 2 * k, 'c'); L.gem_row(x, x + 2, 5.2 + 2 * k, 1)   # 9
L.ground(75, 80, 9); L.fill(75, 80, 3, 8, '#')
L.ground(81, 83, 3); L.fill(84, 86, 3, 15, '#'); climb(L, 84, 10, 15)   # 4
L.ground(87, 96, 16); L.fill(87, 96, 3, 15, '#')
L.gem_row(88, 95, 16.8, 2)                                 # 4
L.e("goldenApple", 92, 20, index=0)
L.ground(97, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: blocks going up and down over a pit, then a car
L.gap(144, 186)
for k, x in enumerate((145, 150, 155, 160)): L.fill(x, x + 2, 3 + (k % 2) * 2, 3 + (k % 2) * 2, 'c'); L.gem_row(x, x + 2, 4.2 + (k % 2) * 2, 1)   # 12
car(L, 165, 3, range=18)
L.gem_row(166, 184, 4.6, 2)                                # 10
L.e("moonShard", 157, 10)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 175, 8, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up17(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 17-4 Clockwork Climb
L = W17("w17-l4", "Clockwork Climb", "toys", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: two cars, one after the other
L.gap(18, 50); car(L, 18, 3, range=12); L.ground(33, 35, 3); car(L, 36, 3, range=12)
L.gem_row(19, 31, 4.6, 2); L.gem_row(37, 49, 4.6, 2)       # 7 + 7
L.ground(51, 60, 3)
L.e("rainbowGate", 59, 3)                                  # bubbles at 51-55
# Develop: a lift up, a jack to a high shelf
L.ground(63, 70, 3); jack(L, 66, 3)
L.ground(71, 76, 9); L.fill(71, 76, 3, 8, '#'); jack(L, 75, 9)
L.ground(80, 96, 17); L.fill(80, 96, 3, 16, '#')
L.gem_col(66.5, 5, 9); L.gem_row(81, 95, 17.8, 2)          # 5 + 8
L.e("goldenApple", 88, 21, index=0)
L.ground(97, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: a car under a jack: ride, hop off onto the jack, fly over the marbles
L.gap(144, 160); car(L, 144, 3, range=14)
L.ground(161, 164, 3); jack(L, 163, 3)
L.fill(165, 181, 3, 3, 'x'); L.fill(165, 181, 0, 2, '#')
L.fill(168, 171, 9, 9, '=')                                # a toy shelf to rest on
L.gem_row(145, 157, 4.6, 2); L.gem_arc(164, 182, 12, 5, 10)   # 7 + 10
L.e("moonShard", 169.5, 11)
L.ground(182, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 150, 8, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up17(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 17-5 Bedtime
L = W17("w17-l5", "Bedtime", "dark", 290)
L.extra = {"dark": True}
L.fill(0, L.W - 1, 22, L.H - 1, '#')
def lamp17(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
for x in (8, 44): lamp17(x)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a car in the dark
L.gap(19, 36); car(L, 19, 3, range=14)
L.gem_row(21, 35, 4.6, 2)                                  # 8
L.ground(37, 60, 3)
L.e("checkpoint", 42, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(43, 54, 4.2, 2)                                  # 6
# Develop: jacks and crystal doors
jack(L, 66, 3); L.ground(70, 92, 10); L.fill(70, 92, 3, 9, '#')
for x in (78, 86): L.fill(x, x, 10, 21, '*')
L.gem_col(66.5, 6, 9); L.gem_row(71, 91, 10.8, 2)          # 4 + 11
lamp17(64); lamp17(74, 10)
L.e("goldenApple", 82, 14, index=0)
L.ground(93, 140, 3)
L.e("checkpoint", 98, 3); lamp17(104); lamp17(124)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(99, 126, 4.2, 2)                                 # 14
# Twist: toy blocks in the dark, a jack up to a hidden shelf
L.gap(144, 170); blocks(L, 145, 169)
L.ground(171, 240, 3); jack(L, 174, 3)
L.fill(176, 182, 12, 12, '=')
L.e("moonShard", 179, 13); L.gem_row(176, 182, 12.8, 2)    # 4
L.gem_row(145, 169, 3.8, 2)                                # 13
L.e("goldenApple", 157, 7, index=1)
for x in (150, 166, 186, 210): lamp17(x)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 222, 3)                                 # bubbles at 214-218
L.gem_row(193, 210, 4.2, 3)                                # 6
# Victory lap: a car to the exit
L.gap(226, 248); car(L, 226, 3, range=19)
L.gem_row(228, 246, 4.6, 2)                                # 10
L.ground(249, 288, 3)
L.e("goldenApple", 262, 8, index=2)
lamp17(256); lamp17(276)
L.e("goal", 280, 3)
top_up17(L, [(x + 0.5, 4.2) for x in range(250, 278, 2)])
L.save()

# ---------------------------------------------------------------- 17-6 Paper Plane (sky, like 6-6)
L = W17("w17-sky", "Paper Plane", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar17(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a block tower
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 9), (97, 10), (110, 10.5), (123, 9.5), (136, 9), (149, 10)):
    pillar17(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the toy arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 17-7 Music Box
L = W17("w17-l6", "Music Box", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "toybox"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop17(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop17(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop17(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop17(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()












# ---------------------------------------------------------------- 17-8 Teddy Tumble
L = W17("w17-boss", "Teddy Tumble", "boss", 40, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "teddy"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="teddy", x0=7, x1=39)
L.fill(11, 14, 8, 8, '='); L.fill(32, 35, 8, 8, '=')      # two toy shelves
L.gem_arc(8, 17, 4, 4, 8); L.gem_arc(18, 27, 4, 4, 8); L.gem_arc(28, 37, 4, 4, 8)   # 24
L.gem_row(11, 14, 9.2, 1); L.gem_row(32, 35, 9.2, 1)       # 8
L.gem_row(19, 26, 12, 1)                                   # 8
L.e("goldenApple", 12.5, 12, index=0); L.e("goldenApple", 33.5, 12, index=1); L.e("goldenApple", 22.5, 14, index=2)
L.e("goal", 22, 3, locked=True)
L.save()


# ================================================================ WORLD 18
# Starlight Garden. New: low gravity in the platform levels (jumps go about
# 4.6 tiles high and 8-9 tiles far, falling is slow) and golden hop stars:
# touch one in the air for a fresh jump; it comes back after 2.5 s. Thorny
# star-thistles are brambles.

def W18(lid, name, gimmick, W, **k):
    L = Level(lid, name, gimmick, W, world=18, theme="starlight", **k)
    return L

def hstar(L, x, y):
    L.e("hopStar", x, y)

def top_up18(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)] + [(x + 0.5, 4.2) for x in range(201, 224, 2)])

# ---------------------------------------------------------------- 18-1 Moon Jumps
L = W18("w18-l1", "Moon Jumps", "stars", 290)
L.extra = {"lowGravity": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: floaty jumps over wide gaps and up tall steps
L.gap(18, 24); L.ground(25, 31, 3); L.gap(32, 38); L.ground(39, 46, 7); L.fill(39, 46, 3, 6, '#')
L.gem_arc(17, 26, 4.5, 4, 5); L.gem_arc(31, 40, 4.5, 5, 5); L.gem_row(41, 45, 7.8, 2)   # 5 + 5 + 3
L.ground(47, 60, 3)
L.e("checkpoint", 50, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: hop stars carry you over a wide chasm
L.gap(63, 96)
for x, y in ((67, 6), (75, 6), (83, 6), (91, 6)): hstar(L, x, y); L.gem_ring(x + 0.5, y + 0.5, 1.3, 4)   # 16 (a hop arc is about 8 tiles)
L.e("goldenApple", 78, 13, index=0)
L.ground(97, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: hop stars over a bed of star-thistles, climbing
L.fill(144, 186, 3, 3, 'x'); L.fill(144, 186, 0, 2, '#')
for k, (x, y) in enumerate(((148, 6), (156, 7), (164, 8), (172, 7), (180, 6))): hstar(L, x, y); L.gem_ring(x + 0.5, y + 0.5, 1.3, 4)   # 20
L.e("moonShard", 165.5, 14)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 4)                                # 8
L.e("goldenApple", 158.5, 13, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 19, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up18(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 18-2 Star Hopping
L = W18("w18-l2", "Star Hopping", "stars", 290)
L.extra = {"lowGravity": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: one star over one gap, then two
L.gap(18, 30); hstar(L, 24, 7)
L.ground(31, 36, 3); L.gap(37, 56); hstar(L, 43, 7); hstar(L, 51, 7)
L.gem_arc(17, 31, 6, 3, 6); L.gem_arc(36, 57, 6.5, 3, 8)   # 14
L.ground(57, 62, 3)
L.e("rainbowGate", 59, 3)                                  # bubbles at 51-55
# Develop: a star stair straight up to a high garden
L.ground(63, 70, 3)
for x, y in ((65, 7), (68, 11), (71, 15)): hstar(L, x, y)
L.ground(74, 96, 18); L.fill(74, 96, 3, 17, '#')
L.gem_col(68.5, 5, 17); L.gem_row(75, 95, 18.8, 2)         # 7 + 11
L.e("goldenApple", 84, 22, index=0)
L.ground(97, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: a long star chain, up and down, over the void
L.gap(144, 190)
for x, y in ((150, 6), (158, 7), (166, 6), (174, 7), (182, 6)): hstar(L, x, y)
L.gem_row(150, 186, 9.5, 3)                                # 13
L.e("moonShard", 167.5, 12)
L.ground(191, 240, 3)
L.e("checkpoint", 194, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(195, 224, 4.2, 3)                                # 10
L.e("goldenApple", 174.5, 12, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 19, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up18(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 18-3 Comet Trail
L = W18("w18-l3", "Comet Trail", "stars", 290)
L.extra = {"lowGravity": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: floating crystal islands, far apart
L.gap(15, 52); L.ground(53, 60, 3)
for x0, x1, y in ((20, 24, 5), (32, 36, 7), (44, 48, 5)): L.fill(x0, x1, y - 1, y - 1, '='); L.gem_row(x0, x1, y + 0.8, 2)   # 9
L.e("rainbowGate", 59, 3)                                  # bubbles at 51-55
# Develop: moving crystal plates and stars together
L.gap(63, 96)
L.e("mover", 63, 3, w=3, axis="x", range=8, period=4)
hstar(L, 75, 6)
L.e("mover", 84, 5, w=3, axis="y", range=4, period=3)
L.gem_row(64, 72, 4.6, 2); L.gem_arc(74, 84, 9, 2, 6); L.gem_row(85, 95, 9, 2)   # 5 + 6 + 6
L.e("goldenApple", 75.5, 11, index=0)
L.ground(97, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: crumbly star clouds and stars over thistles
L.fill(144, 183, 3, 3, 'x'); L.fill(144, 183, 0, 2, '#')
L.fill(148, 150, 6, 6, 'c'); hstar(L, 157, 9); L.fill(164, 166, 7, 7, 'c'); hstar(L, 173, 11); L.fill(179, 181, 6, 6, 'c')
L.gem_row(148, 150, 7.2, 1); L.gem_ring(157.5, 9.5, 1.2, 4); L.gem_row(164, 166, 8.2, 1); L.gem_ring(173.5, 11.5, 1.2, 4); L.gem_row(179, 181, 7.2, 1)   # 3+4+3+4+3
L.e("moonShard", 165, 13)
L.ground(184, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 150, 11, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 19, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up18(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 18-4 Moonflower Spires
L = W18("w18-l4", "Moonflower Spires", "stars", 290)
L.extra = {"lowGravity": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: tall spires to leap between
for x0, top in ((18, 7), (27, 11), (36, 9), (45, 13)): L.ground(x0, x0 + 3, top); L.fill(x0, x0 + 3, 3, top - 1, '#'); L.gem_row(x0, x0 + 3, top + 0.8, 1)   # 16
L.gap(14, 17); L.gap(22, 26); L.gap(31, 35); L.gap(40, 44); L.ground(49, 60, 3)
L.e("rainbowGate", 59, 3)                                  # bubbles at 51-55
L.e("goldenApple", 46.5, 17, index=0)
# Develop: wall-kick up a narrow chimney, slowly
L.ground(63, 66, 3); L.fill(67, 68, 3, 20, '#'); L.fill(63, 64, 7, 20, '#')   # walk in under the left block, then kick up
climb(L, 66, 5, 18)                                        # 7
L.ground(69, 96, 21); L.fill(69, 96, 3, 20, '#')
L.gem_row(70, 94, 21.8, 2)                                 # 13
L.ground(97, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: stars between spires over the void
L.gap(144, 188)
L.ground(149, 153, 7); L.fill(149, 153, 0, 6, '#'); hstar(L, 159, 10)
L.ground(165, 169, 9); L.fill(165, 169, 0, 8, '#'); hstar(L, 175, 12)
L.ground(181, 186, 8); L.fill(181, 186, 0, 7, '#')
for x0, top in ((150, 7), (166, 9), (182, 8)): L.gem_row(x0, x0 + 2, top + 0.8, 1)   # 9
L.gem_ring(159.5, 10.5, 1.2, 4); L.gem_ring(175.5, 12.5, 1.2, 4)   # 8
L.e("moonShard", 167, 14)
L.ground(189, 240, 3)
L.e("checkpoint", 194, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(195, 224, 4.2, 4)                                # 8
L.e("goldenApple", 175.5, 16, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 19, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up18(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 18-5 Twilight Bloom
L = W18("w18-l5", "Twilight Bloom", "dark", 290)
L.extra = {"dark": True, "lowGravity": True}
def lamp18(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
for x in (8, 30, 52): lamp18(x)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: floaty gaps in the dark
L.gap(18, 24); L.ground(25, 33, 3); L.gap(34, 40); L.ground(41, 60, 3)
L.gem_arc(17, 26, 4.5, 4, 5); L.gem_arc(33, 42, 4.5, 4, 5)   # 10
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: glowing stars over a chasm, crystal doors after
L.gap(63, 90)
for x, y in ((68, 6), (76, 6), (84, 6)): hstar(L, x, y)
L.ground(91, 140, 3)
for x in (96, 104): L.fill(x, x, 3, 15, '*')
L.gem_arc(62, 91, 9.5, 2, 12)                              # 12
lamp18(92); lamp18(110); lamp18(130)
L.e("goldenApple", 76.5, 12, index=0)
L.e("checkpoint", 108, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(109, 126, 4.2, 2)                                # 9
# Twist: a star stair to a hidden balcony
L.ground(141, 150, 3); hstar(L, 146, 7); hstar(L, 149, 11)
L.fill(152, 161, 13, 13, '=')
L.e("moonShard", 156.5, 14.5); L.gem_row(152, 161, 14.2, 2)   # 5
L.gem_col(147.5, 5, 11)                                    # 7
L.e("goldenApple", 158, 17, index=1)
L.ground(151, 288, 3)
for x in (156, 176, 196, 220, 256, 276): lamp18(x)
L.e("checkpoint", 168, 3)
L.e("rainbowGate", 222, 3)                                 # bubbles at 214-218
L.gem_row(169, 210, 4.2, 3)                                # 14
L.e("goldenApple", 262, 8, index=2)
L.e("goal", 280, 3)
top_up18(L, [(x + 0.5, 4.2) for x in range(226, 278, 2)])
L.save()

# ---------------------------------------------------------------- 18-6 Shooting Stars (sky, like 6-6)
L = W18("w18-sky", "Shooting Stars", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar18(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a crystal spire
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 10.5), (97, 9.5), (110, 9), (123, 10), (136, 10.5), (149, 9.5)):
    pillar18(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the star arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 18-7 Star Song
L = W18("w18-l6", "Star Song", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "starlight"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop18(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop18(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop18(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop18(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()













# ---------------------------------------------------------------- 18-8 Nebula the Star Whale
L = W18("w18-boss", "Nebula the Star Whale", "boss", 48, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "whale"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="whale", x0=7, x1=47)
L.fill(12, 15, 7, 7, '='); L.fill(39, 42, 7, 7, '=')      # two crystal ledges
L.gem_arc(8, 18, 4, 4, 8); L.gem_arc(22, 32, 4, 4, 8); L.gem_arc(36, 46, 4, 4, 8)   # 24
L.gem_row(12, 15, 8.2, 1); L.gem_row(39, 42, 8.2, 1)       # 8
L.gem_row(24, 31, 11, 1)                                   # 8
L.e("goldenApple", 13.5, 11, index=0); L.e("goldenApple", 40.5, 11, index=1); L.e("goldenApple", 27.5, 12, index=2)
L.e("goal", 27, 3, locked=True)
L.save()


# ================================================================ WORLD 19
# Storm's Eye: everything learned so far, mixed, in the old storm's centre.
# New: little thunderclouds (zap) that flicker for 0.9 s and then strike a
# lightning bolt straight down for 0.45 s. Wait for the bolt, then dash under.
# Thorns are brambles.

def W19(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=19, theme="storm", **k)

def zap(L, x, y=3, h=7, period=2.4, phase=0):
    L.e("zap", x, y, h=h, period=period, phase=phase)

def top_up19(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)] + [(x + 0.5, 4.2) for x in range(201, 224, 2)])

# ---------------------------------------------------------------- 19-1 Thunder Road
L = W19("w19-l1", "Thunder Road", "storm", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: thunderclouds on flat ground: wait, then run under
for k, x in enumerate((20, 30, 40)): zap(L, x, phase=0.3 * k)
L.gem_row(16, 46, 4.2, 2)                                  # 16
L.e("checkpoint", 48, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: springs and crumbly clouds between thunderclouds
L.gap(63, 96)
blocks(L, 63, 74); L.ground(75, 79, 3); zap(L, 77, 3, h=8, phase=0.5); blocks(L, 80, 96)   # crumbly cushions, a safe island to wait on
L.gem_row(64, 73, 3.8, 3); L.gem_row(81, 95, 3.8, 3)       # 4 + 5
L.e("goldenApple", 77.5, 13, index=0)
L.ground(97, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: a wind current pushes back while thunderclouds strike
wind(L, 144, 3, 42, 6, d=-1, s=2.5)
L.ground(141, 240, 3)
for k, x in enumerate((150, 158, 166, 174, 182)): zap(L, x, phase=0.2 * k)
L.gem_row(145, 185, 4.2, 2)                                # 21
L.e("moonShard", 166.5, 12)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 4)                                # 8
L.e("goldenApple", 154.5, 9, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up19(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 19-2 Whirlwind
L = W19("w19-l2", "Whirlwind", "storm", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a tail wind carries you over a wide gap
L.gap(20, 28); wind(L, 16, 3, 14, 7, d=1, s=5)
L.gem_arc(18, 30, 6, 3, 8)                                 # 8
L.ground(29, 60, 3)
L.e("checkpoint", 40, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(41, 54, 4.2, 2)                                  # 7
# Develop: wall-kick up a storm pillar, an updraft of wind across the top
L.ground(63, 66, 3); L.ground(67, 96, 12); L.fill(67, 96, 3, 11, '#'); climb(L, 67, 4, 12)   # 5
for k, x in enumerate((76, 84, 92)): zap(L, x, 12, h=6, phase=0.3 * k)
L.gem_row(71, 95, 12.8, 2)                                 # 13
L.e("goldenApple", 84.5, 16, index=0)
L.ground(97, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: gusts that come and go over a pit, with moving plates
L.gap(144, 178)
L.e("mover", 144, 3, w=3, axis="x", range=12, period=4.5)
wind(L, 144, 2, 34, 8, d=-1, s=2.5, period=3, on=0.5)
L.ground(160, 162, 3)                                      # a little rock to rest on between rides
L.e("mover", 163, 3, w=3, axis="x", range=11, period=4.5)
L.gem_row(147, 158, 4.6, 2); L.gem_row(165, 176, 4.6, 2)   # 6 + 6
L.e("moonShard", 165, 9)
L.ground(179, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 152, 8, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up19(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 19-3 Mixed-Up Sky
L = W19("w19-l3", "Mixed-Up Sky", "storm", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: bouncy clouds and a rail
L.gap(19, 38)
for x in (19, 26, 33): L.fill(x, x + 2, 2, 2, '~')
L.gem_arc(18, 26, 7, 3, 4); L.gem_arc(25, 33, 7, 3, 4); L.gem_arc(32, 39, 7, 3, 4)   # 12
L.ground(39, 60, 3)
L.e("checkpoint", 46, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: a jack-in-the-box and a geyser up to a high ledge, a thundercloud above
L.ground(61, 70, 3); jack(L, 64, 3)
L.ground(71, 78, 10); L.fill(71, 78, 3, 9, '#'); L.e("geyser", 75, 10, period=2.6, h=8)
L.ground(80, 96, 17); L.fill(80, 96, 3, 16, '#'); zap(L, 88, 17, h=6)
L.gem_col(64.5, 6, 10); L.gem_row(81, 95, 17.8, 2)         # 5 + 8
L.e("goldenApple", 88.5, 21, index=0)
L.ground(97, 140, 3)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: hop stars over a pit, between thunderclouds
L.gap(143, 184)
for k in range(8): L.e("hopStar", round(147 + 4.7 * k, 1), 6.5)   # (normal gravity: a hop is about 4.7 tiles)
L.gem_row(147, 185, 9, 3)                                  # 13
L.e("moonShard", 164.5, 11)
L.ground(185, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 3)                                # 11
L.e("goldenApple", 176.5, 11, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up19(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 19-4 Gale Tower
L = W19("w19-l4", "Gale Tower", "storm", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a dream bubble flips you up past thunderclouds on the floor
L.ground(0, 60, 3)
L.e("flipOrb", 16, 3, dir="up"); L.fill(14, 44, 10, 11, '#')
for k, x in enumerate((22, 30, 38)): L.fill(x, x + 1, 3, 4, 'x')
L.gem_row(18, 40, 9.2, 2)                                  # 12
L.e("flipOrb", 42, 8.6, dir="down")
L.e("checkpoint", 48, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: magic mirrors in the storm
L.e("mirror", 62, 3, h=3.2)
L.gap(66, 92); L.e("swBlock", 66, 2, w=27, h=1, color="moon")
L.e("swBlock", 74, 3, w=2, h=8, color="sun"); L.e("swBlock", 84, 3, w=2, h=8, color="sun")
L.gem_row(66, 92, 3.8, 2)                                  # 14
L.ground(93, 140, 3); L.e("mirror", 96, 3, h=3.2)
L.e("goldenApple", 79.5, 9, index=0)
L.e("checkpoint", 104, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(105, 126, 4.2, 2)                                # 11
# Twist: wind-up cars past thunderclouds
L.gap(144, 186)
L.e("mover", 144, 3, w=3, axis="wind", range=17, period=3.5)
L.ground(165, 169, 3); zap(L, 167, 3, h=8)                 # a rock with a thundercloud: wait for the bolt, then hop on the next car
L.e("mover", 170, 3, w=3, axis="wind", range=13, period=3)
L.gem_row(145, 164, 4.6, 2); L.gem_row(170, 186, 4.6, 2)   # 10 + 9
L.e("moonShard", 166.5, 9)
L.ground(187, 240, 3)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 236, 3)                                 # bubbles at 228-232
L.gem_row(193, 224, 4.2, 4)                                # 8
L.e("goldenApple", 160, 9, index=1)
# Victory lap
L.e("spring", 243, 3)
L.gap(246, 266); glide(L, 245, 13, 5, step=4)              # 5
L.e("goldenApple", 243.5, 17, index=2)
L.ground(267, 288, 3)
L.e("goal", 282, 3)
top_up19(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 19-5 Blackout
L = W19("w19-l5", "Blackout", "dark", 290)
L.extra = {"dark": True}
def lamp19(x, y=3): L.e("glowShroom", x, y, h=1.3)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
for x in (8, 46): lamp19(x)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: thunderclouds light up the dark
for k, x in enumerate((20, 28, 36)): zap(L, x, phase=0.3 * k)
L.gem_row(16, 42, 4.2, 2)                                  # 14
L.e("checkpoint", 44, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: crystal doors and a sleepy ghost bridge
L.gap(64, 92)
for k, x in enumerate((66, 73, 80, 87)): L.e("sleepy", x, 3, w=4, period=4, phase=0.65 - 0.15 * k, awake=3.0); L.gem_row(x, x + 3, 4.2, 1)   # 16
L.ground(93, 140, 3)
for x in (98, 106): L.fill(x, x, 3, 15, '*')
lamp19(94); lamp19(112); lamp19(130)
L.e("goldenApple", 79, 8, index=0)
L.e("checkpoint", 110, 3)
L.e("rainbowGate", 136, 3)                                 # bubbles at 128-132
L.gem_row(111, 126, 4.2, 2)                                # 8
# Twist: a jack up to a hidden ledge with the moon shard, thunderclouds below
L.ground(141, 240, 3); jack(L, 146, 3)
L.fill(150, 158, 11, 11, '=')
L.e("moonShard", 154, 12.5); L.gem_row(150, 158, 12.2, 2)   # 5
for k, x in enumerate((162, 170, 178)): zap(L, x, phase=0.3 * k)
L.gem_row(160, 184, 4.2, 2)                                # 13
L.e("goldenApple", 156, 15, index=1)
for x in (150, 175, 196, 220, 256, 276): lamp19(x)
L.e("checkpoint", 192, 3)
L.e("rainbowGate", 222, 3)                                 # bubbles at 214-218
L.gem_row(193, 210, 4.2, 3)                                # 6
L.ground(141, 288, 3)
L.e("goldenApple", 262, 8, index=2)
L.e("goal", 280, 3)
top_up19(L, [(x + 0.5, 4.2) for x in range(226, 278, 2)])
L.save()

# ---------------------------------------------------------------- 19-6 Lightning Flight (sky, like 6-6)
L = W19("w19-sky", "Lightning Flight", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar19(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a storm pillar
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 10.5), (97, 9.5), (110, 9), (123, 10), (136, 10.5), (149, 9.5)):
    pillar19(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the storm arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 19-7 Thunder Drums
L = W19("w19-l6", "Thunder Drums", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "storm"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop19(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop19(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop19(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop19(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()














# ---------------------------------------------------------------- 19-8 Thundertot
L = W19("w19-boss", "Thundertot", "boss", 36, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "puff"}
L.fill(2, 4, 3, 3, 'x')                                    # the thorny roses the yawn pushes you toward
L.e("spawn", 9, 3); L.e("checkpoint", 9, 3)
L.e("boss", 30, 3, kind="puff", look="thunder", x0=5, x1=35)
L.fill(12, 15, 8, 8, '='); L.fill(19, 22, 8, 8, '=')       # two bookshelf ledges
L.gem_arc(6, 14, 4, 4, 8); L.gem_arc(15, 24, 4, 4, 8)     # 16
L.gem_row(12, 15, 9.2, 1); L.gem_row(19, 22, 9.2, 1)       # 8
L.gem_row(9, 25, 12, 1.5)                                  # 11
L.e("goldenApple", 13.5, 12.8, index=0); L.e("goldenApple", 20.5, 12.8, index=1); L.e("goldenApple", 30, 9.5, index=2)
L.e("goal", 22, 3, locked=True)
L.top_up([(x + 0.5, 4.2) for x in range(6, 26)])
L.save()


# ================================================================ WORLD 20
# Heart of the Sky: the finale. The storm has cleared; the whole herd runs
# along behind Sparklemane (main.js) through one level for each act, then
# up to Gloom. Rainbow Gates here also ask for the missing number.

def W20(lid, name, gimmick, W, **k):
    return Level(lid, name, gimmick, W, world=20, theme="heart", **k)

def top_up20(L, extra=()):
    L.top_up(list(extra) + [(x + 0.5, 4.2) for x in range(2, 4)] + [(x + 0.25, 5.4) for x in range(5, 14)] + [(x + 0.75, 6.6) for x in range(5, 14)] + [(x + 0.5, 4.2) for x in range(193, 224, 2)] + [(x + 0.5, 5.4) for x in range(105, 126, 2)])

def lap20(L):
    L.e("spring", 243, 3)
    L.gap(246, 266); glide(L, 245, 13, 5, step=4)          # 5
    L.e("goldenApple", 243.5, 17, index=2)
    L.ground(267, 288, 3)
    L.e("goal", 282, 3)

def mid20(L, gems=True):
    L.e("checkpoint", 104, 3)
    L.e("rainbowGate", 136, 3)                             # bubbles at 128-132
    if gems: L.gem_row(105, 126, 4.2, 2)                   # 11

def end20(L):
    L.e("checkpoint", 192, 3)
    L.e("rainbowGate", 236, 3)                             # bubbles at 228-232
    L.gem_row(193, 224, 4.2, 3)                            # 11

# ---------------------------------------------------------------- 20-1 Rainbow Homecoming (Act 1)
L = W20("w20-l1", "Rainbow Homecoming", "herd", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a rainbow rail, like the very first world
L.rail([(16, 5), (28, 5.5), (40, 4.2)], gems=8)            # 8
L.e("checkpoint", 44, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(45, 49, 4.2, 2)                                  # 3
# Develop: rails over a pit, jump from one to the next; a wall-kick stump after
L.gap(64, 95)
L.rail([(62, 5.5), (80, 4.5)], gems=6)                     # 6
L.gem_arc(79, 85, 5.5, 3, 4)                               # 4
L.rail([(84, 6.5), (101, 5)], gems=6)                      # 6
L.e("goldenApple", 71, 9.6, index=0)
mid20(L)
# Twist: a candy updraft lifts you to a high glide over a long gap
L.ground(141, 152, 3); draft(L, 146, 3, 12, gems=4)        # 4
L.ground(153, 157, 12); L.fill(153, 157, 3, 11, '#')
L.gap(158, 178); glide(L, 158, 12.5, 6, step=3.5)          # 6
L.e("moonShard", 155, 16)
L.ground(179, 240, 3)
end20(L)
L.e("goldenApple", 170, 13, index=1)
lap20(L)
top_up20(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 20-2 The Herd Runs (Act 2)
L = W20("w20-l2", "The Herd Runs", "herd", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a tail wind carries you over a gap
L.gap(20, 28); wind(L, 16, 3, 14, 7, d=1, s=5)
L.gem_arc(18, 30, 6, 3, 8)                                 # 8
L.ground(29, 60, 3)
L.e("checkpoint", 40, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(41, 54, 4.2, 2)                                  # 7
# Develop: moving plates over a pit, like the clockwork gardens
L.gap(64, 96)
L.e("mover", 64, 3, w=3, axis="x", range=12, period=4.5)
L.ground(80, 82, 3)
L.e("mover", 83, 3, w=3, axis="x", range=11, period=4.5)
L.gem_row(65, 78, 4.6, 2); L.gem_row(84, 95, 4.6, 2)       # 7 + 6
L.e("goldenApple", 81.5, 8, index=0)
L.ground(97, 140, 3)
mid20(L)
# Twist: a bouncy cloud chain, then crumbly clouds
L.gap(143, 180)
for x in (143, 150, 157): L.fill(x, x + 2, 2, 2, '~')
L.fill(162, 165, 3, 3, 'c'); L.fill(168, 171, 4, 4, 'c'); L.fill(174, 177, 4, 4, 'c')
L.gem_arc(143, 151, 7, 3, 4); L.gem_arc(150, 158, 7, 3, 4); L.gem_row(162, 164, 4.2, 1); L.gem_row(169, 171, 5.2, 1); L.gem_row(175, 177, 5.2, 1)   # 8 + 9
L.e("moonShard", 170, 10)
L.ground(181, 240, 3)
end20(L)
L.e("goldenApple", 150.5, 10, index=1)
lap20(L)
top_up20(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 20-3 Moonbeam Path (Act 3)
L = W20("w20-l3", "Moonbeam Path", "herd", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: steam geysers lift you up a ledge
L.ground(14, 22, 3); L.e("geyser", 19, 3, period=2.6, h=8)
L.ground(23, 34, 9); L.fill(23, 34, 3, 8, '#')
L.ground(35, 60, 3)
L.gem_col(19.5, 5, 9); L.gem_row(24, 33, 9.8, 2)           # 5 + 5
L.e("checkpoint", 44, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
L.gem_row(45, 54, 4.2, 2)                                  # 5
# Develop: a sleepy ghost bridge
L.gap(64, 92)
for k, x in enumerate((66, 73, 80, 87)): L.e("sleepy", x, 3, w=4, period=4, phase=0.65 - 0.15 * k, awake=3.0); L.gem_row(x, x + 3, 4.2, 1)   # 16
L.ground(93, 140, 3)
L.e("goldenApple", 79, 8, index=0)
mid20(L)
# Twist: a magic mirror swaps the sun and moon blocks
L.e("mirror", 141, 3, h=3.2)
L.gap(145, 180); L.e("swBlock", 145, 2, w=36, h=1, color="moon")
for x in (152, 162, 172): L.e("swBlock", x, 3, w=2, h=8, color="sun")
L.gem_row(145, 180, 3.8, 2)                                # 18
L.e("moonShard", 162.5, 13)
L.ground(181, 240, 3); L.e("mirror", 184, 3, h=3.2)
end20(L)
L.e("goldenApple", 167, 9, index=1)
lap20(L)
top_up20(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 20-4 Friendship Bridge (Act 4)
L = W20("w20-l4", "Friendship Bridge", "herd", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: jack-in-the-boxes pop you up toy blocks
L.ground(0, 60, 3)
jack(L, 18, 3); L.ground(22, 28, 9); L.fill(22, 28, 3, 8, '#')
jack(L, 27, 9); L.ground(33, 40, 13); L.fill(33, 40, 3, 12, '#')
L.gem_col(18.5, 6, 10); L.gem_row(22, 26, 9.8, 2); L.gem_row(34, 40, 13.8, 2)   # 5 + 3 + 4
L.e("checkpoint", 48, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: wind-up cars
L.gap(64, 96)
L.e("mover", 64, 3, w=3, axis="wind", range=12, period=3.5)
L.ground(79, 82, 3)
L.e("mover", 83, 3, w=3, axis="wind", range=11, period=3)
L.gem_row(65, 78, 4.6, 2); L.gem_row(84, 95, 4.6, 2)       # 7 + 6
L.e("goldenApple", 80.5, 8, index=0)
L.ground(97, 140, 3)
mid20(L)
# Twist: a chain of hop stars over a pit (normal gravity: about 4.7 tiles apart)
L.gap(143, 184)
for k in range(8): L.e("hopStar", round(147 + 4.7 * k, 1), 6.5)
L.gem_row(147, 183, 9, 3)                                  # 13
L.e("moonShard", 164.5, 11)
L.ground(185, 240, 3)
end20(L)
L.e("goldenApple", 176.5, 11, index=1)
lap20(L)
top_up20(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 20-5 Heart of the Sky
L = W20("w20-l5", "Heart of the Sky", "herd", 290)
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(5, 13, 4.2, 2)                                   # 5
# Introduce: a spring staircase up into the sky
L.ground(0, 60, 3)
L.e("spring", 18, 3); L.ground(22, 27, 9); L.fill(22, 27, 3, 8, '#')
L.e("spring", 26, 9); L.ground(30, 36, 15); L.fill(30, 36, 3, 14, '#')
L.gem_col(18.5, 5, 9); L.gem_row(22, 27, 9.8, 2); L.gem_row(30, 36, 15.8, 2)   # 3 + 3 + 4
glide(L, 37, 15, 6, step=3.5)                              # 6
L.e("checkpoint", 50, 3)
L.e("rainbowGate", 58, 3)                                  # bubbles at 50-54
# Develop: a tail wind and a dash crystal across the big gap
L.gap(64, 87); wind(L, 62, 3, 26, 8, d=1, s=4)
L.fill(70, 72, 4, 4, 'c'); L.fill(78, 80, 5, 5, 'c')
L.gem_row(70, 72, 5.2, 1); L.gem_row(78, 80, 6.2, 1); L.gem_row(84, 87, 6.2, 1)   # 10
L.e("goldenApple", 79, 11, index=0)
L.ground(88, 140, 3)
mid20(L)
# Twist: geysers and a wall-kick, to Gloom's door
L.ground(141, 240, 3)
L.e("geyser", 150, 3, period=2.6, h=8); L.ground(153, 160, 9); L.fill(153, 160, 3, 8, '#')
L.ground(161, 164, 3); L.ground(165, 172, 12); L.fill(165, 172, 3, 11, '#'); climb(L, 165, 4, 12)   # 5
L.gem_col(150.5, 5, 9); L.gem_row(154, 159, 9.8, 2); L.gem_row(166, 171, 12.8, 2)   # 5 + 3 + 3
L.e("moonShard", 168.5, 16)
end20(L)
L.e("goldenApple", 157, 13, index=1)
lap20(L)
top_up20(L, [(x + 0.5, 4.2) for x in range(268, 281)])
L.save()

# ---------------------------------------------------------------- 20-6 Rainbow Flight (sky, like 6-6)
L = W20("w20-sky", "Rainbow Flight", "flight", 330, H=20)
L.extra = {"flight": True, "noGates": True}
L.fill(1, 12, 3, 7, '#')
L.fill(13, 313, 2, 2, '~')                                 # soft clouds below (bouncy)
L.fill(314, 328, 3, 5, '#')
L.e("spawn", 4, 8); L.e("checkpoint", 4, 8)
def pillar20(x, gc, gap=6.5, w=2):
    a = int(round(gc - gap / 2))
    L.fill(x, x + w - 1, 3, a - 1, '#')                    # a storm pillar
    L.storm(x + w / 2, (gc + gap / 2 + 19) / 2, w=w + 0.4, h=19 - (gc + gap / 2))   # a rain cloud above
L.gem_arc(14, 40, 8, 3, 10)                                # 10
L.fill(48, 49, 3, 7, '#'); L.gem_arc(44, 53, 10, 2, 5)     # 5
L.storm(62, 14.5, w=3, h=3); L.gem_row(58, 66, 8, 2)       # 5
L.e("checkpoint", 72, 9, float=True)
for x, gc in ((84, 10.5), (97, 9.5), (110, 9), (123, 10), (136, 10.5), (149, 9.5)):
    pillar20(x, gc); L.gem_row(x - 1, x + 1, gc, 1)          # 18
L.e("goldenApple", 129.5, 13.5, index=0)
L.e("checkpoint", 162, 9.5, float=True)
L.e("bee", 174, 9, range=2.5, axis="y", speed=1.6)
L.gem_row(170, 178, 14, 2)                                 # 5
L.storm(190, 6, w=2.6, h=3, range=2, axis="y", speed=2.2)
L.storm(204, 14.8, w=2.6, h=3, range=2, axis="y", speed=2.2, phase=1.5)
L.gem_row(186, 194, 12, 2); L.gem_row(200, 208, 8, 2)      # 10
L.e("bee", 218, 13, range=1.5, axis="y", speed=1.4, phase=1)
L.e("goldenApple", 218, 6, index=1)
L.e("checkpoint", 232, 9.5, float=True)
L.fill(244, 253, 3, 12, "#"); L.fill(245, 252, 4, 11, "."); L.fill(244, 244, 4, 11, "*"); L.fill(253, 253, 4, 11, "*")   # the storm arch
L.e("moonShard", 248.5, 7.6)
L.gem_ring(266, 9, 2.2, 8); L.gem_ring(280, 7.5, 2.2, 8); L.gem_ring(294, 10, 2.2, 8)   # 24
L.e("goldenApple", 287, 13.8, index=2)
L.e("goal", 322, 6)
L.top_up([(300 + i * 1.2, 9 - i * 0.25) for i in range(12)] + [(16 + i * 2, 5) for i in range(20)])
L.save()

# ---------------------------------------------------------------- 20-7 Celebration Song
L = W20("w20-l6", "Celebration Song", "rhythm", 345)
L.extra = {"rhythm": {"bpm": 140, "x0": X0, "tilesPerBeat": B, "tune": "heart"}, "noGates": True}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.gem_row(bx(0), bx(3), 4.2, 3)                            # 4
def hop20(k, top=3, n=4, h=3.2): L.gem_arc(bx(k), bx(k + 2), top + 0.9, h, n)
for k in (4, 8, 12):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop20(k)       # 12
L.e("checkpoint", bx(17), 3)
for k in (20, 28):
    L.ground(bx(k) + 3, bx(k) + 5, 11)
    L.gem_col(bx(k) + 2, 5, 10)                            # 6 each
    L.gem_row(bx(k) + 3, bx(k) + 5, 11.8, 1)               # 3 each
L.e("goldenApple", bx(28) + 4, 16, index=0)
L.e("checkpoint", bx(35), 3)
for k in (38, 46):
    L.gap(bx(k) + 2, bx(k) + 10); L.fill(bx(k) + 2, bx(k) + 10, 0, 0, '~')
    L.gem_arc(bx(k), bx(k) + 6, 3.9, 3.2, 3); glide(L, bx(k) + 7, 6.2, 2, step=3)   # 5 each
L.e("checkpoint", bx(53), 3)
for k in (56, 58, 60, 62):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop20(k, n=3)  # 12
L.e("checkpoint", bx(67), 3)
L.ground(bx(70) + 3, bx(70) + 5, 14)
L.gem_col(bx(70) + 2, 5, 13)                               # 9
L.gap(bx(70) + 6, bx(70) + 30); L.fill(bx(70) + 6, bx(70) + 30, 0, 0, '~'); glide(L, bx(70) + 6, 14.5, 7)   # 7
L.e("moonShard", bx(70) + 4, 20)
L.e("checkpoint", bx(84), 3)
for k in (86, 88):
    L.fill(bx(k) + 3, bx(k) + 3, 3, 3, 'x'); hop20(k, n=3)  # 6
L.ground(bx(92) + 3, bx(92) + 5, 11); L.gem_col(bx(92) + 2, 5, 10); L.gem_row(bx(92) + 3, bx(92) + 5, 11.8, 1)   # 9
L.e("goldenApple", bx(96), 8, index=1)
L.e("goldenApple", bx(58) + 4, 8.4, index=2)
L.gem_row(bx(100), bx(108), 4.2, 3)
L.e("goal", bx(110), 3)
L.top_up([(bx(k) + 0.5, 4.2) for k in range(15, 20)] + [(bx(k) + 0.5, 4.2) for k in range(64, 70)] + [(bx(k) + 0.5, 4.2) for k in range(81, 86)])
L.save()















# ---------------------------------------------------------------- 20-8 Gloom
L = W20("w20-boss", "Gloom", "boss", 48, H=20)
L.want = 40
L.extra = {"noGates": True, "boss": "gloom"}
L.e("spawn", 3, 3); L.e("checkpoint", 3, 3)
L.e("boss", 30, 3, kind="gloom", x0=7, x1=47)
L.fill(12, 15, 7, 7, '='); L.fill(39, 42, 7, 7, '=')      # two crystal ledges
L.gem_arc(8, 18, 4, 4, 8); L.gem_arc(22, 32, 4, 4, 8); L.gem_arc(36, 46, 4, 4, 8)   # 24
L.gem_row(12, 15, 8.2, 1); L.gem_row(39, 42, 8.2, 1)       # 8
L.gem_row(24, 31, 11, 1)                                   # 8
L.e("goldenApple", 13.5, 11, index=0); L.e("goldenApple", 40.5, 11, index=1); L.e("goldenApple", 27.5, 12, index=2)
L.e("goal", 27, 3, locked=True)
L.save()
