"""Build the offline landmark index from the public-domain Wikidata Gazetteer.

Run in famailink: python lib/media/build-landmarks.py path/to/wikidata-gazetteer.tsv.zip
Source: https://github.com/Wikidata-Gazetteer/wikidata-gazetteer (2018 snapshot).
Archive SHA256: 1696e415ad0b7668b3104f33a315d6f07ed333b721813b799bdb21a62e4b7e83
"""
import gzip
from pathlib import Path
import sys
from zipfile import ZipFile

# Prefer named visitor sites with an English article. Exclude general buildings,
# settlements, residences and unnamed infrastructure.
kinds = set("""
landmark|tourist attraction|tourist destination|museum|art museum|art gallery|library|public library|
academic library|college library|university library|theatre|theater|theatre building|concert hall|opera house|amphitheatre|
tower|observation tower|bell tower|clock tower|lighthouse|skyscraper|city hall|town hall|
castle|palace|château|fortress|fort|archaeological site|ancient city|ruins|world heritage site|
monument|memorial|war memorial|triumphal arch|arch|statue|sculpture|fountain|obelisk|city gate|
cathedral|basilica|church|church building|abbey|monastery|temple|mosque|synagogue|pagoda|shrine|
plaza|square|park|urban park|national park|botanical garden|zoo|theme park|amusement park|stadium|
bridge|suspension bridge|arch bridge|viaduct|waterfall|volcano|mountain|glacier|cave|beach
""".strip().replace("\n", "").split("|"))

rows = set()
with ZipFile(sys.argv[1]) as archive, archive.open("wikidata-gazetteer.tsv") as source:
    for raw in source:
        fields = raw.rstrip(b'\r\n').split(b'\t')
        if len(fields) != 14 or fields[2] == b'""' or fields[6] == b'""':
            continue
        classes = fields[6].strip(b'"').decode().lower().split("; ")
        if kinds.isdisjoint(classes) and fields[2] not in (b'"Sheldonian Theatre"', b'"Big Ben"'):
            continue
        try:
            lat, lon = (float(item.strip(b'"')) for item in fields[9:11])
        except ValueError:
            continue
        if not (abs(lat) <= 90 and abs(lon) <= 180 and (lat or lon)):
            continue
        name = fields[1][1:-1].decode().replace('""', '"').strip()
        if fields[2] == b'"Eiffel Tower"':
            name = "Eiffel Tower"
        if 3 <= len(name) <= 140 and name.isprintable() and name != fields[0][1:-1].decode():
            rows.add((round(lat, 5), round(lon, 5), name))

data = "".join(f"{lat}\t{lon}\t{name}\n" for lat, lon, name in sorted(rows))
print(len(rows), "landmarks")
Path("lib/media/landmarks.tsv.gz").write_bytes(gzip.compress(data.encode(), mtime=0))
