"""Six original arrangements. Render offline, never on the web server."""
from pathlib import Path
import hashlib, json, math, os, random, re, shutil, subprocess, sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
import mido

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT/'.cache'/'audio'
WORK.mkdir(exist_ok=True,parents=True)
OUT = ROOT/'starter'/'audio'
OUT.mkdir(exist_ok=True,parents=True)
SYNTH = os.environ.get('FLUIDSYNTH','fluidsynth')
BANK = Path(os.environ.get('SOUNDFONT',WORK/'GeneralUser-GS.sf2'))
SR, PPQ = 44100, 480
# Bass position, then close upper voices. All scores below are relative to C.
H = {
 'C':(36,52,55,60,62), 'C6':(36,52,57,60,64), 'C7':(36,52,58,62,67),
 'CM':(36,52,59,62,67), 'CE':(40,55,60,62,64), 'CG':(43,52,55,60,64),
 'Dm':(38,53,57,60,64), 'D':(38,54,57,60,64), 'E':(40,56,59,62,65),
 'Em':(40,52,55,59,62), 'F':(41,53,57,60,64), 'F9':(41,53,57,64,67),
 'Fm':(41,53,56,60,63), 'G':(43,53,55,59,62), 'G6':(43,55,59,62,64),
 'Gs':(43,53,57,60,62), 'GB':(35,55,59,62,67), 'Am':(45,52,55,60,64),
 'Am9':(45,55,59,60,64), 'A':(45,55,58,61,64), 'Bb':(46,53,57,62,65),
 'B':(35,54,57,63,66), 'Bm':(35,53,57,59,62), 'Ab':(44,55,60,63,68),
 'As':(45,52,57,60,64), 'Ds':(38,53,57,62,65), 'Fs':(41,53,60,65,67),
 'Gs2':(43,55,57,62,67),'Cm':(36,51,55,60,62),'Eb':(39,55,58,62,67),
}
# A bar contains 8 or 6 eighth notes. Dashes sustain, dots breathe.
# 1..7 major scale; a..g the octave above; L and T are the two pickup notes below.
P = dict(zip('1234567abcdefgLT',[60,62,64,65,67,69,71,72,74,76,77,79,81,83,55,59]))

class Score:
    def __init__(self,name,bpm,transpose,meter,programs,swing=0):
        self.name,self.bpm,self.tr,self.meter=name,bpm,transpose,meter
        self.swing=swing
        self.rng=random.Random(3701+sum(map(ord,name)))
        self.events=[]
        self.bar=0
        self.end=0
        for channel,(program,volume,pan,room) in enumerate(programs):
            self.msg(0,'program_change',channel,program=program)
            for cc,val in [(7,volume),(10,pan),(91,room),(93,13 if channel in [1,3] else 0)]:
                self.msg(0,'control_change',channel,control=cc,value=val)
        self.msg(0,'control_change',9,control=7,value=86)
        self.msg(0,'control_change',9,control=91,value=18)
    def msg(self,t,typ,ch,**kw):
        self.events.append((max(0,round(t*PPQ)),mido.Message(typ,channel=ch,**kw)))
    def note(self,ch,beat,key,length,velocity,waver=.012):
        r=self.rng
        n=key+(self.tr if ch!=9 else 0)
        x=.09+self.bar*self.meter+beat
        if abs(beat%1-.5)<.01:x+=self.swing
        x+=r.uniform(-waver,waver)
        v=min(122,max(1,round(velocity+r.uniform(-3,3))))
        self.msg(x,'note_on',ch,note=n,velocity=v)
        self.msg(x+max(.045,length), 'note_off',ch,note=n,velocity=0)
    def hit(self,t,n,v):self.note(9,t,n,.093,v,.007)
    def chord(self,ch,t,notes,dur,v,spread=.012):
        for j,n in enumerate(notes):self.note(ch,t+spread*j,n,max(.1,dur-spread*j),v-abs(1-j)*2)
    def line(self,ch,pattern,v,shift=0,gate=.93,late=0):
        assert len(pattern)==self.meter*2,(self.name,self.bar,pattern)
        for i,c in enumerate(pattern):
            if c not in P:continue
            steps=1
            while i+steps<len(pattern) and pattern[i+steps]=='-':steps+=1
            self.note(ch,i*.5+late,P[c]+shift,steps*.5*gate,v+(3 if i%2==0 else -2)-(3 if steps==1 else 0))
    def write(self):
        mid=mido.MidiFile(ticks_per_beat=PPQ)
        track=mido.MidiTrack();mid.tracks.append(track)
        track.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(self.bpm),time=0))
        track.append(mido.MetaMessage('time_signature',numerator=self.meter,denominator=4,time=0))
        last=0
        for tick,msg in sorted(self.events,key=lambda e:(e[0],e[1].type=='note_on')):
            track.append(msg.copy(time=tick-last));last=tick
        track.append(mido.MetaMessage('end_of_track',time=PPQ*2))
        mid.save(WORK/(self.name+'.mid'))

