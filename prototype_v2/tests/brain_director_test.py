import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/"tools"))
from brain_service import director_request,validate,fixture,Service,decision_format
import unittest,copy,time
def snap():
 return {"world":{},"director":{"v":1,"mode":"builder","candidate":"orchard-rest-stand","region":"springwood","worker":"haru","factId":"orchard-demand:123","observedTick":123,"stock":4,"harvested":4,"visitor":True,"day":True,"clear":True,"supplies":True}}
class Tests(unittest.TestCase):
 def test_contract(self):
  s=snap();self.assertEqual(director_request(s)["worker"],"haru")
  self.assertEqual(validate({"choice":"build"},s),{"choice":"build"})
  self.assertEqual(validate({"choice":"defer"},s),{"choice":"defer"})
  for bad in ({"choice":"build","commands":[]},{"choice":"execute"},{"choice":[]},{"action":"work"}):
   with self.assertRaises(ValueError):validate(bad,s)
  for k,v in (("candidate","arbitrary"),("observedTick",True),("stock",3),("supplies",False),("factId","other"),("player","name")):
   b=snap();b["director"][k]=v
   with self.assertRaises(ValueError):director_request(b)
   self.assertEqual(Service(fixture,workers=0).submit("bad",b)[0],400)
  b=snap();b["world"]["replyTarget"]="player:someone"
  self.assertEqual(Service(fixture,workers=0).submit("bad",b)[0],400)
 def test_queue_id_and_budget(self):
  class Budget:
   def __init__(self):self.flags=[]
   def reserve(self,priority):self.flags.append(priority)
  budget=Budget();svc=Service(fixture,budget)
  s=snap();self.assertEqual(svc.submit("test1",s)[0],202)
  self.assertEqual(svc.submit("test1",s)[0],202)
  for _ in range(100):
   if svc.status("test1")[1]["status"]=="ready":break
   time.sleep(.01)
  self.assertEqual(svc.status("test1")[1]["decision"],{"choice":"build"})
  self.assertEqual(svc.status("test1")[1]["source"],"fixture")
  self.assertEqual(budget.flags,[False])
  b=copy.deepcopy(s);b["director"]["stock"]=5
  self.assertEqual(svc.submit("test1",b)[0],409)
  self.assertEqual(decision_format("gpt-4.1-mini",False,True)["json_schema"]["schema"]["properties"]["choice"]["enum"],["build","defer"])
if __name__=="__main__":unittest.main()
