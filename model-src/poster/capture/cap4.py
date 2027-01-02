s=open('/tmp/r10/cap2.py').read(); i=s.index("  # печати на"); s=s[:i]
a=s.index("  g=pg(); print("); s=s[:a]+"""  g=pg(); g.evaluate("()=>{data.level=38;data.exp=340;render();const t=document.getElementById('timer');let b=t;while(b&&b.parentElement&&b.getBoundingClientRect().width<250)b=b.parentElement;[...b.querySelectorAll('*')].forEach(e=>{if(!/LEVEL/.test(e.textContent)&&e.children.length==0)e.style.visibility='hidden'});t.style.visibility='hidden';b.style.color='transparent';levelUpFx()}"); g.wait_for_timeout(620); g.screenshot(path='s_lv2.png')
"""
exec(s)
