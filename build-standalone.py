#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني نسخة ملف واحد (standalone) من index.html + styles.css + app.js + الصور"""
import io, re, os, base64, mimetypes

base = os.path.dirname(os.path.abspath(__file__))
html = io.open(os.path.join(base, "index.html"), encoding="utf-8").read()
css = io.open(os.path.join(base, "styles.css"), encoding="utf-8").read()
js = io.open(os.path.join(base, "app.js"), encoding="utf-8").read()
imgjs = "\n".join(io.open(os.path.join(base, "pabimg%d.js" % i), encoding="utf-8").read() for i in range(1,6))

# صور الأقسام كـ data URI
img_dir = base
images = {}
if os.path.isdir(img_dir):
    for f in sorted(os.listdir(img_dir)):
        if f.lower().endswith((".jpg", ".jpeg")):
            raw = io.open(os.path.join(img_dir, f), "rb").read()
            mime = mimetypes.guess_type(f)[0] or "image/jpeg"
            images["./" + f] = "data:%s;base64,%s" % (mime, base64.b64encode(raw).decode("ascii"))

def inline_images(text):
    for k, v in images.items():
        text = text.replace(k, v)
    return text

js = inline_images(js)
css = inline_images(css)

html = html.replace('<link rel="stylesheet" href="./styles.css" />', "<style>\n" + css + "\n</style>")
html = re.sub(r'\s*<link rel="manifest"[^>]*>', "", html)
html = re.sub(r'\s*<link rel="icon"[^>]*>', "", html)
html = re.sub(r'\s*<link rel="apple-touch-icon"[^>]*>', "", html)
if os.path.exists(os.path.join(base, "pablogo.js")):
    html = html.replace('<script src="./pablogo.js"></script>', "<script>\n" + io.open(os.path.join(base, "pablogo.js"), encoding="utf-8").read() + "\n</script>")
for i in range(1, 6):
    html = html.replace('<script src="./pabimg%d.js"></script>' % i, "<script>\n" + io.open(os.path.join(base, "pabimg%d.js" % i), encoding="utf-8").read() + "\n</script>")
html = html.replace('<script src="./app.js"></script>', "<script>\n" + js + "\n</script>")
html = html.replace("<title>PABLOX — كاشير</title>", "<title>PABLOX — كاشير (نسخة ملف واحد)</title>")

out = os.path.join(base, "PABLOX-cashier-standalone.html")
io.open(out, "w", encoding="utf-8").write(html)
print("built:", out, len(html), "bytes,", len(images), "images inlined")
