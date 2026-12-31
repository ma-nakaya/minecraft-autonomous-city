import sys, time, unittest, threading, json, urllib.request, os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
from brain_service import Service, fixture, validate, handler_for, run_model, Budget, BrainError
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
    def test_direct_reply_required_and_budget_persisted(self):
        import tempfile
        snap=sample();snap["world"]["replyTarget"]="player:a";snap["resident"]["messages"]=[{"id":"m","from":"player:a","text":"橋は？"}]
        self.assertEqual(validate(fixture(snap),snap)["action"],"reply")
        with self.assertRaises(ValueError):validate({"action":"wait","reason":"wait"},snap)
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"budget.json";b=Budget(p,hour=4,day=8,clock=lambda:100000)
            b.reserve(False);b.reserve(False)
            with self.assertRaises(BrainError) as e:b.reserve(False)
            self.assertEqual(e.exception.code,"background_budget_exhausted")
            restarted=Budget(p,hour=4,day=8,clock=lambda:100001)
            restarted.reserve(True);restarted.reserve(True)
            with self.assertRaises(BrainError) as e:restarted.reserve(True)
            self.assertEqual(e.exception.code,"budget_exhausted")
    def test_guide_requires_offered_site_and_exact_direct_player(self):
        snap=sample()
        snap["world"]["replyTarget"]="player:a"
        snap["world"]["guideSites"]={"westCargoWest":{"label":"保守記録","position":{"x":6.5,"y":71,"z":-19.5}}}
        for actor in snap["world"]["visibleActors"]:
            if actor["id"]=="player:a":actor["near"]=True
        snap["resident"]["messages"]=[{"id":"m","from":"player:a","text":"保守記録まで案内して"}]
        result=validate(fixture(snap),snap)
        self.assertEqual(result["action"],"guide")
        self.assertEqual(result["recipient"],"player:a")
        self.assertEqual(result["target"],"westCargoWest")
        for bad in [{"recipient":"player:b"},{"target":"fake_site"}]:
            with self.assertRaises(ValueError):validate(dict(result,**bad),snap)
        with self.assertRaises(ValueError):validate(result,dict(snap,world=dict(snap["world"],replyTarget=None)))
        with self.assertRaises(ValueError):validate(result,dict(snap,world=dict(snap["world"],guideSites={})))
    def test_explicit_guide_dedicated_accept_or_decline_contract(self):
        from brain_service import decision_format,guide_request,GUIDE_PROMPT
        snap=sample()
        who="player:a";site="westCargoWest"
        snap["world"].update(replyTarget=who,guideRequest={"site":site,"recipient":who,"label":"保守記録"},guideSites={site:{"label":"保守記録"}})
        for actor in snap["world"]["visibleActors"]:
            if actor["id"]==who:actor["near"]=True
        snap["resident"]["messages"]=[{"id":"m","from":who,"text":"保守記録まで案内して"}]
        self.assertEqual(guide_request(snap)["site"],site)
        self.assertEqual(validate({"accept":True,"reason":"引き受ける","text":"不要"},snap),{"action":"guide","target":site,"recipient":who,"reason":"引き受ける","text":""})
        self.assertEqual(validate({"accept":False,"reason":"疲労","text":"今は休みたい"},snap)["action"],"reply")
        for bad in [{"action":"reply","target":who,"reason":"案内","text":"案内するね"},{"accept":"yes","reason":"理由"},{"accept":False,"reason":"理由","text":""}]:
            with self.assertRaises(ValueError):validate(bad,snap)
        self.assertTrue(decision_format("gpt-4.1-mini",True)["json_schema"]["strict"])
        self.assertEqual(decision_format("gpt-4.1-mini",False),{"type":"json_object"})
        self.assertIn("accept:true",GUIDE_PROMPT)
    def test_provider_quota_is_not_retried(self):
        calls=[]
        def fail(s):calls.append(1);raise BrainError("credit_balance_exhausted")
        service=Service(fail,workers=1)
        service.submit("first",sample())
        for i in range(100):
            if service.status("first")[1]["status"]=="failed":break
            time.sleep(.01)
        self.assertEqual(service.status("first")[1]["code"],"credit_balance_exhausted")
        service.submit("second",sample())
        for i in range(100):
            if service.status("second")[1]["status"]=="failed":break
            time.sleep(.01)
        self.assertEqual(service.status("second")[1]["code"],"credit_balance_exhausted");self.assertEqual(len(calls),1)
    def test_expired_queued_request_never_reserves_budget_or_invokes_provider(self):
        calls=[];reserves=[]
        class CountingBudget:
            def reserve(self,priority):reserves.append(priority)
        service=Service(lambda s:calls.append(s) or fixture(s),budget=CountingBudget(),workers=1)
        status,result=service.submit("expired",sample(),int(time.time()*1000)-5)
        self.assertEqual(status,202)
        for _ in range(100):
            if service.status("expired")[1]["status"]=="failed":break
            time.sleep(.01)
        self.assertEqual(service.status("expired")[1]["code"],"deadline_expired")
        self.assertEqual(calls,[]);self.assertEqual(reserves,[])
        self.assertEqual(service.health()["expired"],1)
    def test_provider_timeout_matches_remaining_game_deadline(self):
        seen=[]
        def processor(s,timeout):seen.append(timeout);return fixture(s)
        service=Service(processor,workers=1,deadline_aware=True)
        service.submit("bounded",sample(),int(time.time()*1000)+4500)
        for _ in range(100):
            if service.status("bounded")[1]["status"]=="ready":break
            time.sleep(.01)
        self.assertEqual(service.status("bounded")[1]["status"],"ready")
        self.assertEqual(len(seen),1);self.assertGreater(seen[0],0);self.assertLessEqual(seen[0],4.5)
        self.assertEqual(service.health()["started"],1)
if __name__=="__main__":unittest.main()
