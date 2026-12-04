"""Verify and package a private gallery of genuine KOVA captures, not the public website.

Usage: python qa/package-device-gallery.py PATH_TO_ORIGINAL_GALLERY
The sibling ZIP contains original PNG bytes, README and SHA256SUMS only.
"""
import hashlib
import json
import re
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

from PIL import Image, ImageStat

SCREENS = ("home", "accounts", "transactions", "budgets", "recurring", "reports", "calendar",
           "notes", "work", "income-goal", "income-detail", "add-expense", "settings", "more")
THEMES = ("dark", "light")
WATCH = ("home","add-expense","add-income","goals","work","work-active","work-break","shopping","tasks",
         "overview","category","accounts","categories")


def verify(condition, message):
    if not condition:
        raise ValueError(message)


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def check_gallery(gallery):
    evidence = gallery / "evidence"
    native = load(evidence / "wear" / "capture.json")
    extra = load(evidence / "wear" / "screens.json")
    projection = load(evidence / "wear" / "projection.json")
    fixture = load(evidence / "phone" / "dark" / "fixture.json")
    verify(native["fixtureSha256"] == sha(evidence / "wear" / "projection.json"), "Wear fixture bytes changed")
    verify(fixture["status"] == "PASS" and fixture["data"] == "FICTIONAL_SYNTHETIC_ONLY", "Not the QA fixture")
    amount = projection["balanceMinor"]
    verify(projection["currency"] == "USD" and fixture["totalBalanceMinorUnits"] == amount, "Actual totals differ")
    verify(native["locale"] == "en-US" and native["currency"] == "USD", "Wrong Wear localization")
    verify(extra["projectionSha256"] == sha(evidence / "wear" / "routes-projection.json") and
           load(evidence / "wear" / "routes-projection.json")["home"] == projection, "Wear routes used another fixture")
    files = {}
    dimensions = {}
    for form in ("phone", "tablet", "wear"):
        screens = WATCH if form == "wear" else SCREENS
        home_brightness = []
        for theme in THEMES:
            ev = evidence / form / theme
            if form != "wear":
                run = load(ev / f"{form}-{theme}.json")
                verify(run["locale"] in ("en", "en-US") and run["currency"] == "USD" and run["theme"] == theme
                       and run["sourceCommit"] == native["sourceCommit"], f"Different app or locale: {form}/{theme}")
                verify(load(ev / "fixture.json") == fixture and load(ev / "wear-hero.json") == projection,
                       f"Different synthetic ledger: {form}/{theme}")
            for screen in screens:
                src = gallery / form / theme / f"{screen}.png"
                rel = src.relative_to(gallery).as_posix()
                with Image.open(src) as img:
                    verify(img.format == "PNG", f"Not a native PNG: {rel}")
                    if screen == "home":
                        verify(form not in dimensions or dimensions[form] == img.size, f"Size changed: {rel}")
                        dimensions[form] = img.size
                        home_brightness.append(ImageStat.Stat(img.convert("L")).mean[0])
                    verify(dimensions[form] == img.size, f"Inconsistent native size: {rel}")
                    verify((form == "phone" and img.height > img.width)
                           or (form == "tablet" and img.width > img.height)
                           or (form == "wear" and img.width == img.height), f"Wrong form factor: {rel}")
                files[rel] = sha(src)
                if form == "wear":
                    record = (next(s for s in native["screenshots"] if s["theme"] == theme) if screen=="home"
                              else next(s for s in extra["screenshots"] if s["theme"]==theme and s["id"]==screen))
                    verify(record["sha256"] == files[rel] and record["bytes"] == src.stat().st_size,
                           "Wear recorder hash/size mismatch: " + rel)
                    log = (evidence / "wear" / (record["result"] if screen=="home" else f"routes-{theme}.log")).read_text(encoding="utf-8-sig")
                    verify("OK (1 test)" in log and "FAILURES!!!" not in log, "Wear test missing: " + theme)
                    if screen!="home":
                        verify(sha(ev/f"{screen}.xml")==record["uiSha256"],"Wear UI evidence mismatch: "+rel)
                    continue
                nodes = [n for n in ET.parse(ev / f"{screen}.xml").iter("node")
                         if n.get("package") == "com.kova.budget.offlinequalification"]
                labels = [str(n.get(k, "")) for n in nodes for k in ("text", "content-desc")]
                text = " ".join(labels)
                verify(nodes and not re.search(r"\bPLN\b|\bzł\b", text, re.I), "Missing app / wrong currency: " + rel)
                if screen == "home":
                    digits = f"{amount // 100}.{amount % 100:02d}"
                    compact = re.sub(r"[\s,\u00a0\u202f]", "", text)
                    verify("total balance" in text.lower() and digits in compact and ("$" in text or "USD" in text),
                           "Home XML does not include the expected English label, currency and balance: " + rel)
        verify(home_brightness[1] - home_brightness[0] > 25, "Not two visually distinct themes: " + form)
    verify(len(files) == len(THEMES)*(2*len(SCREENS)+len(WATCH)) and len(set(files.values())) == len(files), "Incomplete or repeated screenshots")
    return files, dimensions, projection


