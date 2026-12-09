import sys
sys.path.insert(0,'.')
import rulebook
a,b=int(sys.argv[1]),int(sys.argv[2])
for k,t,ind,pg in rulebook.stream(range(a,b+1),sys.argv[3] if len(sys.argv)>3 else "DMG"):
    if k.startswith("h"): print(pg,k,t)
