import re
from pathlib import Path

root = Path('/home/ubuntu/iraq-atlas-work')
data_path = root / 'src/data/iraqData.ts'
pop_path = root / 'population-data.js'
s = data_path.read_text()
pop = pop_path.read_text()

# Parse the published 2024 district catalog.
section = pop.split('const DISTRICTS = {', 1)[1].split('\n};', 1)[0]
catalog = {}
for gov, body in re.findall(r'"([^"]+)":\[(.*?)\](?=,?\n)', section, re.S):
    catalog[gov] = [(n, int(v)) for n, v in re.findall(r'\["([^"]+)",(\d+)\]', body)]

gov_keys = {
    'دهوك':'duhok','أربيل':'erbil','السليمانية':'sulaymaniyah','نينوى':'nineveh',
    'كركوك':'kirkuk','صلاح الدين':'saladin','ديالى':'diyala','الأنبار':'anbar',
    'بغداد':'baghdad','بابل':'babil','كربلاء':'karbala','النجف':'najaf',
    'القادسية':'qadisiyyah','واسط':'wasit','ميسان':'maysan','ذي قار':'dhiqar',
    'المثنى':'muthanna','البصرة':'basra'
}

def norm(x):
    x = x.replace('قضاء ', '').replace('فضاء ', '').replace('أبي ', 'ابو ').replace('أبو ', 'ابو ')
    x = x.replace('آل ', '').replace('كەلار','كلار').replace('كۆیة','كوية').replace('ئاكرى','عقرة')
    x = x.replace('ئامێدى','العمادية').replace('هەڵەبجە','حلبجة').replace('جەمجەمال','جمجمال')
    x = x.replace('پشدەر','بشدر').replace('هەرير','حرير').replace('خەبات','خبات')
    x = x.replace('ە','ه').replace('ێ','ي').replace('ۆ','و').replace('ى','ي')
    x = re.sub(r'[^\u0600-\u06FFa-zA-Z0-9]+','',x).lower()
    return x

# Fix known merged district labels. Their counterpart districts are added from the official catalog below.
repls = {
    'قضاء القائم والرطبة':'قضاء القائم',
    'قضاء المناذرة والمشخاب':'قضاء المناذرة',
    'قضاء الحي والنعمانية':'قضاء الحي',
    'قضاء قلعة صالح وعلي الغربي':'قضاء قلعة صالح',
    'قضاء الشطرة والرفاعي':'قضاء الشطرة',
}
for a,b in repls.items(): s = s.replace(a,b)

# Update governorate totals to the final 2024 census totals.
gov_pop = {
 'duhok':1599871,'nineveh':4261980,'sulaymaniyah':2401724,'kirkuk':2034627,
 'erbil':2517534,'diyala':1934504,'anbar':2004418,'baghdad':9780429,
 'babil':2482324,'karbala':1754065,'wasit':1644273,'saladin':1774542,
 'najaf':1950833,'qadisiyyah':1477310,'muthanna':1043087,'dhiqar':2499468,
 'maysan':1293636,'basra':3664168
}
for key, value in gov_pop.items():
    pat = rf'(  {key}: \{{.*?\n    population:) \d+'
    s, n = re.subn(pat, rf'\g<1> {value}', s, count=1, flags=re.S)
    if n != 1: raise RuntimeError(f'population not updated: {key}')

# Locate a governorate aqdiyah array and inject official districts missing from the original summary.
def aqdiyah_end(text, start):
    i = text.index('[', start)
    depth = 0; quote = None; esc = False
    for j in range(i, len(text)):
        c = text[j]
        if quote:
            if esc: esc = False
            elif c == '\\': esc = True
            elif c == quote: quote = None
        else:
            if c in "'\"`": quote = c
            elif c == '[': depth += 1
            elif c == ']':
                depth -= 1
                if depth == 0: return j
    raise RuntimeError('unclosed aqdiyah')

def district_names_in(block):
    return [norm(x) for x in re.findall(r"^        name: '([^']+)'", block, re.M)]

def slug(x):
    # Stable ASCII ids; names remain Arabic in the UI.
    return re.sub(r'[^a-z0-9]+','-',x.lower()).strip('-')

def district_obj(gkey, idx, name, value):
    sid = f'{gkey}-district-{idx+1}'
    cid = f'{sid}-center'
    return f"""      {{
        id: '{sid}',
        name: 'قضاء {name}',
        population: {value},
        summary: 'وحدة إدارية رسمية ضمن محافظة {gkey}، ويعرض هذا السجل مركز القضاء ونشاطه المحلي ضمن بيانات التعداد السكاني 2024.',
        nawahi: [
          {{
            id: '{cid}',
            name: 'ناحية مركز قضاء {name}',
            population: {value},
            summary: 'مركز القضاء والتجمع الحضري الرئيس والخدمات الإدارية المحلية.',
            highlights: ['مركز الإدارة المحلية', 'الأسواق والخدمات اليومية', 'الطرق الرابطة بالمحافظة'],
          }},
        ],
      }}"""

# Existing names are used as-is. Add every 2024 district that is absent, without changing components/types.
for gov_ar, districts in catalog.items():
    gkey = gov_keys[gov_ar]
    marker = f'  {gkey}: {{'
    gs = s.index(marker)
    ge = s.find('\n  },\n', gs)
    if ge < 0: raise RuntimeError(f'governorate end not found: {gkey}')
    block = s[gs:ge]
    existing = set(district_names_in(block))
    additions=[]
    for name, value in districts:
        if norm(name) in existing: continue
        additions.append(district_obj(gkey, len(existing)+len(additions), name, value))
    if additions:
        aq_start = s.index('aqdiyah: [', gs, ge)
        end = aqdiyah_end(s, aq_start)
        insertion = ',\n' + ',\n'.join(additions)
        s = s[:end] + insertion + s[end:]

# Remove literal ellipsis markers if inherited from future placeholder text (none should remain).
s = s.replace('// TODO', '').replace('...', '…')
data_path.write_text(s)
print('catalog districts:', sum(len(v) for v in catalog.values()))
print('output bytes:', len(s))
