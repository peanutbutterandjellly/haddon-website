# the master switch. switch to true to rebuild all. 
FORCE_REBUILD = False


import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).resolve().parent

gallery = Path(r"C:\Users\haddo\OneDrive\Pictures\cool-ideas-photography\curated-selection")
public_gallery = root / "gallery"
thumbnails = root / "thumbnails"

if not gallery.is_dir():
    print("What the fuck")
    raise FileNotFoundError(gallery)
    

public_gallery.mkdir(exist_ok=True)
thumbnails.mkdir(exist_ok=True)

photos = []

namespaces = {
    "digiKam": "http://www.digikam.org/ns/1.0/",
    "rdf": "http://www.w3.org/1999/02/22-rdf-syntax-ns#"
}


def create_web_copies(image, filename):

    # flip dat
    image = ImageOps.exif_transpose(image)
    image = image.convert("RGB")

    # reset
    clean = Image.new("RGB", image.size)
    clean.paste(image)

    # large...
    clean.thumbnail((1800, 1800), Image.Resampling.LANCZOS)

    clean.save(
        public_gallery / filename,
        format="JPEG",
        quality=82,
        optimize=True,
        progressive=True
    )

    # thubmby
    clean.thumbnail((720, 720), Image.Resampling.LANCZOS)

    clean.save(
        thumbnails / filename,
        format="JPEG",
        quality=75,
        optimize=True,
        progressive=True
    )


def needs_processing(file):

    large = public_gallery / file.name
    small = thumbnails / file.name

    # 2 copies?
    if not large.is_file() or not small.is_file():
        return True

    # find mod time
    original_time = file.stat().st_mtime_ns

    # any outdated?
    if large.stat().st_mtime_ns < original_time:
        return True

    if small.stat().st_mtime_ns < original_time:
        return True

    return False



for file in sorted(gallery.iterdir()):

    if file.suffix.lower() not in [".jpg", ".jpeg"]:
        continue

    photo = {
        "filename": file.name,
        "people": [],
        "location": [],
        "things": [],
        "color": [],
        "type": [],
        "date": None
    }

 # meta data stuff
    data = file.read_bytes()
    xmp = re.search(
        rb"<x:xmpmeta\b.*?</x:xmpmeta>",
        data,
        re.DOTALL
    )

    # OKKKKKKKKKK
    if xmp:
        metadata = ET.fromstring(xmp.group())

        tags = metadata.findall(
            ".//digiKam:TagsList//rdf:li",
            namespaces
        )

        for tag in tags:
            category, separator, value = tag.text.partition("/")

            category = category.lower()
            if category == "category":
                  category = "type"

            if separator and category in ["people", "location", "things", "color", "type" ]:
                photo[category].append(value)

    # capture date
    
    # Extract the original capture date
    with Image.open(file) as image:
        exif = image.getexif()
        date = exif.get_ifd(34665).get(36867)

        if date:
            photo["date"] = date[:10].replace(":", "-")

        if FORCE_REBUILD or needs_processing(file):
            create_web_copies(image, file.name)
            print(f"Processed: {file.name}")
        else:
            print(f"Skipped: {file.name}")

    photos.append(photo)

# Save the completed catalog
with open(root / "photos.json", "w", encoding="utf-8") as output:
    json.dump(photos, output, indent=4, ensure_ascii=False)

print(f"Catalog generated! {len(photos)} photographs.")

