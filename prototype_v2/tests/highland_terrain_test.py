import unittest,json
from pathlib import Path
r=Path(__file__).resolve().parents[1]
class Highland(unittest.TestCase):
 def test_placed_habitats_and_fixtures_match_immutable_region_plan(self):
  plan=json.loads((r/'behavior_pack/scripts/region_plan.js').read_text(encoding='utf8').splitlines()[1].split('=',1)[1][:-1])
  def at(x,y,z):return next((a[6] for a in plan["volumes"] if a[0]<=x<=a[3] and a[1]<=y<=a[4] and a[2]<=z<=a[5]),"minecraft:air")
  for x,y,z,w,d,h in [(155,62,-25,5,9,3),(159,64,14,5,10,2),(192,59,-20,5,5,3)]:
   for xx in range(x,x+w):
    for zz in range(z,z+d):
     self.assertIn(at(xx,y-1,zz),["lanternmap:ground","lanternmap:moss","lanternmap:stone","lanternmap:path"])
     for yy in range(y,y+h):self.assertEqual(at(xx,yy,zz),"minecraft:air",(xx,yy,zz))
  for x,y,z in [(151,62,-21),(169,63,25),(213,55,7),(166,64,22),(212,55,10)]:
   self.assertIn(at(x,y-1,z),["lanternmap:ground","lanternmap:moss","lanternmap:path"]);self.assertEqual(at(x,y,z),"minecraft:air")
if __name__=="__main__":unittest.main()
