INK, PAPER, SAND, GREY = '#2b1f3f', '#fff8ec', '#f1e4cc', '#5b4d70'
BIG = "'Titan One', 'PingFang TC', 'Noto Sans TC', sans-serif"
A = {'race': '/_blob/55273566b5bb10d62fb1d5f90a62534d', 'tv': '/_blob/4c5cd7f600ae6a39ef37640a111a4943', 'a': '/_blob/f3ed9133a423caba3d8e003252b4429e', 'b': '/_blob/e7dfe32dcb6c6d86af1cb59f4344a367', 'c': '/_blob/013d0c21cf5289f274d9b2c36e4290d5'}
n = 0
def jacket(c1, c2, p, w, sw=3):
    global n; n += 1; i = f'j{n}'
    pat = {'Plain': '', 'Hoops': '<rect x="25" y="57" width="70" height="11"></rect><rect x="25" y="79" width="70" height="11"></rect><rect x="25" y="101" width="70" height="11"></rect>',
      'Stripes': '<rect x="38" y="40" width="9" height="84"></rect><rect x="55.500" y="40" width="9" height="84"></rect><rect x="73" y="40" width="9" height="84"></rect>', 'Sash': '<path d="M30 44H50L90 108V124H78Z"></path>',
      'Chevron': '<path d="M28 56L60 84L92 56V74L60 102L28 74Z"></path>', 'Spots': ''.join(f'<circle cx="{x}" cy="{y}" r="7"></circle>' for x, y in [(46,60),(74,60),(60,77),(44,94),(76,94),(60,111)])}[p]
    st = f'stroke="#0b1524" stroke-width="{sw}" stroke-linejoin="round"'
    return (f'<svg width="{w}" height="{round(w*128/120)}" viewBox="0 0 120 128" aria-hidden="true" style="flex: none; display: block"><defs><clipPath id="{i}"><path d="M42 42H78L89 54L85 122H35L31 54Z"></path></clipPath></defs>'
      f'<path d="M42 42C28 44 20 55 13 92L30 98L37 66Z" fill="{c1}" {st}></path><path d="M78 42C92 44 100 55 107 92L90 98L83 66Z" fill="{c1}" {st}></path><path d="M42 42H78L89 54L85 122H35L31 54Z" fill="{c1}"></path><g clip-path="url(#{i})" fill="{c2}">{pat}</g>'
      f'<path d="M42 42H78L89 54L85 122H35L31 54Z" fill="none" {st}></path><path d="M37 32C37 12 47 4 60 4S83 12 83 32Q60 24 37 32Z" fill="{c2}" {st}></path><path d="M76 25Q94 24 99 33Q86 36 74 31Z" fill="{c2}" {st}></path></svg>')
# gate: jockey, short name, horse, colours, pattern, person?, text on the row, style
R = {1: ('Captain Koi', 'Koi', 'Morning Star', '#6a4bd1', '#ffb62e', 'Hoops', 0, '', 'Closer'), 2: ('Ben', 'Ben', 'Jade Lantern', '#c9342a', '#ffffff', 'Hoops', 1, '#ffffff', 'Leader'), 3: ('Ann', 'Ann', 'Copper Kettle', '#17795a', '#ffffff', 'Plain', 1, '#ffffff', 'Stalker'),
     4: ('Auntie Plum', 'Plum', 'Night Ferry', '#1f63c4', '#ffd23f', 'Stripes', 0, '', 'Stalker'), 5: ('Uncle Tram', 'Tram', 'Lucky Plum', '#ff8a2a', '#26303f', 'Chevron', 0, '', 'Leader'), 6: ('Miss Lantern', 'Lantern', 'Silver Wok', '#ef6fae', '#ffffff', 'Spots', 0, '', 'Closer'),
     7: ('Cat', 'Cat', 'Harbour Mist', '#ffc93c', '#c9342a', 'Sash', 1, INK, 'Closer'), 8: ('Professor Abacus', 'Abacus', 'Red Envelope', '#26303f', '#ff8a2a', 'Hoops', 0, '', 'Stalker'), 9: ('Old Anchor', 'Anchor', 'Bamboo Flyer', '#ffffff', '#2f7fe0', 'Stripes', 0, '', 'Stalker'), 10: ('Doctor Dumpling', 'Dumpling', 'Paper Kite', '#7fc93f', '#6a4bd1', 'Chevron', 0, '', 'Closer')}
