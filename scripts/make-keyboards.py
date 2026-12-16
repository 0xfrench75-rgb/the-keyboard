# Draws the keyboard pictures in images/. Usage: python3 scripts/make-keyboards.py images
import sys, os, html
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
M = '◌'  # dotted circle for combining marks
def sp(s): return s.split()
L = [
 ('english','English','US QWERTY',[sp('Q W E R T Y U I O P'),sp('A S D F G H J K L'),sp('Z X C V B N M')]),
 ('korean','Korean','Dubeolsik',[sp('ㅂ ㅈ ㄷ ㄱ ㅅ ㅛ ㅕ ㅑ ㅐ ㅔ'),sp('ㅁ ㄴ ㅇ ㄹ ㅎ ㅗ ㅓ ㅏ ㅣ'),sp('ㅋ ㅌ ㅊ ㅍ ㅠ ㅜ ㅡ')]),
 ('japanese','Japanese','JIS kana',[sp('た て い す か ん な に ら せ'),sp('ち と し は き く ま の り れ'),sp('つ さ そ ひ こ み も ね る め')]),
 ('russian','Russian','ЙЦУКЕН',[sp('Й Ц У К Е Н Г Ш Щ З Х Ъ'),sp('Ф Ы В А П Р О Л Д Ж Э'),sp('Я Ч С М И Т Ь Б Ю')]),
 ('german','German','QWERTZ',[sp('Q W E R T Z U I O P Ü'),sp('A S D F G H J K L Ö Ä'),sp('Y X C V B N M')]),
 ('french','French','AZERTY',[sp('A Z E R T Y U I O P'),sp('Q S D F G H J K L M'),sp('W X C V B N , ; : !')]),
 ('greek','Greek','Standard',[sp('; ς Ε Ρ Τ Υ Θ Ι Ο Π'),sp('Α Σ Δ Φ Γ Η Ξ Κ Λ'),sp('Ζ Χ Ψ Ω Β Ν Μ')]),
 ('arabic','Arabic','Arabic 101',[sp('ض ص ث ق ف غ ع ه خ ح ج د'),sp('ش س ي ب ل ا ت ن م ك ط'),sp('ئ ء ؤ ر لا ى ة و ز ظ')]),
 ('hebrew','Hebrew','Standard',[sp("/ ' ק ר א ט ו ן ם פ"),sp('ש ד ג כ ע י ח ל ך ף'),sp('ז ס ב ה נ מ צ ת ץ')]),
 ('thai','Thai','Kedmanee',[['ๆ','ไ','ำ','พ','ะ',M+'ั',M+'ี','ร','น','ย','บ','ล'],['ฟ','ห','ก','ด','เ',M+'้',M+'่','า','ส','ว','ง'],['ผ','ป','แ','อ',M+'ิ',M+'ื','ท','ม','ใ','ฝ']]),
]
K, G, P = 52, 6, 20
offsets = [0, 0.35, 0.85]
for slug, name, layout, rows in L:
    width = int(P*2 + max((offsets[i] + len(r)) * (K+G) for i, r in enumerate(rows)) + (K+G)*0.6)
    top = 56
    space_y = top + 3*(K+G)
    height = space_y + K + P
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-label="{name} keyboard ({layout})">',
             f'<rect x="1" y="1" width="{width-2}" height="{height-2}" rx="16" fill="#2b2d33" stroke="#17181c" stroke-width="2"/>',
             f'<text x="{P}" y="36" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="20" font-weight="700" fill="#f2f2f2">{html.escape(name)}</text>',
             f'<text x="{width-P}" y="36" text-anchor="end" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="15" fill="#a9abb3">{html.escape(layout)}</text>']
    for i, r in enumerate(rows):
        y = top + i*(K+G)
        for j, ch in enumerate(r):
            x = P + (offsets[i] + j) * (K+G)
            parts.append(f'<rect x="{x:.1f}" y="{y}" width="{K}" height="{K}" rx="8" fill="#f4f4f6" stroke="#c9cad0"/>')
            parts.append(f'<text x="{x+K/2:.1f}" y="{y+K/2+8}" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, Noto Sans, sans-serif" font-size="24" fill="#1d1d1f">{html.escape(ch)}</text>')
    sx = P + 2.5*(K+G); sw = (width - 2*sx)
    parts.append(f'<rect x="{sx:.1f}" y="{space_y}" width="{sw:.1f}" height="{K}" rx="8" fill="#f4f4f6" stroke="#c9cad0"/>')
    parts.append('</svg>')
    open(os.path.join(out, f'keyboard-{slug}.svg'), 'w', encoding='utf-8').write('\n'.join(parts)+'\n')
    print(slug, width, height)
