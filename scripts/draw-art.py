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
PAPERS = [
    ("#d5a46d", "#a4774d", "#efd2a0"),
    ("#d3b278", "#988054", "#f1daa4"),
    ("#b5b59b", "#777c6a", "#d9d6ad"),
    ("#b1c48b", "#799264", "#e4e9b5"),
    ("#a8b7d4", "#687da0", "#d8e4f6"),
    ("#d5a5a2", "#98676b", "#f7d8cd"),
    ("#a6c9bb", "#71998e", "#d0e8cb"),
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
TITLES = ["FÜR ELISE", "ODE TO JOY", "LULLABY", "GREENSLEEVES", "FRERE JACQUES", "JINGLE BELLS", "YOUR STRIP"]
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
    bits = [FONT[ch.replace("Ü", "U").replace("È", "E")] for ch in title]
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
        if ch == "È":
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


def front_parts():
    for index, (paper, edge, light) in enumerate(PAPERS):
        im = Image.new("RGB", (72, 16), COLORS["k"])
        for x, y, w, h, color in [
            (9,1,61,1,COLORS["h"]), (9,14,61,1,COLORS["h"]), (9,2,60,11,edge),
            (9,3,61,9,paper), (9,3,61,1,light), (69,4,1,8,COLORS["b"]),
            (70,5,1,6,COLORS["g"]),
        ]:
            rect(im,x,y,w,h,color)
        for x in range(11,69,6):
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
        png(im, f"spool-{index}")
    for pose in range(3):
        im = Image.new("RGB", (25,16), COLORS["k"])
        rect(im,1,14,22,1,COLORS["h"])
        rect(im,3,13,18,1,COLORS["a"])
        rect(im,7,12,10,1,COLORS["g"])
        bird(im,5,4 if pose == 0 else 1,1,pose == 2)
        if pose == 2:
            diamond(im,21,3,COLORS["t"])
        png(im, f"bird-{pose}")
    png(Image.new("RGBA",(1,1),(0,0,0,0)), "clear")


def front_card(title, ink):
    im = Image.new("RGB", (72, 16), COLORS["k"])
    label(im, title, 36, 2, 15, center=True, color=ink)
    rect(im, 1, 8, 70, 1, COLORS["h"])
    return im


def keycap(im, title, x, width):
    rect(im, x, 9, width, 7, "#254b49")
    label(im, title, x + width // 2, 10, 15, center=True, color=COLORS["m"])


def front_picker():
    for index, title in enumerate(MENU_TITLES):
        title = title.replace("FRERE", "FRÈRE")
        paper, _, light = PAPERS[index]
        im = front_card(title, light)
        label(im, f"{index + 1}/{len(TITLES)}", 1, 10, 12, color=paper)
        label(im, "TURN", 20, 10, 13, color=COLORS["t"])
        keycap(im, "OK OPEN" if index == len(TITLES)-1 else "OK LOAD", 42, 29)
        png(im, f"roll-card-{index}")

        im = front_card(title, light)
        label(im, "TURN PLAY", 1, 10, 13, color=paper)
        keycap(im, "OK ROLLS", 38, 33)
        png(im, f"ready-{index}")

    for action, name in enumerate(["PLAY", "EDIT"]):
        im = front_card("YOUR STRIP", PAPERS[-1][2])
        label(im, f"{action + 1}/2", 1, 10, 12, color=PAPERS[-1][0])
        label(im, "TURN", 20, 10, 13, color=COLORS["t"])
        keycap(im, "OK " + name, 42, 29)
        png(im, f"action-{action}")

    im = front_card("STRIP IS EMPTY", PAPERS[-1][2])
    keycap(im, "OK EDIT", 19, 34)
    png(im, "blank-roll")

    im = front_card("", PAPERS[-1][2])
    label(im, "TURN CELL", 1, 10, 13, color=PAPERS[-1][0])
    keycap(im, "OK PITCH", 38, 33)
    png(im, "edit-strip")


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
        rect(im,37+i*3,65-int(accented),2,3+int(accented),gray(3))
    rect(im,101,62,1,10,gray(3))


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
        im = plate(f"ROLL 0{i+1}","STUDIO 149")
        label(im,title,74,29,14,2,True)
        diamond(im,12,33,gray(6))
        diamond(im,135,33,gray(6))
        rail(im)
        png(im,f"lid-{i}")
        im = plate("ROLL LIBRARY", f"{i+1:02} / {len(TITLES):02}")
        start = min(max(i - 1, 0), len(TITLES) - 4)
        for j, item in enumerate(MENU_TITLES[start:start+4]):
            menu_row(im, item, 22+10*j, i == start+j, width=108)
        if start > 0:
            label(im, "UP", 130, 23, 9)
        if start + 4 < len(TITLES):
            label(im, "DN", 130, 52, 9)
        rect(im,10,61,128,1,gray(3))
        label(im,"TURN CHOOSE  /  OK OPEN",74,67,11,center=True)
        png(im,f"picker-{i}")
    for i in range(2):
        im = plate(f"ROLL {len(TITLES):02}","YOUR STRIP")
        label(im,"PERSONAL ROLL",74,21,13,1,True)
        menu_row(im,"PLAY THE STRIP",34,i == 0)
        menu_row(im,"EDIT THE EIGHT NOTES",48,i == 1)
        rect(im,10,61,128,1,gray(3))
        label(im,"TURN CHOOSE  /  OK OPEN",74,67,11,center=True)
        png(im,f"personal-{i}")
    im = plate(f"ROLL {len(TITLES):02}","WORKSHOP")
    label(im,"PUNCH A STRIP",74,23,14,2,True)
    label(im,"TURN MOVE  /  OK PITCH",74,59,10,center=True)
    png(im,"editor")
    for pose in range(3):
        im = plate("CURTAIN CALL","STUDIO 149")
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
        rail(im)
        png(im,f"finale-{pose}")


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
