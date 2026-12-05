"""Draw Spindle's native-size mechanical parts. Run with Python and Pillow."""
from pathlib import Path

from PIL import Image, ImageDraw

SRC = Path(__file__).resolve().parents[1] / "src"
ASSETS = SRC / "assets"
ASSETS.mkdir(exist_ok=True)
COLORS = {
    "k": "#0b1113", "h": "#42372d", "b": "#78583b", "a": "#bd8850",
    "g": "#e5ad62", "l": "#ffe6ad", "i": "#372821", "t": "#85dfd1",
    "m": "#c7ffea", "c": "#467f79", "r": "#cb6745",
}
# Cabinet, paper, paper edge, paper glint, emblem shades, engraving.
THEMES = [
    ("#20101c", "#e0b0bb", "#99516d", "#f7ced8", "#823755", "#ed6389", "#ffd0d9", "ROSEWOOD"),
    ("#251c0f", "#eaca81", "#9d743e", "#ffe4a3", "#9b5b28", "#f8b94f", "#fff1bd", "SUNRISE"),
    ("#10162a", "#b8c5e1", "#606f9d", "#e2e8ff", "#5766a8", "#9ba9ed", "#f2e7fb", "MOONLIT"),
    ("#101f18", "#bdd19e", "#618459", "#e4edbe", "#3d724f", "#8bc178", "#e2edaa", "IVY HALL"),
    ("#0d1d2b", "#b0cbd9", "#5d8195", "#e0f6f7", "#658bb1", "#e1a653", "#ffe2a6", "BELL TOWER"),
    ("#11231b", "#f0d7b6", "#ae4c43", "#fff1d2", "#2d7a54", "#65b96e", "#eff9ef", "FIR AND SNOW"),
]
# Engravings also provide distinct silhouettes on the monochrome rear.
EMBLEMS = [
    ("...........", "...rrr.....", "..rlllr....", ".rllhlrr...", ".rllllr....", "..rrlr.....",
     "....rs.....", "..gs.s.....", "...ggs.g...", ".....gg....", ".....s....."),
    (".....h.....", "..h..h..h..", "...h...h...", "....hhh....", "...hlllh...", "..hlllllh..",
     "..hlllllh..", ".rrrrrrrrr.", "..r..r..r..", "...r...r...", "..........."),
    (".....h...h.", "...ll......", "..ll.....h.", ".lll...h...", ".lll.......", ".llll.....h",
     "..llll.....", "..llllll...", "...llll....", "......h....", "..........h"),
    ("...........", "........gg.", ".......ggg.", ".....ggrg..", "....gghg...", ".....sr....",
     "..g.ss.....", ".ggs...gg..", "..gsgggg...", "...s.......", "..s........"),
    ("....r.r....", "...hhhll...", "..hlllhll..", "..hllrhll..", "..hllrhll..", ".hlllrhlll.",
     ".rrrr.rrrr.", "...h...h...", "...........", ".h.......h.", "..........."),
    (".....h.....", "....hgh...h", ".....g.....", "....ggg.h..", "...glggg...", "....ggg....",
     "h..gglgg...", "..ggggggg..", "h....s.....", "..hhhhhhh..", ".hhhhhhhhh."),
]
FONT = dict(zip(
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/-.' ",
    ("010101111101101 110101110101110 011100100100011 110101101101110 "
     "111100110100111 111100110100100 011100101101011 101101111101101 "
     "111010010010111 001001001101010 101101110101101 100100100100111 "
     "1000111011101011000110001 1000111001101011001110001 010101101101010 "
     "110101110100100 010101101111011 110101110101101 011100010001110 "
     "111010010010010 101101101101111 101101101101010 1000110001101011101110001 "
     "101101010101101 101101010010010 111001010100111 111101101101111 "
     "010110010010111 110001010100111 110001010001110 101101111001001 "
     "111100110001110 011100111101111 111001010010010 111101111101111 "
     "111101111001110 001001010100100 000000111000000 000000000000010 "
     "010010000000000 000000000000000").split(), strict=True))
TITLES = ["FÜR ELISE", "ODE TO JOY", "LULLABY", "GREENSLEEVES", "FRÈRE JACQUES", "JINGLE BELLS"]
MENU_TITLES = [t if i != 2 else "BRAHMS' LULLABY" for i, t in enumerate(TITLES)]
STANDING = [
    "..........gg....", ".........gllg...", "........gllklr..", "..g....gggggg...",
    "..lg..gccccg....", "...llgctttgg....", ".g..lgcttgg.....", "..gggggggg......",
    "....g.ggg.......", "......a.a.......", ".....aa.aa......",
]
BOWING = [
    "................", "..g.............", "..lg............", "...llggggg......",
    ".g..ggccccggg...", "..gggctttggllg..", "....gcttggllklr.", ".....gggggggg...",
    "......ggg.......", "......a.a.......", ".....aa.aa......",
]


def gray(level):
    return (level * 17,) * 3