def part(chords,melody):
    data=list(zip(chords.split(),melody.split(),strict=True))
    return data

def rhythm(s,i,energy,feel):
    hit=s.hit
    if feel=='bossa':
        for p in [0,1.5,2,3.5]:hit(p,36,55 if p in (0,2) else 40)
        for p in ([0,1.5,3] if i%2==0 else [1,2]):hit(p,37,67)
        for j in range(8):hit(j*.5,82,46 if j%2 else 32)
        if i%4==3:hit(3.5,64,45);hit(3.75,63,58)
    elif feel=='break':
        for p in ([0,.75,2,2.5] if i%2==0 else [0,1.5,2.75,3.5]):hit(p,36,92 if p%1==0 else 76)
        for p in [1,3]:hit(p+.018,38,88);hit(p+.029,39,52)
        if i%2:hit(2.25,38,34);hit(3.75,38,46)
        for j in range(16):
            if j==14 and i%2:hit(3.5,46,57)
            elif j%2==0 or (j%4==3 and i%2):hit(j*.25,42,[56,35,67,37][j%4])
    elif feel=='drive':
        for p in ([0,1.5,2.5] if i%2 else [0,2,2.75]):hit(p,36,86 if p%1==0 else 68)
        for p in [1,3]:hit(p+.015,38,78);hit(p+.028,39,42)
        for j in range(8):hit(j*.5,46 if j==7 and i%2 else 42,51+(j%2)*13)
        if i%4==3:hit(3.25,38,35);hit(3.75,45,57)
    if i in (4,12,20,28) and energy>1:hit(0,49,48)

def coast():
    s=Score('coast',106,2,4,[(26,99,68,42),(4,87,45,35),(33,94,64,12),(49,65,80,70),(27,65,95,40),(11,66,32,55)],.015)
    intro=part('F9 G6 Em Am9','..3-5-6- 5---.2-3 7---5-3- ..2-1-3-')
    a=part('F9 G6 Em Am9 Dm G CE C7','6--53-56 5---2-35 7--65-32 3---.1-3 4-6--a65 2---.235 3-5-3-21 .3-5-6-5')
    b=part('F9 G Em Am9 Dm Gs G6 C','a--7a-c- b---75-6 7--5-3-5 6---.5-3 4-6-a--6 5-2-4-65 7--65-2- 3----.35')
    c=part('Dm G Em A Dm Gs G C','6-a-b-a6 5---.5-6 7-5-3--2 3---..35 6--54-32 1-2-4-65 7---2-35 a-------')
    tail=part('F9 G6 C CM','6--53-56 5---.235 3-2-1--- 1-------')
    bars=intro+a+b+c+tail
    for i,(h,m) in enumerate(bars):
        s.bar=i;r,*v=H[h];lift=12<=i<20 or 24<=i<28
        s.line(0,m,83 if lift else 76,gate=.87)
        if i in (3,7,11,15,19,23,27):s.line(5,'....3-5-' if i%8==3 else '....5-3-',55,12)
        for p,d in ([(0,3.85)] if i<4 or i>=28 else [(0,1.3),(1.5,.56),(2.5,1.21)]):
            s.chord(1,p,v,d,65 if lift else 58,.021)
        if lift or i<4 or i>=28:s.chord(3,0,v,3.91,52 if lift else 38,.035)
        if i>=4 and i<30:
            rhythm(s,i,2,'drive')
            for p,n,d in [(0,r,1.25),(1.5,r+7,.37),(2,r, .41),(2.75,r+12,.49),(3.5,r+7,.35)]:s.note(2,p,n,d,79 if p==0 else 65)
            for p in [.5,1.75,2.5,3.5]:s.chord(4,p,v[1:],.19,51,.009)
        else:s.note(2,0,r,3.65,64)
        if i==31:s.chord(5,0,[64,67,74],3.9,54,.13)
    return s