def tile(g, w=28, box=38): r = R[g]; return f'<span style="flex: none; width: {box}px; height: {box}px; border-radius: 9px; background: {PAPER}; display: grid; place-items: center">{jacket(r[3], r[4], r[5], w)}</span>'
def row(num, g, right, horse=True, me=False, h=48):
    r = R[g]
    if r[6]:
        two = f'<span style="font-size: 13px; line-height: 1.2">{r[2]}</span>' if horse else ''
        return (f'<li style="display: flex; align-items: center; gap: 9px; box-sizing: border-box; min-height: {h}px; padding: 4px 12px 4px 10px; border-radius: 12px; background: {r[3]}; color: {r[7]}{"; box-shadow: inset 0 0 0 3px " + INK if me else ""}"><b style="flex: none; width: 21px; font: 400 18px {BIG}">{num}</b>{tile(g)}'
                f'<span style="flex: 1; min-width: 0; display: flex; flex-direction: column"><b style="font: 400 20px/1.15 {BIG}">{r[0]}</b>{two}</span>{right}</li>')
    small = f'<span style="color: {GREY}; font-size: 13px; white-space: nowrap">{r[2]}</span>' if horse else ''
    return (f'<li style="display: flex; align-items: center; gap: 9px; box-sizing: border-box; min-height: 30px; padding: 2px 12px 2px 10px; border-radius: 9px; background: #ffffff"><b style="flex: none; width: 21px; font-size: 14px">{num}</b><span style="flex: none; width: 38px; display: grid; place-items: center">{jacket(r[3], r[4], r[5], 22, 4)}</span>'
            f'<span style="flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 7px"><b style="font-size: 14px; white-space: nowrap">{r[0]}</b>{small}</span>{right}</li>')
def tail(t, person): return f'<span style="flex: none; font-size: {15 if person else 13}px; font-weight: {800 if person else 600}">{t}</span>'
def ol(items): return '<ol style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px">' + ''.join(items) + '</ol>'
def btn(t, main=True, flex='1'):
    look = f"background: #c9342a; color: #ffffff; font: 400 20px {BIG}" if main else f'background: {SAND}; color: {INK}; font-weight: 800; font-size: 16px'
    return f'<button type="button" style="flex: {flex}; min-height: 52px; border: 0; border-radius: 14px; {look}">{t}</button>'