def label(im, title, x, y, level, scale=1, center=False, color=None):
    ink = gray(level) if color is None else color
    bits = [FONT[{"Ü": "U", "È": "E"}.get(ch, ch)] for ch in title]
    if center:
        x -= (sum(len(g) // 5 + 1 for g in bits) * scale - scale) // 2
    for ch, glyph in zip(title, bits):
        w = len(glyph) // 5
        for i, bit in enumerate(glyph):
            if bit == "1":
                rect(im, x + (i % w) * scale, y + (i // w) * scale, scale, scale, ink)
        if ch == "Ü":
            rect(im, x, y - 2 * scale, scale, scale, ink)
            rect(im, x + (w - 1) * scale, y - 2 * scale, scale, scale, ink)
        elif ch == "È":
            rect(im, x, y - 2 * scale, scale, scale, ink)
            rect(im, x + scale, y - scale, scale, scale, ink)
        x += (w + 1) * scale


def rect(im, x, y, w, h, color):
    ImageDraw.Draw(im).rectangle((x, y, x+w-1, y+h-1), fill=color)


def diamond(im, x, y, color):
    rect(im, x-1, y, 3, 1, color)
    rect(im, x, y-1, 1, 3, color)


def bird(im, x, y, scale, bow=False, mono=False):
    shades = {"g": 10, "l": 15, "k": 1, "r": 7, "c": 5, "t": 13, "a": 8}
    for j, row in enumerate(BOWING if bow else STANDING):
        for i, key in enumerate(row):
            if key != ".":
                rect(im, x+i*scale, y+j*scale, scale, scale,
                     gray(shades[key]) if mono else COLORS[key])


def png(im, name):
    im.save(ASSETS / (name + ".png"), optimize=True)


def emblem(im, theme, x, y, mono=False, dim=False):
    cabinet, _, _, _, shade, accent, high, _ = THEMES[theme]
    palette = {"r": shade, "l": accent, "g": accent, "h": high, "s": shade}
    if theme == 0:
        palette.update(g="#79ab78", s="#5b825c")
    if theme == 5:
        palette.update(l="#e65d50", s="#c48b51")
    if mono:
        palette = {k: gray((v + 1) // 2 if dim else v)
                   for k, v in zip("rlghs", (6, 12, 9, 15, 5))}
    for j, pixels in enumerate(EMBLEMS[theme]):
        for i, key in enumerate(pixels):
            if key != ".":
                im.putpixel((x+i,y+j),tuple(bytes.fromhex(palette[key][1:])) if isinstance(palette[key], str) else palette[key])


def front_parts():
    for index, (cabinet, paper, edge, light, shade, accent, high, _) in enumerate(THEMES):
        im = Image.new("RGB", (72, 16), cabinet)
        for x, y, w, h, color in [
            (9,1,47,1,shade), (9,14,47,1,shade), (9,2,47,11,edge),
            (9,3,47,9,paper), (9,3,47,1,light), (55,2,1,11,shade),
            (58,0,13,1,shade), (58,15,13,1,shade),
        ]:
            rect(im,x,y,w,h,color)
        for x in range(11,55,6):
            rect(im,x,2,2,1,COLORS["i"])
            rect(im,x,12,2,1,COLORS["i"])
        for x, y, w, h, key in [
            (28,1,5,2,"k"), (29,0,3,2,"c"), (30,2,1,2,"t"), (27,14,7,1,"b"),
            (28,13,5,1,"c"), (30,12,1,1,"t"),
            (3,1,6,1,"b"), (2,2,8,1,"a"), (1,3,9,9,"h"), (2,3,1,8,"g"),
            (3,3,5,10,"a"), (7,3,2,10,"b"), (3,3,4,1,"l"), (3,12,5,1,"b"),
            (2,13,8,1,"a"), (3,14,6,1,"h"), (3,6,5,4,"i"), (4,5,3,1,"b"),
            (4,10,3,1,"b"), (5,7,1,1,"t"),
        ]:
            rect(im,x,y,w,h,COLORS[key])
        emblem(im,index,59,2)
        png(im, f"spool-{index}")

        for pose in range(3):
            im = Image.new("RGB", (25,16), cabinet)
            rect(im,1,14,22,1,shade)
            rect(im,3,13,18,1,accent)
            bird(im,0,4 if pose == 0 else 1,1,pose == 2)
            # Tiny companion on the edge keeps the roll visually identifiable
            # while the universal clockwork bird takes its bow.
            emblem(im,index,14,2)
            png(im, f"bird-{index}-{pose}")

        ready = Image.new("RGBA", (25, 16))
        rect(ready, 0, 3, 25, 10, cabinet)
        rect(ready, 1, 3, 22, 1, accent)
        rect(ready, 1, 12, 22, 1, accent)
        label(ready, "READY", 12, 6, 15, center=True, color=high)
        png(ready, f"ready-{index}")
    png(Image.new("RGBA",(1,1),(0,0,0,0)), "clear")


def front_picker():
    for index, title in enumerate(TITLES):
        cabinet, _, _, _, shade, accent, high, _ = THEMES[index]
        im = Image.new("RGB", (72, 16), cabinet)
        rect(im, 1, 0, 70, 1, shade)
        rect(im, 1, 15, 70, 1, shade)
        rect(im, 14, 2, 1, 12, shade)
        emblem(im,index,2,2)
        # 56 pixels of text space: keep both the roll position and long titles.
        label(im, f"ROLL {index + 1:02}/{len(TITLES):02}", 43, 2, 10, center=True, color=accent)
        label(im, title, 43, 9, 15, center=True, color=high)
        png(im, f"roll-card-{index}")


def plate(left, right):
    im = Image.new("RGB", (148,80), gray(1))
    rect(im,7,2,134,1,gray(3))
    rect(im,7,77,134,1,gray(3))
    rect(im,2,7,1,66,gray(3))
    rect(im,145,7,1,66,gray(3))
    for flip_x in (False,True):
        for flip_y in (False,True):
            for x,y in [(3,6),(4,5),(5,4),(6,3),(8,6),(9,5),(5,9),(6,8),(6,6),(7,6),(6,7)]:
                im.putpixel((147-x if flip_x else x,79-y if flip_y else y),
                            gray(11 if (x,y) in [(6,6),(7,6),(6,7)] else 6))
    label(im,left,11,10,9)
    width = sum(len(FONT[ch])//5+1 for ch in right)-1
    label(im,right,137-width,10,9)
    for d in [-1,1]:
        for n in range(6,13):
            im.putpixel((74+d*n,12),gray(5))
        im.putpixel((74+d*14,11),gray(8))
    diamond(im,74,12,gray(11))
    im.putpixel((74,12),gray(15))
    return im


def rail(im):
    rect(im,9,57,130,1,gray(3))
    for i in range(20):
        accented = i % 4 == 0
        rect(im,45+i*3,65-int(accented),2,3+int(accented),gray(3))
    rect(im,105,62,1,10,gray(3))


def menu_row(im, title, y, active, width=114):
    if active:
        rect(im,15,y-2,width+4,9,gray(4))
        rect(im,15,y-2,2,9,gray(12))
        diamond(im,22,y+2,gray(13))
    else:
        im.putpixel((22,y+2),gray(5))
    label(im,title,30,y,15 if active else 9)


def lids():
    for i, title in enumerate(TITLES):
        theme_title = THEMES[i][-1]
        im = plate(f"ROLL 0{i+1}",theme_title)
        label(im,title,74,29,14,2,True)
        emblem(im,i,7,28,mono=True)
        emblem(im,i,129,28,mono=True,dim=True)
        rail(im)
        png(im,f"lid-{i}")
        im = plate("ROLL LIBRARY", f"{i+1:02} / {len(TITLES):02}")
        start = min(max(i - 1, 0), len(TITLES) - 4)
        for j, item in enumerate(MENU_TITLES[start:start+4]):
            menu_row(im, item, 22+10*j, i == start+j, width=100)
        emblem(im,i,116,24,mono=True)
        if start > 0:
            label(im, "UP", 130, 23, 9)
        if start + 4 < len(TITLES):
            label(im, "DN", 130, 52, 9)
        rect(im,10,61,128,1,gray(3))
        label(im,"TURN CHOOSE  /  OK OPEN",74,67,11,center=True)
        png(im,f"picker-{i}")
    for i, theme in enumerate(THEMES):
        for pose in range(3):
            im = plate("CURTAIN CALL",theme[-1])
            for k in range(4):
                for x in [11+4*k,134-k*4]:
                    rect(im,x,23,3,19-k*3,gray(4 if k%2 else 2))
            bird(im,24,28 if pose == 0 else 24,2,pose == 2,True)
            rect(im,26,49,34,1,gray(11))
            rect(im,23,50,40,1,gray(7))
            rect(im,20,51,46,2,gray(3))
            if pose == 2:
                diamond(im,54,28,gray(13))
                diamond(im,21,36,gray(10))
            label(im,"BRAVO",72,27,15,2)
            label(im,"ROLL COMPLETE",73,43,11)
            emblem(im,i,114,25,mono=True)
            rail(im)
            png(im,f"finale-{i}-{pose}")


def icons():
    marks = [
        (["....gg..","...gllr.","a..ccg..","lagtc...","aggtg...","..gg....",
          "..a.a...",".aa.aa.."], "front", False),
        ([".......gg..","......gllg.",".....gllklr","a...gggggg.","la.gccccg..",
          ".lgctttgg..","..gcttgg...","..ggggg....","....ggg....","....a.a....",
          "...aa.aa..."], "back", True),
    ]
    for rows,side,mono in marks:
        size = len(rows)
        im = Image.new("RGBA",(size,size),(0,0,0,0))
        for y,row in enumerate(rows):
            for x,val in enumerate(row):
                if val != ".":
                    color = COLORS[val]
                    if mono:
                        color = gray({"g":11,"l":15,"r":8,"k":1,"a":8,"c":6,"t":13}[val])
                    rect(im,x,y,1,1,color)
        im.save(SRC / "appmeta" / f"icon_{side}_{size}x{size}.png",optimize=True)


if __name__ == "__main__":
    front_parts()
    front_picker()
    lids()
    icons()
