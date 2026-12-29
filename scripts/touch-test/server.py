import http.server,os,sys,time
T=time.time()
class H(http.server.SimpleHTTPRequestHandler):
    def do_POST(s):
        d=s.rfile.read(int(s.headers.get('content-length',0))).decode(); open(os.environ['LOG'],'a').write('%6.1f %s\n'%(time.time()-T,d)); s.send_response(200); s.send_header('content-length','0'); s.end_headers()
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer(('127.0.0.1',8123),H).serve_forever()
