# joins the recorded shots (hard cut fall>start, 6-frame blends inside the ride), light grade, X-ready export
import subprocess,json,os
D=os.path.dirname(os.path.abspath(__file__));SH=['fall','start','wrap','needle','plunge','hero','end'];X=6
n={s:len(json.load(open(f'{D}/{s}.json'))['log']) for s in SH}
fc=[f'[{i}:v]vflip,setpts=N/30/TB,fps=30,settb=1/30,format=gbrp[v{i}]' for i in range(7)]
fc.append('[v0][v1]concat=n=2:v=1:a=0,settb=1/30[j1]');t=n['fall']+n['start']
for i in range(2,7):
    fc.append(f'[j{i-1}][v{i}]xfade=transition=fade:duration={X/30}:offset={(t-X)/30:.6f},settb=1/30[j{i}]');t+=n[SH[i]]-X
fc.append("[j6]curves=all='0/0 0.12/0.135 0.5/0.52 0.85/0.86 1/1',vibrance=intensity=0.08,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1[v]")
cmd=['ffmpeg','-y','-loglevel','error']
for s in SH:cmd+=['-i',f'{D}/shots/{s}.mkv']
cmd+=['-i',f'{D}/sound.wav','-filter_complex',';'.join(fc),'-map','[v]','-map','7:a','-r','30','-fps_mode','cfr','-frames:v',str(t),
 '-c:v','libx264','-profile:v','high','-level','4.1','-preset','slow','-b:v','11M','-minrate','8M','-maxrate','12M','-bufsize','18M','-g','60','-bf','2','-pix_fmt','yuv420p',
 '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:a','aac','-profile:a','aac_low','-b:a','256k','-ar','48000','-ac','2','-t',f'{t/30:.4f}','-movflags','+faststart',f'{D}/marmo_gameplay.mp4']
print('frames',t,t/30);subprocess.run(cmd,check=True)
