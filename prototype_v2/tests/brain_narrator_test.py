import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'tools'))
from brain_service import director_request,validate,decision_format,fixture,Service
def snap():
 return {'world':{},'director':{'v':1,'mode':'narrator','candidate':'offer-note','region':'springwood','worker':'io','factId':'spring-story:12','observedTick':12,'progress':'pump_repaired','pumpFlow':True,'noteVerified':False,'day':True,'inSight':True}}
class Tests(unittest.TestCase):
 def test_narrator_contract(self):
  s=snap();self.assertEqual(fixture(s),{'choice':'offer-note'});self.assertEqual(validate({'choice':'defer'},s),{'choice':'defer'})
  for bad in ({'choice':'warn-dispatch'},{'choice':'offer-note','text':'bad'},{'choice':'build'}):
   with self.assertRaises(ValueError):validate(bad,s)
  for k,v in [('candidate','cache-ready'),('noteVerified',True),('pumpFlow',False),('person','anyone'),('observedTick',True)]:
   t=snap();t['director'][k]=v
   self.assertEqual(Service(fixture,workers=0).submit('bad',t)[0],400)
  t=snap();t['director'].update(candidate='warn-dispatch',progress='note_read',noteVerified=True);self.assertEqual(director_request(t)['candidate'],'warn-dispatch')
  self.assertEqual(decision_format('gpt-4.1-mini',False,True,'warn-dispatch')['json_schema']['schema']['properties']['choice']['enum'],['warn-dispatch','defer'])
if __name__=='__main__':unittest.main()
