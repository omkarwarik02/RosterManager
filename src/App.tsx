import { useEffect } from 'react'
import { generateAndSave, loadMonth, findGaps } from './services/rosterService'


export default function App(){
 useEffect(() => {
    (async () => {
      try {
        const offs = await generateAndSave("2027-01");
        const data = await loadMonth("2027-01");
        const gaps = findGaps("2027-01", data);

        console.log("entries:", data.entries.length);                 // expect 1023
        console.log("scheduler conflicts:", offs.length);             // expect ~39
        console.log("coverage gaps:", gaps.length);                   // expect ~45
        console.log("first 3 gaps:", gaps.slice(0, 3));
      } catch (err) {
        console.error("TEST FAILED:", err);
      }
    })();
  }, []);

  return <h1 className="text-3xl font-bold p-8">Roster Manager: check the console</h1>;
}