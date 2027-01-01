"""Stable display-only Japanese glossary, after asset generation. IDs remain unchanged."""
from pathlib import Path
REPLACEMENTS={'芽蹄':'メテ','刻脚':'コクアシ','裂穹':'レッキュウ','霞背獣':'カスミ','燈尾虫':'トウビムシ'}
root=Path(__file__).resolve().parents[1]
p=root/'resource_pack/texts/ja_JP.lang';lines=[]
for line in p.read_text(encoding='utf8').splitlines():
    if '=' in line:
        key,value=line.split('=',1)
        if key.startswith(('entity.lanternmap:','item.lanternmap:')):
            for old,new in REPLACEMENTS.items():value=value.replace(old,new)
        if key=='item.lanternmap:trail_ration.name':value='携帯食'
        line=key+'='+value
    lines.append(line)
p.write_text('\n'.join(lines)+'\n',encoding='utf8')
