import {game} from './shot.mjs';
const g=await game();await g.run(20);await g.shot('m2');
await g.ev("toMenu();1");await g.run(90);await g.shot('m3');
await g.end();