def page(file, title, w, h, body):
    open(f'project/{file}.dc.html', 'w').write(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;800&family=Titan+One&display=swap">
<style>
body{{margin:0}}
a{{color:#2b1f3f}}a:hover{{color:#c9342a}}
button{{font:inherit;color:inherit}}
</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{w},"height":{h}}}}}'>
class Component extends DCLogic {{ renderVals() {{ return {{}}; }} }}
</script>
</body>
</html>
''')
def phone(file, title, hero, inner, pos='center'):
    pic = f'<img src="{A[hero]}" alt="" style="position: absolute; left: 0; top: 0; width: 390px; height: auto; display: block">' if hero else ''
    page(file, title, 390, 844, f'<div style="position: relative; width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; background: #1c6b46; color: {INK}; font-family: Nunito, sans-serif; font-weight: 600; font-size: 16px; line-height: 1.35">{pic}<div style="position: relative; box-sizing: border-box; background: {PAPER}; border-radius: 24px 24px 0 0; padding: 16px; display: flex; flex-direction: column; gap: 11px">{inner}</div></div>')
H = lambda t, extra='': f'<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 12px"><h1 style="margin: 0; font: 400 27px/1.1 {BIG}">{t}</h1>{extra}</div>'
P = lambda t, c=INK: f'<p style="margin: 0; color: {c}">{t}</p>'

# 2 waiting room
size, d = open('qr.txt').read().split('|')
def who(g, state, me=False):
    r = R[g]; return f'<li style="display: flex; align-items: center; gap: 10px; min-height: 48px; box-sizing: border-box; padding: 4px 12px 4px 6px; border-radius: 12px; background: {r[3]}; color: {r[7]}">{tile(g)}<b style="flex: 1; font: 400 20px/1.15 {BIG}">{r[0]}</b><span style="font-size: 14px; font-weight: 800">{state}</span></li>'
seg = lambda items, on: f'<div style="display: grid; grid-template-columns: repeat({len(items)}, minmax(0, 1fr)); gap: 4px; padding: 4px; background: {SAND}; border-radius: 14px">' + ''.join(f'<button type="button" style="min-height: 44px; border: 0; border-radius: 11px; font-weight: 800; font-size: 14px; {"background: " + INK + "; color: #ffffff" if k == on else "background: transparent"}">{t}</button>' for k, t in enumerate(items)) + '</div>'
phone('Lobby', 'Waiting room', 'a', f'''<div style="display: flex; align-items: center; justify-content: space-between; gap: 12px"><div style="display: flex; flex-direction: column; gap: 6px"><h1 style="margin: 0; font: 400 54px/1 {BIG}; letter-spacing: 4px">TRFW</h1><span style="font-size: 14px; color: {GREY}">Friends scan this or type the code.</span></div>
<svg width="104" height="104" viewBox="-2 -2 {int(size)+4} {int(size)+4}" role="img" aria-label="QR code to join" style="flex: none; background: #ffffff; border-radius: 12px"><path d="{d}" fill="{INK}"></path></svg></div>
<ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px">{who(3, 'You, host')}{who(2, 'Ready')}{who(7, 'Ready')}
<li style="display: flex; align-items: center; gap: 10px; min-height: 44px; box-sizing: border-box; padding: 4px 12px; border-radius: 12px; border: 2px dashed #b9a88a"><b style="flex: 1; font: 400 18px/1.15 {BIG}">Dee</b><span style="font-size: 14px; font-weight: 800; color: {GREY}">Watching</span></li></ul>
{seg(['Single race', 'Cup of 3', 'Cup of 5'], 1)}{seg(['Normal', 'Expert'], 0)}
<div style="display: flex; gap: 8px">{btn('Change jacket', False)}{btn('Start cup')}</div>''')

# 3 before the race
phone('Runners', 'Before the race', 'a', H('The runners', f'<span style="font-weight: 800; color: {GREY}">Race 1 of 3</span>') + P('Keep me 3rd to 5th, just behind the leaders.') +
  ol(row(g, g, tail(R[g][8], R[g][6]), me=g == 3) for g in range(1, 11)))

# 4 during the race: names only
chip = lambda g, place, st: f'<li style="display: flex; align-items: center; gap: 8px; padding: 5px 9px 5px 5px; border-radius: 12px; background: rgba(43,31,63,.86); color: #ffffff">{tile(g, 25, 34)}<span style="flex: 1; display: flex; flex-direction: column; gap: 4px"><span style="display: flex; justify-content: space-between; font-weight: 800; font-size: 16px; line-height: 1.1"><span>{R[g][0]}</span><span>{place}</span></span><span style="height: 5px; border-radius: 3px; background: rgba(255,255,255,.25); overflow: hidden"><span style="display: block; height: 5px; width: {st}%; background: #ff8a2a"></span></span></span></li>'
bar = lambda t, c, w: f'<div style="flex: 1; display: flex; flex-direction: column; gap: 4px; font-weight: 800; font-size: 14px">{t}<div style="height: 12px; border-radius: 6px; background: rgba(255,255,255,.18); overflow: hidden"><div style="width: {w}%; height: 12px; background: {c}"></div></div></div>'
eff = ''.join(f'<span style="flex: 1; display: grid; place-items: center; border-radius: 10px; font-weight: 800; {"background: #ffc93c; color: " + INK if t == "Settle" else "background: rgba(255,255,255,.13)"}">{t}</span>' for t in ['Drive', 'Press', 'Settle', 'Rein in'])
arrow = lambda d, l: f'<button type="button" aria-label="{l}" style="flex: 1; border: 0; border-radius: 14px; background: {PAPER}; display: grid; place-items: center"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="{d}" fill="{INK}"></path></svg></button>'
page('Race', 'During the race', 390, 844, f'''<div style="position: relative; width: 390px; height: 844px; box-sizing: border-box; overflow: hidden; background: {INK}; color: #ffffff; font-family: Nunito, sans-serif; font-weight: 600; font-size: 16px; line-height: 1.35">
<img src="{A['race']}" alt="Your horse seen from behind, with Ben close on the right" style="position: absolute; left: 0; top: 0; width: 390px; height: 606px; object-fit: cover">
<div style="position: absolute; left: 14px; top: 20px; text-shadow: 0 2px 0 rgba(43,31,63,.7)"><div style="font: 400 46px/1 {BIG}">2nd</div><div style="font-weight: 800; margin-top: 4px">710 m to go</div></div>
<ul style="position: absolute; right: 10px; top: 16px; width: 158px; list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px">{chip(2, '1st', 62)}{chip(7, '8th', 88)}</ul>
<div style="position: absolute; left: 286px; top: 302px; width: 76px; text-align: center"><span style="display: inline-block; padding: 2px 11px; border-radius: 10px; border: 2px solid #ffffff; background: {R[2][3]}; font-weight: 800; font-size: 15px">Ben</span></div>
<div style="position: absolute; left: 0; right: 0; top: 606px; height: 238px; box-sizing: border-box; padding: 10px 14px 14px; display: flex; flex-direction: column; gap: 9px"><div style="display: flex; gap: 12px">{bar('Stamina', '#ff8a2a', 71)}{bar('Heart', '#ff6fa3', 58)}</div>
<div style="flex: 1; display: flex; gap: 10px">{arrow('M17 4L6 12l11 8z', 'Left')}{arrow('M7 4l11 8L7 20z', 'Right')}<div style="flex: 1.5; display: flex; flex-direction: column; gap: 4px">{eff}</div><button type="button" style="flex: .9; border: 0; border-radius: 14px; background: #c9342a; font: 400 18px/1.3 {BIG}">Whip<br><span style="font: 800 14px Nunito, sans-serif">3 left</span></button></div></div></div>''')

# 5 result
order = [(3, 74.47), (2, 74.51), (5, 75.02), (8, 75.3), (7, 75.88), (1, 76.2), (4, 76.55), (10, 76.96), (6, 77.2), (9, 77.52)]
phone('Result', 'Result', 'b', H('You won!') + P('Your horse was in its favourite spot for 71% of the run-up.') + ol(row(k + 1, g, tail(f'{t:.2f} s', R[g][6]), me=g == 3) for k, (g, t) in enumerate(order)) + f'<div style="display: flex; gap: 8px">{btn("See the standings")}</div>')

# 6 standings
pts = [12, 9, 7, 5, 4, 3, 2, 1, 0, 0]
pt = lambda k, g: f'<span style="flex: none; display: flex; gap: 12px; align-items: baseline; font-size: {15 if R[g][6] else 13}px"><span>+{pts[k]}</span><b style="min-width: 48px; text-align: right">{pts[k]} pts</b></span>'
phone('Standings', 'Cup standings', 'c', H('Standings', f'<span style="font-weight: 800; color: {GREY}">Race 1 of 3</span>') + ol(row(k + 1, g, pt(k, g), horse=False, me=g == 3, h=46) for k, (g, t) in enumerate(order)) +
  f'<div style="display: flex; align-items: center; gap: 10px; min-height: 44px; box-sizing: border-box; padding: 4px 12px; border-radius: 12px; border: 2px dashed #b9a88a"><span style="font-size: 14px; color: {GREY}">Spectator</span><b style="flex: 1; font: 400 18px/1.15 {BIG}">Dee</b><span style="font-size: 14px">picked Ann</span><b style="font-size: 15px">12 pts</b></div>' + f'<div style="display: flex; gap: 8px">{btn("Next race")}</div>')

# 7 spectator
def pickrow(g, on):
    r = R[g]; p = r[6]; bg, fg = (r[3], r[7]) if p else ('#ffffff', INK); sub = fg if p else GREY
    mark = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" style="flex: none"><path d="M4 12.500l5.500 5.500L20 7" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"></path></svg>' if on else ''
    return f'<li><button type="button" aria-pressed="{"true" if on else "false"}" style="width: 100%; min-height: {48 if p else 44}px; box-sizing: border-box; border: 0; border-radius: 12px; padding: 3px 12px 3px 6px; display: flex; align-items: center; gap: 10px; text-align: left; background: {bg}; color: {fg}{"; box-shadow: inset 0 0 0 4px " + INK if on else ""}">{tile(g, 28 if p else 25, 38 if p else 36)}<span style="flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.2"><b style="{"font: 400 20px/1.15 " + BIG if p else "font-size: 15px"}">{r[0]}</b><span style="font-size: 13px; color: {sub}">{r[2]}</span></span>{mark}</button></li>'
phone('Spectator', 'Spectator picks a runner', 'a', H('Who will do best?', f'<span style="font: 400 22px {BIG}; color: #c9342a">18 s</span>') + P('You earn the same points as your runner.') + '<ul style="list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px">' + ''.join(pickrow(g, g == 3) for g in [3, 2, 7, 1, 4, 5, 6, 8, 9, 10]) + '</ul>')

# 8 and 9 big screen
NAVY = '#0e2a4d'
badge = lambda k: ['background: #d8232a', 'background: #ffcf1f; color: #0b1524', 'background: #1f47d8', 'background: #138a43'][k] if k < 4 else 'background: #5d6773'
def tvtile(k, g):
    r = R[g]; p = r[6]; bg, fg = (r[3], r[7]) if p else ('#f4f7fa', '#0b1524')
    return f'<li style="flex: 1; min-width: 0; display: flex; flex-direction: column"><span style="display: flex; align-items: flex-end; gap: 4px; height: 56px"><b style="flex: 1; height: 44px; display: grid; place-items: center; font: 400 28px/1 {BIG}; {badge(k)}">{g}</b>{jacket(r[3], r[4], r[5], 46, 3)}</span><span style="height: 58px; box-sizing: border-box; border-top: 3px solid {NAVY}; background: {bg}; color: {fg}; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; overflow: hidden"><b style="font: 400 {27 if p else 17}px/1.1 {BIG}; white-space: nowrap">{r[1]}</b><span style="font-size: {13 if p else 12}px; font-weight: 800; line-height: 1.2; white-space: nowrap; color: {fg if p else '#45505e'}">{r[2]}</span></span></li>'
tv = lambda inner: f'<div style="position: relative; width: 1280px; height: 720px; box-sizing: border-box; overflow: hidden; background: #0b1524; color: #ffffff; font-family: Nunito, sans-serif; font-weight: 800; font-size: 20px; line-height: 1.3"><img src="{A["tv"]}" alt="The field from the television camera" style="position: absolute; left: 0; top: 0; width: 1280px; height: 720px; object-fit: cover">{inner}</div>'
running = [2, 5, 3, 8, 1, 4, 10, 6, 7, 9]
page('BigScreen', 'Big screen during the race', 1280, 720, tv(f'''<div style="position: absolute; right: 28px; top: 28px; font: 400 62px/1 {BIG}; text-shadow: 0 4px 0 #0b1524, 0 0 16px #0b1524">0:28.64</div><div style="position: absolute; right: 0; top: 112px; background: {NAVY}; border-left: 8px solid #ffcf1f; padding: 6px 30px 6px 16px; font-size: 22px">SHA TIN 沙田</div>
<div style="position: absolute; left: 30px; bottom: 28px; width: 160px; display: flex; flex-direction: column; gap: 3px; text-align: right"><svg viewBox="0 0 100 60" width="160" height="94" aria-hidden="true"><path d="M84 14H34C14 14 14 48 34 48H74" fill="none" stroke="#0b1524" stroke-width="11" stroke-linecap="round"></path><path d="M84 14H34C14 14 14 48 34 48H74" fill="none" stroke="#bfe3cf" stroke-width="7" stroke-linecap="round"></path><path d="M46 14H34C14 14 14 48 34 48H74" fill="none" stroke="#e02d2d" stroke-width="7" stroke-linecap="round"></path><circle cx="46" cy="14" r="5" fill="#ffffff" stroke="#0b1524" stroke-width="1.500"></circle><circle cx="74" cy="48" r="5" fill="#ffcf1f" stroke="#0b1524"></circle></svg><span style="background: rgba(11,21,36,.88); padding: 2px 12px; font-size: 17px"><b style="font: 400 25px/1.2 {BIG}">1180</b> m</span></div>
<ol style="position: absolute; left: 206px; right: 26px; bottom: 26px; list-style: none; margin: 0; padding: 0; display: flex; gap: 6px">{''.join(tvtile(k, g) for k, g in enumerate(running))}</ol>'''))
def tvrow(k, g, t):
    r = R[g]; p = r[6]; first = order[0][1]; time = f'1:{t-60:05.2f}' if not k else f'+{t-first:.2f}'
    return f'<li style="flex: {1.45 if p else 1}; min-height: 0; display: flex; align-items: center; gap: 14px; padding: 0 16px 0 8px; {"background: " + r[3] + "; color: " + r[7] if p else "border-top: 2px solid rgba(255,255,255,.18)"}"><b style="flex: none; width: 42px; height: {42 if p else 34}px; display: grid; place-items: center; font: 400 {24 if p else 20}px/1 {BIG}; color: #ffffff; {badge(k)}">{k+1}</b><span style="flex: none; width: 46px; display: grid; place-items: center">{jacket(r[3], r[4], r[5], 42 if p else 31, 3)}</span><span style="flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 14px; white-space: nowrap"><b style="{"font: 400 33px/1.1 " + BIG if p else "font-size: 21px"}">{r[0]}</b><span style="font-size: {19 if p else 17}px; color: {r[7] if p else '#c6d3e4'}">{r[2]}</span></span><span style="flex: none; font-size: {24 if p else 20}px">{time}</span></li>'
page('BigResult', 'Big screen result', 1280, 720, tv(f'<section style="position: absolute; left: 44px; top: 36px; width: 640px; height: 648px; box-sizing: border-box; background: {NAVY}; border-left: 9px solid #ffcf1f; padding: 16px 18px 18px; display: flex; flex-direction: column; gap: 8px"><h1 style="margin: 0; font: 400 36px/1.2 {BIG}">Result <span lang="zh-Hant">賽果</span></h1><ol style="flex: 1; min-height: 0; list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px">{"".join(tvrow(k, g, t) for k, (g, t) in enumerate(order))}</ol></section>'))
