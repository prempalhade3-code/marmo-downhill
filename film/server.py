# receives raw frames from the game page on this machine only and pipes them into ffmpeg
import http.server,subprocess,urllib.parse,os,re
D=os.path.dirname(os.path.abspath(__file__));P={}
ok=lambda n:re.sub(r'[^\w.-]','_',n)
class H(http.server.BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(s,*a):pass
    def end(s,b=b'ok',c=200):
        s.send_response(c);s.send_header('Access-Control-Allow-Origin','http://localhost:8741');s.send_header('Access-Control-Allow-Headers','*');s.send_header('Content-Length',str(len(b)));s.end_headers();s.wfile.write(b)
    def do_OPTIONS(s):s.end()
    def do_POST(s):
        u=urllib.parse.urlparse(s.path);q={k:v[0] for k,v in urllib.parse.parse_qs(u.query).items()};b=s.rfile.read(int(s.headers.get('Content-Length',0)));n=ok(q['n'])
        if u.path=='/save':
            open(os.path.join(D,n) if n.endswith(('.wav','.json')) else os.path.join(D,'stills',n),'wb').write(b)
        elif u.path=='/open':
            P[n]=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',q['s'],'-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','6','-pix_fmt','yuv444p',os.path.join(D,'shots',n+'.mkv')],stdin=subprocess.PIPE)
        elif u.path=='/frame':P[n].stdin.write(b)
        elif u.path=='/close':
            p=P.pop(n);p.stdin.close();p.wait()
        s.end()
http.server.ThreadingHTTPServer(('127.0.0.1',8742),H).serve_forever()
