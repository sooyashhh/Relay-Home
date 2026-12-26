"""Annotate and check the native chart's existing Excel data."""
from io import BytesIO
import sys,json
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from openpyxl import load_workbook
from openpyxl.styles import Font

src, dest = sys.argv[1:]
stats=json.loads(Path('deliverables/report/results-v1.json').read_text('utf8'))['benchmark']['metrics']
with ZipFile(src) as original, ZipFile(dest,'w',compression=ZIP_DEFLATED) as output:
    assert len([n for n in original.namelist() if n.endswith('.xlsx')])==1
    for name in original.namelist():
        data=original.read(name)
        if name.endswith('.xlsx'):
            book=load_workbook(BytesIO(data))
            ws=book.active
            for i,key in enumerate(['fp','fn'],2):
                assert ws[f'B{i}'].value==stats['fixed'][key]
                assert ws[f'D{i}'].value==stats['personalized'][key]
            ws['A1']='Error category'
            ws['C1']='Error category'
            ws['A5']='Source'
            ws['B5']='Relay Home, results-v1.json, benchmark.metrics, FP and FN counts'
            for col in 'ABCD': ws.column_dimensions[col].width=24
            for row in ws:
                for c in row:
                    c.font=Font(name='Arial',size=11,bold=c.row==1)
            buf=BytesIO()
            book.save(buf)
            data=buf.getvalue()
        output.writestr(name,data)
