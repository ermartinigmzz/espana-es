"""Actualiza el nomenclátor municipal oficial del INE; nunca fabrica URLs ni códigos DIR3.
Uso: python scripts/refresh-municipalities.py [URL_XLSX_OFICIAL_INE]
Solo sustituye la instantánea tras validar provincias, códigos únicos y tamaño.
"""
import datetime, hashlib, io, json, pathlib, re, sys, urllib.request, zipfile
import xml.etree.ElementTree as ET
from urllib.parse import urlparse
url=sys.argv[1] if len(sys.argv)>1 else 'https://www.ine.es/daco/daco42/codmun/26codmun.xlsx'
u=urlparse(url)
if u.scheme!='https' or u.netloc!='www.ine.es' or not re.fullmatch(r'/daco/daco42/codmun/\d{2}codmun.xlsx',u.path):raise ValueError('Se requiere un XLSX oficial INE de municipios')
with urllib.request.urlopen(url,timeout=30) as response:blob=response.read(10_000_000)
ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
with zipfile.ZipFile(io.BytesIO(blob)) as archive:
 strings=[''.join(e.itertext()) for e in ET.fromstring(archive.read('xl/sharedStrings.xml')).findall('s:si',ns)]
 rows=[row for sheet in sorted(archive.namelist()) if re.fullmatch(r'xl/worksheets/sheet\d+.xml',sheet) for row in ET.fromstring(archive.read(sheet)).findall('.//s:row',ns)]
provinces={};province_name='';reference='';codes=set()
for row in rows:
 cells={}
 for cell in row:
  v=cell.findtext('s:v','',ns)
  cells[re.sub(r'\d','',cell.attrib['r'])]=strings[int(v)] if cell.get('t')=='s' else v
 if len(cells)==1 and cells.get('A'):
  if not reference:reference=cells['A']
  else:province_name=cells['A']
 if not (re.fullmatch(r'\d{2}',cells.get('A','')) and re.fullmatch(r'\d{3}',cells.get('B','')) and cells.get('D')):continue
 p=cells['A'];code=p+cells['B']
 if code in codes:raise ValueError('Código municipal duplicado: '+code)
 codes.add(code)
 provinces.setdefault(p,{'code':p,'name':province_name,'entities':[]})['entities'].append({'name':'Ayuntamiento de '+cells['D'],'code':code})
if len(provinces)!=52 or len(codes)<8000:raise ValueError('Descarga incompleta; se conserva la instantánea anterior')
path=pathlib.Path('data/admin-sedes-sources.json');data=json.loads(path.read_text())
data['municipal_directory']={'source':url,'sha256':hashlib.sha256(blob).hexdigest(),'reference':reference,'retrieved_at':datetime.date.today().isoformat(),'complete_provinces':True,'code_system':'INE','notes':'Nombres y códigos municipales INE; NO acredita sedes o trámites. Los enlaces de descubrimiento provincial son del PAG. No inventar dominios ni derivar códigos DIR3 de los códigos INE.','provinces':list(provinces.values())}
path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'provinces':len(provinces),'municipalities':len(codes),'reference':reference},ensure_ascii=False))
