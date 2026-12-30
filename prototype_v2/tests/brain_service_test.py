import sys, time, unittest, threading, json, urllib.request, os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
from brain_service import Service, fixture, validate, handler_for, run_model
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
def sample():
    return {"resident":{"id":"mitsu","messages":[],"inventory":{"meal":1,"supply":1}},"world":{"night":False,"knownSites":{"home":{}},"visibleActors":[{"id":"player:a","type":"player"}]}}
class BrainTest(unittest.TestCase):
    def test_validate(self):
        self.assertEqual(validate(fixture(sample()),sample())["action"],"approach_talk")
        with self.assertRaises(ValueError):validate({"action":"sleep","reason":"昼寝"},sample())
        with self.assertRaises(ValueError):validate({"action":"command","reason":"命令"},sample())
        with self.assertRaises(ValueError):validate({"action":"reply","target":"player:a","reason":"x","text":"y"},sample())
    def test_http(self):
        calls=[]
        def process(s):calls.append(1);return fixture(s)
        service=Service(process)
        with ThreadingHTTPServer(("127.0.0.1",0),handler_for(service)) as http:
            thread=threading.Thread(target=http.serve_forever,daemon=True);thread.start()
            url="http://127.0.0.1:"+str(http.server_port)
            def submit(s):
                req=urllib.request.Request(url+"/requests",data=json.dumps({"id":"demo-1","snapshot":s}).encode(),headers={"Content-Type":"application/json"})
                with urllib.request.urlopen(req) as r:return json.load(r)
            try:
                self.assertEqual(submit(sample())["status"],"accepted")
                self.assertIn(submit(sample())["status"],{"working","ready"})
                for _ in range(100):
                    with urllib.request.urlopen(url+"/requests/demo-1") as r:out=json.load(r)
                    if out["status"]=="ready":break
                    time.sleep(.01)
                self.assertEqual(out["decision"]["target"],"player:a")
                self.assertEqual(len(calls),1)
            finally:http.shutdown();thread.join()
    def test_model_is_tool_free(self):
        seen=[]
        class Model(BaseHTTPRequestHandler):
            def log_message(self,*args):pass
            def do_POST(self):
                payload=json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                seen.append(payload)
                body=json.dumps({"choices":[{"message":{"content":json.dumps(fixture(sample()))}}]}).encode()
                self.send_response(200);self.send_header("Content-Length",str(len(body)));self.end_headers();self.wfile.write(body)
        with ThreadingHTTPServer(("127.0.0.1",0),Model) as http:
            thread=threading.Thread(target=http.serve_forever,daemon=True);thread.start()
            keys=["LANTERNMAP_MODEL_ENDPOINT","LANTERNMAP_MODEL","LANTERNMAP_MODEL_TOKEN"]
            previous={k:os.environ.get(k) for k in keys}
            try:
                os.environ[keys[0]]="http://127.0.0.1:"+str(http.server_port)+"/chat/completions";os.environ[keys[1]]="test";os.environ.pop(keys[2],None)
                self.assertEqual(validate(run_model(sample()),sample())["action"],"approach_talk")
                self.assertNotIn("tools",seen[0]);self.assertNotIn("functions",seen[0]);self.assertEqual(seen[0]["messages"][1]["role"],"user")
            finally:
                for k,v in previous.items():
                    if v is None:os.environ.pop(k,None)
                    else:os.environ[k]=v
                http.shutdown();thread.join()
if __name__=="__main__":unittest.main()