def morning():
    s=Score('morning',84,3,3,[(0,103,62,58),(0,93,48,53),(46,75,85,72),(48,64,68,70),(8,50,80,88),(42,66,53,65)])
    a=part('C GB Am Em F CE Dm G','3--5-3 2----T 1-3-5- 7---5- 6-5-43 5---31 2--34- 2-----')
    b=part('CE F G Am Dm CE F Gs','..3-5- 6--5-6 7-5-2- 3---1- 4--6-a 7--53- 6-54-3 2----5')
    c=part('C GB Am Em F CE Dm G','c--a-7 b---57 a-c-e- b---75 6-a-65 3--53- 2-4-6- 5----2')
    d=part('Am Em F C Dm G C C6','3--5-3 2---T- 1-3-6- 5---31 4-3-21 2--5-2 1----- ......')
    for i,(h,m) in enumerate(a+b+c+d):
        s.bar=i;r,*v=H[h]
        s.line(0,m,65+(i>=8)*5+(16<=i<24)*5,gate=.985)
        if i<31:
            s.note(1,0,r,2.88,51)
            for j,n in enumerate([v[0],v[1],v[2],v[1],v[0]]):
                s.note(1,.5+j*.5,n,min(.94,2.95-.5-j*.5),42+4*(j==1))
        if 8<=i<30:
            s.chord(3,0,v[1:],2.98,38+(i>=16)*10)
            s.note(5,0,r+12,2.9,40)
        if i in (3,7,11,15,19,23,27,29):
            for j,n in enumerate(v):s.note(2,1+j*.375,n+12,1.3,46+j*2)
        if i in (0,8,16,24,30):s.note(4,.02,P[m[0]]+12 if m[0] in P else 79,1.95,42)
        if i==31:s.chord(1,.08,[36,48,55,60,64,74],2.83,47,.11)
    return s

def evening():
    s=Score('evening',86,-2,4,[(24,106,57,42),(4,80,84,38),(32,101,62,19),(66,70,68,53),(11,61,42,55),(24,79,28,36)],.035)
    intro=part('Dm G CM A','...46-a- 7--54-2- 3---..2- 3----.35')
    a=part('Dm G CM F Bm E Am A','6---4-32 .2-5-72- 3--2-1-3 6---.54- 2-.4-6-4 3--T-.23 5-3-1--2 3---.35-')
    b=part('Dm G Em Am Dm G CM C7','4-6-a-65 7---.25- 3-57-5-3 1---.23- 4-6-a--6 5-42-.T- 1---3-5- 6-5-3-2-')
    c=part('F Fm Em A Dm G CM C6','6--5-3-1 4---.2-4 3--2-7-5 6---.53- 4-6-54-3 2---.2-T 1------- ........')
    for i,(h,m) in enumerate(intro+a+b+c):
        s.bar=i;r,*v=H[h]
        solo=12<=i<20
        s.line(3 if solo else 0,m,64 if solo else 76,gate=.91,late=.03)
        for p,d in ([(0,3.5)] if i<4 or i>25 else [(.02,1.15),(1.55,.67),(3, .82)]):
            s.chord(1,p,v,d,53,.022)
        if i<27:
            for p,n,d in [(0,r,1.32),(1.5,r+7,.39),(2,r-5 if r>41 else r+7,1.29),(3.5,r+7,.38)]:
                s.note(2,p,n,d,69 if p in (0,2) else 48)
        if 4<=i<26:
            rhythm(s,i,1,'bossa')
            for pos in ([0,1.5,2.5] if i%2 else [.5,1.5,3]):
                s.chord(5,pos,v[1:],.33,50,.015)
        if i in (2,7,11,15,19,23):s.line(4,'....3-2-' if i%8==7 else '....5-3-',51,12)
        if i==27:s.chord(0,0,[48,55,59,64,69],3.98,57,.078)
    return s

