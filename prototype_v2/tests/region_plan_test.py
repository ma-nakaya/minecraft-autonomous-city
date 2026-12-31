import json,hashlib,subprocess,sys,unittest
from pathlib import Path
from collections import deque
BASE=Path(__file__).resolve().parents[1]
class RegionPlanTest(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  subprocess.run([sys.executable,str(BASE/'tools/generate_region.py')],check=True,cwd=BASE,capture_output=True)
  s=(BASE/'behavior_pack/scripts/region_plan.js').read_text(encoding='utf8')
  raw=s.split('export const REGION_PLAN=',1)[1].split(';\nexport const REGION_PLAN_SHA=',1)[0]
  cls.plan=json.loads(raw);cls.digest=json.loads(s.split('export const REGION_PLAN_SHA=',1)[1].strip().rstrip(';'))
  assert hashlib.sha256(raw.encode()).hexdigest()==cls.digest
 def test_bounds_foundation_and_no_overlap(self):
  p=self.plan;self.assertEqual(p['columns'],7293);self.assertGreater(p['blocks'],800000)
  seen={}
  for x,y,z,X,Y,Z,t in p['volumes']:
   self.assertGreaterEqual(x,121);self.assertLessEqual(X,224);self.assertLessEqual((X-x+1)*(Y-y+1)*(Z-z+1),4096);self.assertTrue(t.startswith('lanternmap:'))
   for a in range(x,X+1):
    for b in range(z,Z+1):
     q=(a,b);ranges=seen.setdefault(q,[]);self.assertTrue(all(Y<lo or y>hi for lo,hi in ranges));ranges.append((y,Y))
  for q,intervals in seen.items():self.assertTrue(any(lo==-60 for lo,hi in intervals))
 def test_surface_connectivity_and_seam(self):
  heights={(x,z):h for x,z,h in self.plan['height']};self.assertEqual(heights[121,0],48)
  for (x,z),h in heights.items():
   for q in ((x+1,z),(x,z+1)):
    if q in heights:self.assertLessEqual(abs(h-heights[q]),1)
  todo=deque([(121,0)]);seen={(121,0)}
  while todo:
   x,z=todo.popleft()
   for q in ((x+1,z),(x-1,z),(x,z+1),(x,z-1)):
    if q in heights and q not in seen and abs(heights[q]-heights[x,z])<=1:seen.add(q);todo.append(q)
  self.assertEqual(len(seen),len(heights));self.assertEqual(len(self.plan['markers']),4)
if __name__=='__main__':unittest.main()
