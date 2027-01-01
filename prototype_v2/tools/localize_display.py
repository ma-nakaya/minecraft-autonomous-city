"""Generate one glossary for Japanese on-screen text and RP translations."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
mapping=json.loads((root/'tools/readable_ja.json').read_text(encoding='utf8'))
pattern=re.compile('|'.join(re.escape(k) for k in sorted(mapping,key=lambda k:-len(k))))
for p in [root/'resource_pack/texts/ja_JP.lang']:
    lines=[]
    for line in p.read_text(encoding='utf8').splitlines():
        if '=' in line:
            key,value=line.split('=',1);value=pattern.sub(lambda m:mapping[m.group()],value)
            line=key+'='+value
        lines.append(line)
    p.write_text('\n'.join(lines)+'\n',encoding='utf8')
(root/'behavior_pack/scripts/readable_terms.js').write_text('export const READABLE_TERMS=Object.freeze('+json.dumps(mapping,ensure_ascii=False,indent=2)+');\n',encoding='utf8')
