"""Remove near-white background from the reviewed page logo, retaining its colored marks."""
from PIL import Image
from pathlib import Path
def main():
    src=Path("creative-output/page-brand.png")
    im=Image.open(src).convert("RGBA")
    pixels=[]
    for r,g,b,a in im.getdata():
        lo=min(r,g,b);hi=max(r,g,b)
        if lo>=245 and hi-lo<=12:a=0
        elif lo>=220 and hi-lo<=18:a=round(a*(245-lo)/25)
        pixels.append((r,g,b,max(0,min(255,a))))
    im.putdata(pixels)
    assert im.getchannel("A").getextrema()==(0,255)
    im.save("creative-output/page-brand-transparent.png")
if __name__=="__main__":main()
