import sys
from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); files=sys.argv[4:]
ims=[Image.open(f).convert('RGB') for f in files]; h=max(int(i.height*w/i.width) for i in ims); rows=(len(ims)+cols-1)//cols
S=Image.new('RGB',(cols*w+(cols-1)*6,rows*h+(rows-1)*6),(40,40,40))
for n,i in enumerate(ims): S.paste(i.resize((w,int(i.height*w/i.width)),Image.LANCZOS),((n%cols)*(w+6),(n//cols)*(h+6)))
S.save(out)