def radio():
    s=Score('radio',112,0,4,[(4,113,68,30),(7,78,32,22),(33,104,62,12),(56,70,77,35),(11,78,84,45),(28,69,94,23)],.055)
    intro=part('Am9 D Dm G','..3-56-a 7-.6-5.3 4-6-5-4- ..2-35-7')
    a=part('CM A Dm G Em Am Dm G','c-.a-7.5 6-35-.3- 4-6--a-6 5--2..57 7-5-32-3 6--5.3-1 2-46-.54 2---.357')
    b=part('F9 G6 Em Am9 F9 E Am C7','a-6-a-c- b--75-.2 3-57-.75 6--53-15 6-a-c-a6 7--53-.T 1-3-5-.6 5-3-2-1-')
    bridge=part('F9 E Am9 D','..6-a-6- 7--5..3- ..3-5-63 2---.35-')
    tag=part('Dm G CM C6','4-6-a-65 7-5-2-35 a---..53 1-------')
    bars=intro+a+b+bridge+tag
    for i,(h,m) in enumerate(bars):
        s.bar=i;r,*v=H[h]
        s.line(0,m,83,gate=.78)
        if 12<=i<20 or i>=24:s.line(4,m,51,gate=.81,late=.014)
        if 4<=i<27 and not 20<=i<=21:rhythm(s,i,2,'break')
        if i<27:
            for pos,n,d in [(0,r,.68),(.75,r+12,.17),(1.5,r+7,.35),(2.25,r,.42),(3,r+12,.27),(3.5,r+7,.28)]:
                s.note(2,pos,n,d,78 if pos==0 else 70)
            for pos in [.5,1.5,2.75,3.5]:s.chord(1,pos,v,.19,61,.007)
            for pos in [0,1.75,2.5]:s.chord(5,pos,v[1:],.18,52,.013)
        if i in (3,7,11,15,19,23,25):
            for p in [2.75,3.5]:s.chord(3,p,[v[1],v[2],v[3]],.19,53,.003)
        if i==27:
            s.hit(0,36,82);s.hit(.01,49,58);s.note(2,0,r,2.6,73);s.chord(1,0,v,2.7,69,.023)
    return s

def summit():
    s=Score('summit',117,5,3,[(73,87,68,62),(25,93,38,36),(42,85,58,48),(48,70,91,63),(46,75,75,54),(60,66,50,73)])
    a=part('C Gs2 As Fs CE Dm Gs2 G','3-5-6a 5---32 1-3-56 4---31 3-5-a- 6-54-3 2--5-6 5-----')
    b=part('C GB Am F CE F Gs2 G','a-7-ae b---75 a-6-53 4---56 5-3-21 4-6-a- b--a-6 5-----')
    c=part('Am Em F C Dm Am F G','6-a-c- 7--5-3 4-6-a6 5---31 2-4-65 3--1-3 4-6-a- b----7')
    d=part('C Gs2 Am Fs CE Dm Gs2 C','a--7-5 2-5-67 a-6-53 4---56 5--3-1 2-4-65 2--5-7 a-----')
    end=part('F CE Gs2 C','6-5-43 5--3-1 2---T- 1-----')
    for i,(h,m) in enumerate(a+b+c+d+end):
        s.bar=i;r,*v=H[h]
        s.line(0,m,65 if i<8 else 72,gate=.89)
        if i<35:
            for j,n in enumerate([r+12,v[1],v[3],v[0],v[2],v[1]]):
                s.note(1,j*.5,n,.87,61 if j in (0,3) else 48)
        else:s.chord(1,.02,[r+12]+v,2.9,54,.055)
        if 4<=i<35:s.note(2,0,r,2.85,49 if i<16 else 59)
        if 8<=i<32:
            s.chord(3,.015,v[1:],2.95,47 if i<24 else 58,.032)
            for j in (0,1.5):s.hit(j,41,59 if j==0 else 45)
            for j in range(6):s.hit(j*.5,82,34 if j%3 else 47)
            if i%4==3:s.hit(2,45,43);s.hit(2.5,47,53)
        if 24<=i<32:s.note(5,.045,v[2],2.75,53)
        if i%4==3 or i in (0,32,34):
            for j,n in enumerate(v):s.note(4,.48+j*.42,n+12,1.25,47)
    return s

