"""Run with kerala_dishes.csv and meal_pairs.json from the pinned Kerala Recipes dataset."""
import csv,json,sys
from pathlib import Path
base=Path(__file__).resolve().parent
with open(sys.argv[1],encoding='utf8') as f: dishes={r['id']:r for r in csv.DictReader(f)}
edges={(p['from'],p['to']) for p in json.loads(Path(sys.argv[2]).read_text())['pairings']}
with (base/'kerala.csv').open() as f: rows=list(csv.DictReader(f))
metadata={}
for row in rows:
 ids=row['dishes'].split()
 metadata['recipe-v1-'+row['key']]={'malayalam':' · '.join(dishes[i]['name_ml'] for i in ids),'dishes':ids,'paired':any((a,b) in edges for a in ids for b in ids)}
with (base/'recipes.csv').open() as f: originals=[r for r in csv.DictReader(f) if not r['key'].startswith('kl')]
with (base/'recipes.csv').open('w',newline='') as f:
 writer=csv.DictWriter(f,fieldnames=list(originals[0]),extrasaction='ignore',lineterminator='\n')
 writer.writeheader();writer.writerows(originals+rows)
(base.parent/'mobile/src/data/kerala.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2)+'\n')
print(len(metadata),sum(m['paired'] for m in metadata.values()))
