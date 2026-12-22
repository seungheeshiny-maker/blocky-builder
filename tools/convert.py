#!/usr/bin/env python3
"""권별 콘텐츠 데이터 엑셀(content/BB_*_콘텐츠데이터_*.xlsx)과 용어 엑셀을 앱이 읽는 data.js로 바꾼다.
사용: python3 tools/convert.py"""
import openpyxl, json, re, glob, os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUBJ={'i','you','we','they','he','she','it'}
def blk(s):
    s=s.strip(); m=re.match(r'^(.*)\((\w+)\)$',s)
    if m: return [m.group(1).strip(),m.group(2)]
    return [s,'subj' if s.strip('.?!').lower() in SUBJ else 'verb']
def blocks(s):
    s=str(s)
    if ' | ' not in s and '(' not in s and ' ' in s.strip(): return [blk(x) for x in s.split()]   # 역할 표시 없는 문장: 단어마다 한 블록
    return [blk(x) for x in s.split(' | ') if x.strip()]
def ke(ko,en): return {'ko':ko or '','en':en or ko or ''}
def rows(ws):
    hd=[c.value for c in ws[1]]
    return [dict(zip(hd,[c for c in r])) for r in ws.iter_rows(min_row=2,values_only=True) if any(v is not None for v in r)]
def convert_book(path):
    wb=openpyxl.load_workbook(path); units={}
    ws=wb['0_Unit']; hd=[c.value for c in ws[1]]
    meta={h:{} for h in hd[1:]}
    for r in ws.iter_rows(min_row=2,values_only=True):
        for h,v in zip(hd[1:],r[1:]):
            if v is not None: meta[h][r[0]]=v
    fb=rows(wb['6_Feedback'])
    for col,m in meta.items():
        if 'title.ko' not in m: continue
        n=int(m['unit']); U={'id':m['id'],'level':int(m['level']),'book':int(m['book']),'unit':n,'title':ke(m.get('title.ko'),m.get('title.en')),
           'labels':{k.split('.')[1]:v for k,v in m.items() if k.startswith('role_label.')},
           'locks':{k.split('.')[1]:[x.strip() for x in v.split(',')] for k,v in m.items() if k.startswith('locks.')},
           'known':[x.strip().lower() for k,v in m.items() if k.startswith('vocab.') for x in str(v).split(',')]}
        if not U['labels'] and U['level']==1: U['labels']={'subj':'주인공','verb':'동작','obj':'대상'}
        mine=lambda name:[r for r in rows(wb[name]) if r['unit']==n]
        U['warmup']=[{'en':r['en'],'ko':r['ko'],'blocks':blocks(r['blocks']),'say':ke(r['블로키 ko'],r['블로키 en'])} for r in mine('1_WarmUp')]
        T=[]
        for r in mine('2_BlockyTime'):
            if r['유형']=='tap_check':
                m2=re.match(r'^options:\s*(.*?)\s*(?:→|->)\s*answer\s*#(\d+)',r['무대 명령(stage)'])
                T.append({'id':r['씬'],'type':'tap_check','say':ke(r['대사 ko'],r['대사 en']),'options':[blocks(o) for o in m2.group(1).split(' / ')],'answer':int(m2.group(2))-1,'wrong':ke(r['오답 피드백 ko'],r['오답 피드백 en'])})
            else:
                ops=[json.loads(x) for x in re.split(r';\s*(?=\{)',r['무대 명령(stage)'] or '') if x.strip()]
                T.append({'id':r['씬'],'type':'scene','say':ke(r['대사 ko'],r['대사 en']),'stage':ops,'motion':r['블로키 모션'] or 'talk'})
        U['time']=T
        B=[]
        for r in mine('3_BlockBuild'):
            bl=[]; hole=None
            for k,x in enumerate(str(r['블록 (빈 자리는 ___)']).split(' | ')):
                b=blk(x)
                if b[0]=='___': hole={'index':k,'role':b[1]}; bl.append(None)
                else: bl.append(b)
            B.append({'ko':r['ko'],'blocks':bl,'hole':hole,'answers':[blk(x)[0] for x in str(r['빈 자리 정답 (둘 다 정답이면 | 로 구분)']).split(' | ')],'options':[blk(x) for x in str(r['보기 3개']).split(' / ')]})
        U['build']=B
        U['speak']=[{'ko':r['ko'],'en':r['en'],'alt':r['en (또 다른 정답)'],'blocks':blocks(r['blocks'])} for r in mine('4_SpeakStack')]
        U['talk']=[{'say':ke(r['블로키 ko'],r['블로키 en']),'preset':blocks(r['미리 놓인 블록']),'pattern':r['허용 패턴'],'hint':ke(r['힌트 ko'],r['힌트 en'])} for r in mine('5_TalkToBlocky')]
        F={}
        for r in fb:
            if r['unit']=='공통': F[r['단계']+'|'+r['상황']]=ke(r['ko'],r['en'])
        for r in fb:
            if r['unit']==n: F[r['단계']+'|'+r['상황']]=ke(r['ko'],r['en'])
        U['fb']=F; units[U['id']]=U
    return units
def convert_terms(path):
    ws=openpyxl.load_workbook(path)['용어']; out=[]
    for r in rows(ws):
        if r.get('퀴즈 사용 (O/X)')!='O': continue
        pair=r['짝 용어']; out.append({'level':int(str(r['레벨'])[0]),'book':r['처음 등장 권'],'term':r['용어'],'pair':None if pair in (None,'—','-') else pair,'desc':r['블로키 한 줄 설명 (음성)'],'ex':[x for x in (r['예문 1 (강조 부분 ** **)'],r['예문 2 (강조 부분 ** **)']) if x]})
    return out
if __name__=='__main__':
    U={}
    for f in sorted(glob.glob(os.path.join(ROOT,'content','BB_*콘텐츠데이터*.xlsx'))): U.update(convert_book(f))
    T=convert_terms(glob.glob(os.path.join(ROOT,'content','Blocky_Quiz_*.xlsx'))[0])
    open(os.path.join(ROOT,'data.js'),'w',encoding='utf-8').write('/* tools/convert.py가 만든 파일. 직접 고치지 않는다. */\nwindow.BB_UNITS='+json.dumps(U,ensure_ascii=False)+';\nwindow.BB_TERMS='+json.dumps(T,ensure_ascii=False)+';\n')
    print('units',list(U),'terms',len(T))
