# sheet.py name step cols [width] [max]: contact sheet of the frames of one preview, by frame number
import sys,os,subprocess
d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'stills');n,st,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);w=int(sys.argv[4]) if len(sys.argv)>4 else 400;mx=int(sys.argv[5]) if len(sys.argv)>5 else 9999
fs=[];i=0
while i<=mx and os.path.exists(f'{d}/{n}_{i:04d}.jpg'):fs.append(f'{d}/{n}_{i:04d}.jpg');i+=st
open(f'{d}/l.txt','w').write(''.join(f"file '{f}'\nduration 1\n" for f in fs))
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',f'{d}/l.txt','-frames:v','1','-vf',f'fps=1,scale={w}:-1,tile={c}x{-(-len(fs)//c)}:padding=2',f'{d}/S_{n}.jpg']);print(n,len(fs))
