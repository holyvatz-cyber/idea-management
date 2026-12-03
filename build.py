import base64,pathlib,re
B=pathlib.Path(__file__).parent
tpl=(B/'src/index.template.html').read_text(encoding='utf-8')
logo='data:image/png;base64,'+base64.b64encode((B/'src/logo.png').read_bytes()).decode()
js='\n'.join((B/'src'/f).read_text(encoding='utf-8') for f in ('core.js','i18n.js','ui.js','app.js','wbexport.js'))
import json
wbtpl=base64.b64encode((B/'src/wb_template.xlsx').read_bytes()).decode()
wbmeta=json.dumps(json.loads((B/'src/wb_meta.json').read_text(encoding='utf-8')),ensure_ascii=False)
rep={'{{CSS}}':(B/'src/app.css').read_text(encoding='utf-8'),'{{LOGO}}':logo,'{{APP}}':js,
     '{{CHART}}':(B/'vendor/chart.umd.js').read_text(encoding='utf-8'),'{{XLSX}}':(B/'vendor/xlsx.full.min.js').read_text(encoding='utf-8'),'{{PPTX}}':(B/'vendor/pptxgen.bundle.js').read_text(encoding='utf-8'),'{{FFLATE}}':(B/'vendor/fflate.min.js').read_text(encoding='utf-8'),'{{WBTPL}}':wbtpl,'{{WBMETA}}':wbmeta}
out=tpl
for k,v in rep.items():
    assert k in out,k; out=out.replace(k,v.replace('</script>','<\\/script>') if k!='{{CSS}}' and k!='{{LOGO}}' else v)
(B/'index.html').write_text(out,encoding='utf-8'); print('index.html',len(out))