def tide():
    s=Score('tide',69,-3,4,[(11,90,66,77),(4,87,39,60),(38,63,64,16),(89,65,84,82),(46,71,28,80),(0,90,70,65)])
    a=part('Am9 F9 CM Gs2 Am9 F9 CM G6','3-----5- 6---.53- 2-3-1--- ....T-2- 3---5-a- 6-----5- 3---2-1- 2-------')
    b=part('Dm Em Am9 G6 F9 Em Dm E','4---6-a- 7--5.3-- a---7-65 2---57-- 6---a-c- 7---5-3- 4-3-2--- T------.')
    c=part('Am9 F9 CM Gs2 Dm Em Am9 As','3--5--6- a---6-5- 3---2-1- 2-----5- 4-6-5-4- 3---T-2- 1------- ........')
    for i,(h,m) in enumerate(a+b+c):
        s.bar=i;r,*v=H[h]
        s.line(0,m,63 if i<8 else 68,12 if i<4 else 0,.99)
        if 8<=i<23:s.line(5,m,51,gate=.91,late=.04)
        s.chord(3,0,v,4.05,48,.09)
        s.chord(1,0,v,3.96,51,.084)
        if 3<=i<=22:s.note(2,.05,r,3.75,56)
        if 4<=i<20:
            order=[0,2,3,1,2] if i%2 else [1,2,3,2,0]
            for j,k in enumerate(order):s.note(4,[.5,1.25,2,2.75,3.5][j],v[k]+12,1.13,38+(j==2)*9)
        if 8<=i<20:
            s.hit(0,36,53);s.hit(2.5,36,39);s.hit(2,37,38)
            for j in (1,1.5,3,3.5):s.hit(j,82,25)
        if i==23:s.note(4,.2,81,3.4,43);s.note(5,0,45,3.9,45)
    return s

