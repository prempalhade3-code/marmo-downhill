# One take, one sound file, no edits: only a light grade and the export.
import subprocess,os
D=os.path.dirname(os.path.abspath(__file__))
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{D}/shots/take.mkv','-i',f'{D}/sound2.wav','-filter_complex',
"[0:v]vflip,setpts=N/30/TB,fps=30,format=gbrp,curves=all='0/0 0.12/0.135 0.5/0.52 0.85/0.86 1/1',vibrance=intensity=0.08,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1[v]",
'-map','[v]','-map','1:a','-c:v','libx264','-profile:v','high','-level','4.1','-preset','slow','-b:v','11M','-minrate','8M','-maxrate','12M','-bufsize','18M','-g','60','-bf','2','-pix_fmt','yuv420p',
'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:a','aac','-profile:a','aac_low','-b:a','256k','-ar','48000','-ac','2','-t','89.0','-movflags','+faststart',f'{D}/marmo_gameplay_v2.mp4'],check=True)
