# Idea management · Knauf Insulation

Přehled zlepšovacích nápadů z exportu POKA (šablona *Zlepšovací nápad*): manažerský dashboard, analýza, žebříček zlepšovatelů, akční seznam otevřených nápadů, návratnost (ROI) a benchmark se světovými studiemi. Česky i anglicky (v angličtině částky v EUR), světlý i tmavý režim, export do Excelu a PowerPointu – včetně kompletního excelového přehledu (sešit s dashboardem, vzorci a grafy), který aplikace naplní aktuálními daty.

**Aplikace neobsahuje žádná firemní data.** Po otevření nahrajte export *Form completions* z POKA (.xlsx) – nebo celý sešit `Idea_Management_Krupka.xlsx` včetně doplňkových nápadů a korekcí. Soubor se zpracuje jen ve vašem prohlížeči a nikam se neodesílá. Nastavení, korekce a doplňkové nápady se ukládají jen v daném prohlížeči a lze je zálohovat do souboru JSON.

Otevřít: https://holyvatz-cyber.github.io/idea-management/

## Pro údržbu
- `index.html` – hotová aplikace v jednom souboru (funguje i offline).
- `src/` – zdrojový kód (výpočty `core.js`, texty `i18n.js`, rozhraní `ui.js`, exporty a start `app.js`, styly `app.css`).
- `vendor/` – Chart.js 4.4.1, SheetJS, PptxGenJS 3.12.0.
- Po úpravě zdrojů spusťte `python3 build.py`, který znovu sestaví `index.html`.
