# 사용법: python3 design/make_brand_images.py <Pretendard otf 폴더> docs/assets docs/assets/brand/profile.jpg
# 만드는 것: docs/assets/og-image.png(1200x630 공유 이미지), docs/assets/brand/apple-touch-icon.png, icon-512.png
# 공유 이미지(1200×630)와 아이콘(180·512) 만들기. 글꼴: Pretendard(OFL)
import sys
from PIL import Image, ImageDraw, ImageFont
F = sys.argv[1]; OUT = sys.argv[2]; PROFILE = sys.argv[3]
NIGHT=(23,26,34); CREAM=(243,236,224); AMBER=(232,137,44); AMBER2=(242,165,82); DIM=(179,171,158)
def font(w, s): return ImageFont.truetype(f"{F}/Pretendard-{w}.otf", s)
S=2; W,H=1200*S,630*S
im=Image.new("RGB",(W,H),NIGHT); d=ImageDraw.Draw(im)
# 모눈
for x in range(0,W,32*S): d.line([(x,0),(x,H)],fill=(31,34,43),width=1)
for y in range(0,H,32*S): d.line([(0,y),(W,y)],fill=(31,34,43),width=1)
# 노선도(아래)
pts=[(70,480),(380,480),(440,414),(700,414),(760,480),(1130,480)]
P=[(x*S,y*S) for x,y in pts]
d.line(P,fill=AMBER,width=9*S,joint="curve")
for (x,y) in P[0:1]+P[-1:]: d.ellipse([x-4.5*S,y-4.5*S,x+4.5*S,y+4.5*S],fill=AMBER)
st=[(70,480,1),(180,480,0),(290,480,0),(495,414,1),(625,414,0),(830,480,0),(930,480,0),(1030,480,0),(1130,480,1)]
for x,y,star in st:
    x*=S;y*=S
    if star: d.ellipse([x-20*S,y-20*S,x+20*S,y+20*S],fill=NIGHT,outline=AMBER,width=5*S)
    r=11*S; d.ellipse([x-r,y-r,x+r,y+r],fill=NIGHT,outline=CREAM,width=5*S)
ph=font("ExtraBold",22*S)
for t,x,y in [("이해",180,430),("설계와 실행",560,364),("전환의 조건",980,430)]:
    w=d.textlength(t,font=ph); d.text((x*S-w/2,y*S),t,font=ph,fill=AMBER2)
# 글
d.text((70*S,62*S),"공교육 AX 전략 핸드북 · 2026",font=font("ExtraBold",26*S),fill=AMBER2)
t1=font("Black",64*S)
d.text((70*S,112*S),"인공지능전환(AX),",font=t1,fill=(251,246,238))
x0=70*S; y1=196*S
d.text((x0,y1),"학교는 ",font=t1,fill=(251,246,238)); x0+=d.textlength("학교는 ",font=t1)
d.text((x0,y1),"무엇을·어떻게",font=t1,fill=AMBER2); x0+=d.textlength("무엇을·어떻게 ",font=t1)
d.text((x0,y1),"준비하는가",font=t1,fill=(251,246,238))
d.text((70*S,296*S),"정책 → 전략 → 현장 → 윤리 → 에이전트 · 0장과 일곱 개 장, 부록",font=font("Medium",26*S),fill=(217,209,196))
# 지은이(아래 띠)
d.line([(70*S,540*S),(1130*S,540*S)],fill=(43,47,58),width=2*S)
pr=Image.open(PROFILE).convert("RGB").resize((52*S,52*S),Image.LANCZOS)
m=Image.new("L",pr.size,0); ImageDraw.Draw(m).ellipse([0,0,pr.size[0]-1,pr.size[1]-1],fill=255)
cx,cy=70*S,560*S
d.ellipse([cx-3*S,cy-3*S,cx+55*S,cy+55*S],fill=AMBER)
im.paste(pr,(cx,cy),m)
nm=font("ExtraBold",24*S); bl=font("Medium",20*S)
d.text((138*S,563*S),"닷커넥터 김진관",font=nm,fill=CREAM)
x=138*S+d.textlength("닷커넥터 김진관",font=nm)+16*S
d.text((x,567*S),"「닷커넥터의 지식과 경험의 발자국」",font=bl,fill=DIM)
t="tigerjk9.github.io/Educational-handout"; w=d.textlength(t,font=bl); d.text((1130*S-w,567*S),t,font=bl,fill=AMBER2)
im=im.resize((1200,630),Image.LANCZOS); im.save(f"{OUT}/og-image.png",optimize=True)
# 아이콘
def icon(n, path):
    s=4; N=n*s; ic=Image.new("RGB",(N,N),NIGHT); g=ImageDraw.Draw(ic)
    k=N/64
    g.line([(12*k,44*k),(24*k,44*k),(38*k,22*k),(52*k,22*k)],fill=AMBER,width=int(6*k),joint="curve")
    for (x,y,r) in [(12,44,5.5),(52,22,5.5)]:
        g.ellipse([(x-r)*k,(y-r)*k,(x+r)*k,(y+r)*k],fill=NIGHT,outline=CREAM,width=int(3.5*k))
    g.ellipse([(31-8)*k,(33-8)*k,(31+8)*k,(33+8)*k],fill=NIGHT,outline=CREAM,width=int(3.5*k))
    g.ellipse([(31-3)*k,(33-3)*k,(31+3)*k,(33+3)*k],fill=AMBER2)
    ic.resize((n,n),Image.LANCZOS).save(path,optimize=True)
icon(180,f"{OUT}/brand/apple-touch-icon.png"); icon(512,f"{OUT}/brand/icon-512.png")
print("done")