def ambience(s,x):
    """Low-level synthesized textures, tempo taps and a diffuse stereo room."""
    rng=np.random.default_rng(742+len(s.name))
    n=len(x);tm=np.arange(n)/SR
    def band(a,lo,hi):
        return sosfilt(butter(2,[lo,hi],btype='bandpass',fs=SR,output='sos'),a,axis=0)
    if s.name in ('tide','coast','summit','morning'):
        bed=band(rng.standard_normal((n,2)),230,3100 if s.name=='coast' else 1600)
        wave=(.28+.72*(.5+.5*np.cos(tm*1.11+np.sin(tm*.19)))**2)
        x+=bed*wave[:,None]*({'tide':.008,'coast':.004,'summit':.003,'morning':.0018}[s.name])
    if s.name=='morning':
        for j,sec in enumerate([.34,.54,1.02,16.15,16.38,51.85,52.29]):
            b=int(sec*SR);t=tm[:int(.16*SR)]
            sig=.003*np.sin(2*np.pi*((1900+j%3*243)*t+180*np.sin(t*17)*t))*np.sin(np.pi*t/.16)**3
            x[b:b+len(t),j%2]+=sig
    if s.name=='tide':
        for i,(h,_) in enumerate(part('Am9 F9 CM Gs2 Am9 F9 CM G6 Dm Em Am9 G6 F9 Em Dm E Am9 F9 CM Gs2 Dm Em Am9 As','x '*24)):
            p=round((i*4+.08)*60/s.bpm*SR);t=tm[:min(n-p,round(6*60/s.bpm*SR))]
            env=np.sin(np.pi*t/(t[-1]+1/SR))**2
            for j,note in enumerate(H[h][2:]):
                f=440*2**((note+s.tr-69)/12)
                x[p:p+len(t),j%2]+=.015*env*np.sin(2*np.pi*f*t+.43*np.sin(2*np.pi*.43*t))
    length={'tide':3.25,'morning':1.85,'summit':2.25,'coast':.82,'radio':.61,'evening':1.14}[s.name]
    wet=band(x,280,6200)
    for ch in range(2):
        t=np.arange(int(length*SR))/SR
        ir=rng.standard_normal(len(t))*np.exp(-t*6/length)*np.minimum(1,t/.042)
        ir[:int(.022*SR)]=0;ir/=np.linalg.norm(ir)
        x[:,ch]+=fftconvolve(wet[:,ch],ir)[:n]*(.18 if length>1.5 else .083)
    if s.name in ('coast','tide','evening'):
        for j,g in enumerate([.105,.054,.028]):
            delay=int((j+1)*.75*60/s.bpm*SR)
            x[delay:]+=wet[:-delay,::-1]*g
    x*=np.minimum(1,tm/.04)[:,None]*np.minimum(1,tm[::-1]/2.6)[:,None]
    return x

def render(s):
    s.write()
    stem=WORK/s.name
    midi=stem.with_suffix('.mid')
    dry=stem.with_suffix('.wav')
    mixed=WORK/(s.name+'-mix.wav')
    subprocess.run([SYNTH,'-ni','-q','-F',str(dry),'-T','wav','-O','float','-r',str(SR),
        '-g','.48','-o','synth.reverb.level=0.41','-o','synth.reverb.room-size=0.54',
        '-o','synth.reverb.damp=0.49','-o','synth.chorus.level=0.24',str(BANK),str(midi)],check=True)
    raw,sr=sf.read(dry,always_2d=True)
    assert sr==SR
    seconds=round((s.bar+1)*s.meter*60/s.bpm+2.4)
    x=np.zeros((seconds*SR,2));n=min(len(raw),len(x));x[:n]=raw[:n]
    x*=.77/max(.01,np.max(np.abs(x)))
    x=ambience(s,x)
    sf.write(mixed,x,SR,subtype='FLOAT')
    filters='highpass=f=32,equalizer=f=280:t=q:w=1.1:g=-1.4,equalizer=f=6200:t=q:w=0.8:g=0.8,acompressor=threshold=0.17:ratio=1.7:attack=27:release=175:makeup=1.25'
    analyze=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',str(mixed),'-af',filters+',loudnorm=I=-15:TP=-1.6:LRA=11:print_format=json','-f','null','-'],stderr=subprocess.PIPE,check=True)
    stats=json.loads(re.findall(r'\{[^}]+\}',analyze.stderr.decode('utf8','replace'))[-1])
    norm='loudnorm=I=-15:TP=-1.6:LRA=11:linear=true:'+':'.join('measured_'+k+'='+stats['input_'+k] for k in ('i','lra','tp','thresh'))+':offset='+stats['target_offset']
    dest=OUT/(s.name+'.mp3')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(mixed),'-af',filters+','+norm,'-ar','44100','-codec:a','libmp3lame','-q:a','1','-map_metadata','-1','-metadata','artist=Donson Studio','-metadata','title='+s.name,str(dest)],check=True)
    print(s.name,s.bpm,seconds,len(s.events),'events',dest.stat().st_size,'bytes',flush=True)

if __name__=='__main__':
    assert hashlib.sha256(BANK.read_bytes()).hexdigest()=='9575028c7a1f589f5770fccc8cff2734566af40cd26ed836944e9a5152688cfe'
    scores=[fn() for fn in (coast,morning,evening,radio,summit,tide)]
    for score in scores:
        if not sys.argv[1:] or score.name in sys.argv[1:]:render(score)