def package(gallery):
    files, sizes, data = check_gallery(gallery)
    checksums = "".join(f"{digest}  {name}\n" for name,digest in sorted(files.items()))
    account_names = ", ".join(a["name"] for a in data["accounts"])
    dollar = f"${data['balanceMinor']/100:,.2f}"
    date = data["asOf"]
    section = "\n".join(f"- {name.title()}: {w} × {h} px" for name,(w,h) in sizes.items())
    readme = (f"# KOVA — English / USD gallery\n\n"
              f"{len(files)} original Android PNG captures, dated {date}. All money and records are fictional demo data.\n\n"
              f"{section}\n\n"
              f"Each device has a dark/ and light/ folder. Phone and tablet each include 14 screens "
              f"per theme; Wear OS includes {len(WATCH)} per theme: {', '.join(WATCH)}. The filename is the screen identifier.\n\n"
              f"The same {date} ledger is used throughout: total balance {dollar}; accounts: {account_names}. "
              f"The watch shows the same balance and category shares as the phone's overview. "
              f"The watch shows up to six individually rounded shares, which need not total 100%. "
              f"The shopping list is empty in this household; the task list has three real demo tasks. "
              f"The running and paused timer show illustrative in-progress states at the same job, not additional completed shifts or income. "
              f"The captures use real app screens in an isolated QA "
              f"environment; Premium access is synthetic, not a Play purchase.\n\n"
              "Files are full-resolution and have not been retouched. No emulator state, APKs, "
              "hierarchies or diagnostic logs are included in the ZIP. "
              "SHA256SUMS.txt lists the SHA-256 hash of every image.\n")
    (gallery / "README.md").write_text(readme, encoding="utf-8", newline="\n")
    (gallery / "SHA256SUMS.txt").write_text(checksums, encoding="utf-8", newline="\n")
    archive = gallery.with_name(gallery.name + ".zip")
    names = sorted([*files, "README.md", "SHA256SUMS.txt"])
    # Do not replace an earlier good ZIP until the new archive has passed integrity/allowlist checks.
    with tempfile.TemporaryDirectory(prefix="kova-gallery-", dir=gallery.parent) as tmp:
        candidate = Path(tmp) / archive.name
        with zipfile.ZipFile(candidate, "w", compression=zipfile.ZIP_STORED) as out:
            for name in names:
                out.write(gallery / name, name)
        with zipfile.ZipFile(candidate) as z:
            verify(z.testzip() is None and z.namelist() == names, "ZIP integrity or allowlist failure")
            for name, digest in files.items():
                verify(hashlib.sha256(z.read(name)).hexdigest() == digest, "ZIP changed PNG: " + name)
        candidate.replace(archive)
    print(json.dumps({"result":"PASS","files":len(files),"archive":archive.name,"archiveSha256":sha(archive),
                      "dimensions":sizes,"balanceMinor":data["balanceMinor"],"asOf":date}))


if __name__ == "__main__":
    package(Path(sys.argv[1]).resolve(strict=True))
