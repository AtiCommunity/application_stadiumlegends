/** One scene for each odd job: what its joke promises is what the player does. */
import { Drawing } from "../character/Character.tsx";
import { Group, Ink, INK, Shape } from "../character/ink.tsx";
import type { Look } from "../../../server/src/look.ts";
import type { Job } from "../../../server/src/content/jobs.ts";
import { Act, Moving, type Staging } from "./Act.tsx";
import { Ground, hallAfter, Lane, pitchAfter, Stands } from "./grounds.tsx";
import { Backstreet, Bog, Gymnasium, Outskirts } from "./places.tsx";
import { Bubble, FoamHand, Note, PieWhole, Pigeon, Puff, Sock, Steam, Table, LEGS, TOPS } from "./props.tsx";
import { ChangingRoom, Galley, Laundry, Study, Surgery } from "./rooms.tsx";

const ballIroner: Staging = {
  Place: Laundry,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-sway arm-across"
      held={{
        right: (
          <g transform="rotate(84)">
            <path d="M-14 34Q-16 0 4 0H18Q28 0 26 34" fill="none" stroke={INK} strokeWidth="9" strokeLinejoin="round" />
            <Shape d="M-44 52Q-38 24 4 24H40V52Z" fill="#ff5a4d" shade="M-44 44H42V54H-44Z" width={4} />
          </g>
        ),
      }}
      behind={
        <>
          <g transform="translate(20 -18)">
          <path d="M290 450L390 524M390 450L290 524" stroke={INK} strokeWidth="13" strokeLinecap="round" />
          <path d="M290 450L390 524M390 450L290 524" stroke="#dfe5ee" strokeWidth="6" strokeLinecap="round" />
          <Shape d="M240 448Q250 440 280 440H446V462H280Q250 462 240 448Z" fill="#8fd14f" width={4} />
          <Shape d="M268 392H332V440H268Z" fill="#fff" shade="M314 392H332V440H314Z" width={4}>
            <path d="M300 402L313 412L308 427H292L287 412ZM264 388H280L268 402ZM320 388H336V402ZM264 430L276 444H264ZM336 430L324 444H336Z" fill={INK} />
          </Shape>
          </g>
        </>
      }
    >
      <Steam x={360} y={350} />
    </Act>
  ),
};

const benchWarmer: Staging = {
  Place: ({ tier }) => <Ground tier={tier} goal />,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-shuffle arms-flap"
      behind={
        <>
          <Shape d="M-110 190Q160 130 440 190V216H-110Z" fill="#3f8bff" shade="M-110 204H440V220H-110Z" width={5} />
          <path d="M-94 212V500M424 212V500" stroke={INK} strokeWidth="13" />
          <Shape d="M-80 424H410V448H-80Z" fill="#d9a05c" shade="M-80 438H410V450H-80Z" width={4} />
          <path d="M-50 448V504M380 448V504" stroke={INK} strokeWidth="12" />
          <Steam x={-36} y={380} color="#ffd2c2" />
          <Steam x={310} y={384} color="#ffd2c2" />
        </>
      }
    >
      <Moving x={372} y={424} motion="do-jiggle">
        <Shape d="M-13-150Q-13-164 0-164Q13-164 13-150V-34Q26-24 24-8Q20 14 0 14Q-20 14-24-8Q-26-24-13-34Z" fill="#fff" width={4} />
        <path d="M0-120V-8" stroke="#e8413a" strokeWidth="9" strokeLinecap="round" />
        <circle cx="0" cy="-8" r="14" fill="#e8413a" />
        <path d="M13-140H4M13-116H4M13-92H4M13-68H4" stroke={INK} strokeWidth="3.5" />
      </Moving>
    </Act>
  ),
};

const bladeCounter: Staging = {
  Place: pitchAfter(Outskirts, "day"),
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-stoop arm-low"
      held={{
        right: (
          <>
            <path d="M0-12V34" stroke={INK} strokeWidth="16" strokeLinecap="round" /><path d="M0-12V34" stroke="#a5622f" strokeWidth="8" strokeLinecap="round" />
            <circle cy="72" r="38" fill="#cfeaff" fillOpacity=".55" stroke={INK} strokeWidth="13" />
            <circle cy="72" r="38" fill="none" stroke="#ffcf33" strokeWidth="6" />
          </>
        ),
      }}
    >
      {[276, 300, 322, 348, 410, 434].map((x, index) => (
        <Moving key={x} x={x} y={510} motion="do-sway"><Shape d={`M-9 0Q-8-40 ${index % 2 ? 12 : -12} ${-70 - (index % 3) * 18}Q8-40 9 0Z`} fill={index % 2 ? "#8fd14f" : "#3fae22"} width={4} /></Moving>
      ))}
      <Moving x={390} y={508} motion="do-peck"><Pigeon /></Moving>
    </Act>
  ),
};

const CONFETTI = ["#ff5a4d", "#3f8bff", "#8fd14f", "#ffcf33", "#b06be0"];

const confettiSorter: Staging = {
  Place: Stands,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-stoop arms-flap"
      behind={["", " later", " last"].map((delay, batch) => (
        <Moving key={batch} y={100} motion={`do-fall${delay}`}>
          {Array.from({ length: 22 }, (_, piece) => <rect key={piece} x={((piece * 67 + batch * 29) % 620) - 150} y={(piece * 41 + batch * 17) % 260} width="14" height="9" transform={`rotate(${(piece * 23) % 50 - 25} ${((piece * 67 + batch * 29) % 620) - 150} ${(piece * 41) % 260})`} fill={CONFETTI[piece % 5]} stroke={INK} strokeWidth="2" />)}
        </Moving>
      ))}
    >
      {CONFETTI.slice(0, 3).map((color, index) => (
        <g key={color} transform={`translate(${[276, 346, 416][index]!} 508)`}>
          <Shape d="M-32-70Q0-106 32-70Z" fill={color} width={4} />
          <Shape d="M-34-72H34L28 0H-28Z" fill="#d9a05c" shade="M14-74H36V2H10Z" width={4} />
          <path d="M-32-46H32M-30-22H30" stroke={INK} strokeWidth="3" />
        </g>
      ))}
      <Moving x={346} y={386} motion="do-pop"><Puff color="#3f8bff" /></Moving>
    </Act>
  ),
};

const cornerFlagWalker: Staging = {
  Place: Lane,
  Scene: ({ player, tier }) => (
    <Act player={player} badge={tier} motion="do-walk arm-low legs-run">
      <path d="M276 402Q310 470 352 396" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <Moving x={360} y={508} motion="do-walk later">
        <Shape d="M-7 0L-9-240H5L9 0Z" fill="#f2e6c8" width={4} />
        <Shape d="M6-238Q36-256 54-234Q72-222 92-236L88-170Q66-158 50-172Q30-186 6-172Z" fill="#ffce1f" width={4} />
        <circle cx="36" cy="-208" r="7" fill="#fff" stroke={INK} strokeWidth="3" /><circle cx="60" cy="-206" r="7" fill="#fff" stroke={INK} strokeWidth="3" />
        <circle cx="38" cy="-208" r="2.5" fill={INK} /><circle cx="62" cy="-206" r="2.5" fill={INK} />
        <path d="M38-190Q50-180 62-190" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        <Shape d="M-13-116H13V-100H-13Z" fill="#e8413a" width={3} />
      </Moving>
    </Act>
  ),
};

const crossbarDuster: Staging = {
  Place: hallAfter(Gymnasium),
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-sway arm-up"
      held={{
        right: (
          <g transform="rotate(132)">
            <path d="M0 24V-200" stroke={INK} strokeWidth="14" strokeLinecap="round" /><path d="M0 24V-200" stroke="#d9a05c" strokeWidth="7" strokeLinecap="round" />
            <g transform="translate(0 -62)"><Shape d="M0-130Q-40-140-30-174Q-46-210-14-220Q0-250 16-220Q46-210 30-174Q40-140 0-130Z" fill="#ff7ab8" shade="M4-240H50V-130H10Z" width={4} />
            <Ink strokes={[[-16, -160, -12, -174, -18, -190], [12, -154, 10, -170, 16, -186]]} /></g>
          </g>
        ),
      }}
      behind={
        <>
          <path d="M-96 506V16H430V506" fill="none" stroke={INK} strokeWidth="28" strokeLinejoin="round" />
          <path d="M-96 504V16H430V504" fill="none" stroke="#fff" strokeWidth="18" strokeLinejoin="round" />
        </>
      }
    >
      <Steam x={330} y={20} color="#d9cdb4" />
    </Act>
  ),
};

const crowdNoiseTuner: Staging = {
  Place: Stands,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-sway arm-across"
      held={{
        right: (
          <g transform="rotate(84)"><g className="do-jiggle">
            <Shape d="M-5 16V-46Q-26-52-26-74V-140H-14V-76Q-14-62 0-62Q14-62 14-76V-140H26V-74Q26-52 5-46V16Z" fill="#dfe5ee" shade="M8-144H30V-42H8Z" width={4} />
          </g></g>
        ),
      }}
    >
      <Moving x={300} y={200} motion="do-rise"><Note color="#ffcf33" /></Moving>
      <Moving x={410} y={170} motion="do-rise later"><Note color="#ff5a4d" /></Moving>
      <Moving x={350} y={130} motion="do-rise last"><Note color="#8fd14f" /></Moving>
      <path d="M372 400L336 506M372 400L408 506M372 400V500" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <Moving x={372} y={372} motion="do-jiggle">
        <Shape d="M40-16L-20-52Q-46 0-20 52L40 16Z" fill="#ff5a4d" shade="M40 2L-36 10L-20 56L44 18Z" width={4} />
        <Shape d="M38-18H62V18H38Z" fill="#fff" width={4} />
        <Shape d="M-20-54Q-4 0-20 54Q-50 0-20-54Z" fill="#ffcf33" width={4} />
      </Moving>
    </Act>
  ),
};

const diveCoach: Staging = {
  Place: ({ tier }) => <Ground tier={tier} goal />,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-dive arms-flail"
      behind={<Shape d="M-126 488H330V516H-126Z" fill="#3f8bff" shade="M-126 504H330V520H-126Z" width={4} />}
    >
      <Moving x={388} y={300} motion="do-pop">
        <path d="M0 40V200" stroke={INK} strokeWidth="13" /><path d="M0 40V200" stroke="#d9a05c" strokeWidth="6" />
        <Shape d="M-54-44H54V44H-54Z" fill="#fff" width={5} />
        <path d="M-32-16L-20-26V26M4 0A17 26 0 1 1 38 0A17 26 0 1 1 4 0Z" fill="none" stroke="#e8413a" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      </Moving>
    </Act>
  ),
};

const Crumpled = () => <Shape d="M-16 4L-20-8L-6-18L8-16L18-6L16 10L4 18L-10 14Z" fill="#fff" shade="M2-18H22V20H0Z" width={3} />;

const excuseWriter: Staging = {
  Place: Study,
  Scene: ({ player, tier }) => (
    <Act player={player} badge={tier} motion="do-stoop arm-think">
      <Shape d="M-40 410H-20V508H-40ZM286 410H306V508H286Z" fill={LEGS[tier]} width={4} />
      <Shape d="M-60 394H326V420H-60Z" fill={tier === 1 ? "#a5622f" : TOPS[tier]} shade="M-60 410H326V424H-60Z" width={4} />
      <Shape d="M96 396L120 366H226L236 396Z" fill="#fff" width={4} />
      <Ink strokes={[[126, 376, 160, 372, 214, 376], [120, 386, 150, 382, 196, 386]]} width={3} />
      <Moving x={172} y={384} motion="do-slide">
        <Shape d="M0 0L6-22L66-88L82-74L20-10Z" fill="#ffcf33" shade="M12-12L74-82L84-72L22-8Z" width={4} />
        <path d="M0 0L4-12L11-5Z" fill={INK} />
      </Moving>
      <Shape d="M350 430H436L424 508H362Z" fill="#94a9bf" shade="M406 430H440V510H400Z" width={4} />
      <g transform="translate(392 424)"><Crumpled /></g>
      <Moving x={196} y={372} motion="do-toss"><Crumpled /></Moving>
    </Act>
  ),
};

/** Something looks at you, and it is not the goalpost. */
const Eyes = () => (
  <>
    <circle cx="-12" cy="0" r="10" fill="#ffe14d" stroke={INK} strokeWidth="3" /><circle cx="14" cy="0" r="10" fill="#ffe14d" stroke={INK} strokeWidth="3" />
    <path d="M-12-6V6M14-6V6" stroke={INK} strokeWidth="4" strokeLinecap="round" />
  </>
);

const goalpostGuard: Staging = {
  Place: ({ tier }) => <Ground tier={tier} mood="night" goal />,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-shuffle arm-search"
      held={{
        right: (
          <g transform="rotate(84)">
            <path d="M30-12L1100-420V330L30 12Z" fill="#fff6c9" opacity=".35" />
            <Shape d="M-20-9H16L32-18V18L16 9H-20Z" fill="#e8413a" width={4} />
          </g>
        ),
      }}
      behind={
        <>
          <Moving x={-70} y={330} motion="do-blink"><Eyes /></Moving>
          <Moving x={30} y={396} motion="do-blink later"><Eyes /></Moving>
          <path d="M384 506V150" stroke={INK} strokeWidth="30" /><path d="M384 504V150" stroke="#fff" strokeWidth="19" />
          <path d="M360 330L408 356M360 356L408 382M360 382L408 408" stroke={INK} strokeWidth="13" strokeLinecap="round" />
          <path d="M360 330L408 356M360 356L408 382M360 382L408 408" stroke="#94a9bf" strokeWidth="5" strokeLinecap="round" strokeDasharray="9 5" />
          <path d="M370 418V404Q370 390 384 390Q398 390 398 404V418" fill="none" stroke={INK} strokeWidth="8" />
          <Shape d="M360 416H408V456H360Z" fill="#ffcf33" width={4} /><circle cx="384" cy="434" r="6" fill={INK} />
        </>
      }
    >
    </Act>
  ),
};

const Orange = () => <Shape d="M0-22A22 22 0 1 1 0 22A22 22 0 1 1 0-22Z" fill="#ff9d1f" shade="M6-24H26V24H-4Q16 6 6-24Z" width={4} />;

const orangePeeler: Staging = {
  Place: ChangingRoom,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-sway arm-across"
      held={{
        right: (
          <g transform="rotate(84)">
            <Shape d="M14-7L66-16Q74-4 62 6L14 8Z" fill="#dfe5ee" width={4} />
            <Shape d="M-18-8H16V10H-18Z" fill="#8a5a30" width={4} />
          </g>
        ),
      }}
    >
      <Table tier={tier} />
      {[[384, 376], [426, 376], [405, 340]].map(([x, y]) => <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}><Orange /></g>)}
      <Moving x={342} y={350} motion="do-spin"><Group scale={1.4}><Orange /></Group></Moving>
      <Moving x={334} y={384} motion="do-jiggle">
        <path d="M0 0Q-30 14-4 28Q26 40-2 56Q-30 70 0 86Q20 96 6 110" fill="none" stroke={INK} strokeWidth="17" strokeLinecap="round" />
        <path d="M0 0Q-30 14-4 28Q26 40-2 56Q-30 70 0 86Q20 96 6 110" fill="none" stroke="#ffb84d" strokeWidth="9" strokeLinecap="round" />
      </Moving>
    </Act>
  ),
};

const Boot = () => (
  <>
    <Shape d="M-14-40H16Q20-14 20 4H-46Q-50-14-32-18Q-18-22-14-40Z" fill="#4a4356" shade="M-50-4H24V8H-50Z" width={4} />
    <path d="M-38 4V12M-18 4V12M8 4V12" stroke={INK} strokeWidth="7" />
  </>
);

const laceUntangler: Staging = {
  Place: ChangingRoom,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-tug arm-across"
      held={{ right: <><path d="M0-10Q-14 30 6 74" fill="none" stroke={INK} strokeWidth="13" strokeLinecap="round" /><path d="M0-10Q-14 30 6 74" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" /></> }}
    >
      <Moving x={356} y={360} motion="do-jiggle">
        {["M-56 0C-60-60 60-70 52 0C50 60-50 60-40-10C-30-50 40-40 30 20", "M-44 34C-70-30 10-80 46-34C70 10 0 70-30 30C-50-10 0-40 20-10", "M-20 52C20 66 66 20 30-44M-56-20C-20-60 20 30 54 30"].map((d, index) => (
          <g key={d} fill="none" strokeLinecap="round"><path d={d} stroke={INK} strokeWidth="17" /><path d={d} stroke={["#fff", "#ffcf33", "#ff5a4d"][index]} strokeWidth="9" /></g>
        ))}
      </Moving>
      {[[300, 496, 0], [366, 500, -8], [426, 494, 12]].map(([x, y, turn], index) => (
        <g key={x}>
          <path d={`M${x} ${y! - 34}Q${x! + 14} ${y! - 70} ${356 + (index - 1) * 22} 410`} fill="none" stroke={INK} strokeWidth="5" />
          <Group x={x!} y={y!} rotate={turn!}><Boot /></Group>
        </g>
      ))}
    </Act>
  ),
};

const FUR = "#e0a050";

/** The face shows through the hole. The smell does not. */
const mascotStandIn: Staging = {
  Place: Stands,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-walk"
      worn={
        <>
          <Shape d="M100 322Q70 350 66 410Q58 486 104 498H216Q262 486 254 410Q250 350 220 322Z" fill={FUR} shade="M200 320H264V500H190Q230 420 200 320Z" width={5} />
          <Shape d="M160 346Q206 352 206 420Q204 480 160 482Q116 480 114 420Q114 352 160 346Z" fill="#fff6dc" width={4} />
          <Shape d="M84 366Q40 390 60 430Q80 440 98 410ZM236 366Q280 390 260 430Q240 440 222 410Z" fill={FUR} width={4} />
          {[62, 258].map((x) => <g key={x}><circle cx={x} cy="52" r="36" fill={FUR} stroke={INK} strokeWidth="5" /><circle cx={x} cy="54" r="19" fill="#ffb3c1" stroke={INK} strokeWidth="3.5" /></g>)}
          <path fillRule="evenodd" d="M160 14C260 14 296 100 290 190C284 290 240 338 160 338C80 338 36 290 30 190C24 100 60 14 160 14ZM160 84C96 84 84 140 86 200C88 264 116 296 160 296C204 296 232 264 234 200C236 140 224 84 160 84Z" fill={FUR} stroke={INK} strokeWidth="5" />
          <Shape d="M142 292H159V320H142ZM161 292H178V320H161Z" fill="#fff" width={3.5} />
          <Ink strokes={[[76, 262, 40, 256, 4, 262], [78, 278, 44, 286, 10, 300], [244, 262, 280, 256, 316, 262], [242, 278, 276, 286, 310, 300]]} />
        </>
      }
    >
      <Moving x={176} y={262} motion="sweat"><Shape d="M0-12Q10 2 7 9Q0 17-7 9Q-10 2 0-12Z" fill="#8fd14f" width={3} /></Moving>
      <Moving x={376} y={508} motion="do-hop"><Pigeon /></Moving>
    </Act>
  ),
};

const moleNegotiator: Staging = {
  Place: ({ tier }) => <Ground tier={tier} goal />,
  Scene: ({ player, tier }) => (
    <Act player={player} badge={tier} motion="do-stoop arms-offer">
      <clipPath id="burrow"><path d="M240 200H480V486H240Z" /></clipPath>
      <g clipPath="url(#burrow)">
        <Moving x={356} y={490} motion="do-peek">
          <Shape d="M-46 10V-74Q-44-118 0-118Q44-118 46-74V10Z" fill="#5d4a63" shade="M16-120H50V12H10Z" width={5} />
          <Shape d="M-44-94Q-40-134 0-134Q40-134 44-94Z" fill="#ffcf33" width={4} /><path d="M-54-94H54" stroke={INK} strokeWidth="8" strokeLinecap="round" />
          <path d="M-20-74L-8-70M20-74L8-70" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <Shape d="M-14-58Q0-70 14-58Q10-44 0-42Q-10-44-14-58Z" fill="#ff8fa8" width={4} />
          <Shape d="M-7-40H7V-28H-7Z" fill="#fff" width={3} />
          <Shape d="M-10-16L0-24L10-16L6 20H-6Z" fill="#e8413a" width={3} />
        </Moving>
      </g>
      <Shape d="M262 510Q270 480 300 482Q326 462 356 474Q392 462 410 482Q442 484 450 510Z" fill="#8a5a30" shade="M262 500H450V514H262Z" width={4} />
      <Moving x={330} y={270} motion="do-pop">
        <Bubble />
        <Shape d="M-34-52H34V8H-34Z" fill="#2f6fb5" width={4} />
        <path d="M-10-2V-42H4Q18-42 18-30Q18-18 4-18H-10" fill="none" stroke="#fff" strokeWidth="9" strokeLinejoin="round" />
      </Moving>
    </Act>
  ),
};

const offsideLinePainter: Staging = {
  Place: Lane,
  Scene: ({ player, tier }) => (
    <Act player={player} badge={tier} motion="running arm-low" behind={<path d="M-600 512H360" stroke="#fff" strokeWidth="15" />}>
      <Moving x={340} y={506} motion="do-jiggle">
        <path d="M-10-60L-62-106" stroke={INK} strokeWidth="13" strokeLinecap="round" /><path d="M-10-60L-62-106" stroke="#dfe5ee" strokeWidth="6" strokeLinecap="round" />
        <Shape d="M-34-106H46L36-34H-24Z" fill="#fff" shade="M20-108H50V-32H14Z" width={5}><path d="M-36-88H50V-66H-36Z" fill="#ff5a4d" /></Shape>
        {[-22, 34].map((x) => <g key={x} transform={`translate(${x} -16)`}><g className="do-spin"><circle r="17" fill="#4a4356" stroke={INK} strokeWidth="5" /><path d="M-10 0H10M0-10V10" stroke="#dfe5ee" strokeWidth="4" /></g></g>)}
      </Moving>
      <Moving x={286} y={486} motion="do-rise"><Puff /></Moving>
      <Moving x={270} y={498} motion="do-rise later"><Puff /></Moving>
    </Act>
  ),
};

const pieTaster: Staging = {
  Place: Galley,
  Scene: ({ player, tier }) => (
    <Act player={player} badge={tier} motion="do-chew arms-flap">
      <Shape d="M-50 410H-30V508H-50ZM404 410H424V508H404Z" fill={LEGS[tier]} width={4} />
      <Shape d="M-70 412H446V436H-70Z" fill={tier === 1 ? "#fff" : TOPS[tier]} shade="M-70 428H446V440H-70Z" width={4} />
      {[[300, 402], [384, 402], [342, 364], [-20, 402]].map(([x, y]) => <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}><PieWhole /></g>)}
      <Moving x={164} y={402} motion="do-bite"><PieWhole /></Moving>
      <Steam x={342} y={310} />
    </Act>
  ),
};

const puddleInspector: Staging = {
  Place: pitchAfter(Bog, "rain"),
  Scene: ({ player, tier }) => (
    <Act player={player} badge={tier} motion="do-hop arms-up legs-apart" behind={<ellipse cx="160" cy="506" rx="170" ry="18" fill="#9fc4d8" stroke={INK} strokeWidth="4" />}>
      <Moving x={160} y={508} motion="do-splash">
        <Shape d="M-150 4Q-160-60-120-40Q-110-96-84-44Q-50-70-40-16Q0-34 40-16Q54-70 84-44Q112-96 120-40Q160-60 150 4Z" fill="#8ecbff" shade="M-150-8H150V8H-150Z" width={4} />
      </Moving>
      <Shape d="M360 250H396V508H360Z" fill="#ffcf33" shade="M384 250H398V510H384Z" width={4} />
      <path d="M360 280H376M360 306H384M360 332H376M360 358H384M360 384H376M360 410H384M360 436H376M360 462H384" stroke={INK} strokeWidth="4" />
    </Act>
  ),
};

const REFEREE: Look = { skin: 2, head: 1, eyes: 1, nose: 2, mouth: 1, ears: 0, hair: 1, hairColor: 0, facialHair: 0 };

const refereeOptician: Staging = {
  Place: Surgery,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-sway arm-pointing"
      held={{ left: <><path d="M0-10V70" stroke={INK} strokeWidth="12" strokeLinecap="round" /><path d="M0-10V70" stroke="#d9a05c" strokeWidth="5" strokeLinecap="round" /></> }}
      behind={
        <Group x={-62} y={200}>
          <Shape d="M-56-90H56V100H-56Z" fill="#fff" width={5} />
          <path d="M-18-28V-72H18M-18-50H10M-18-28H18M-32 14V-10H-14M-32 2H-18M12-10H34M23-10V14M-36 44V28L-28 36L-20 28V44M-6 28V44H6M22 28H36L22 44H36M-34 74H-24M-12 74H-2M10 74H20M30 74H38" fill="none" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        </Group>
      }
    >
      <Moving x={366} y={506} motion="do-shuffle">
        <g transform="scale(.7) translate(-160 -505)">
          <Drawing look={REFEREE} shirt={{ cloth: tier < 2 ? ["#ffe14d", "#d9a50f"] : ["#4a4f5c", "#23262f"] }} />
          <path d="M56 194H264" stroke={INK} strokeWidth="12" />
          {[112, 208].map((x) => <g key={x}><circle cx={x} cy="194" r="42" fill="#cfeaff" stroke={INK} strokeWidth="13" /><path d={`M${x} 194m-26 0a13 13 0 0 1 26 0a13 13 0 0 1-26 0a26 26 0 0 1 48-8`} fill="none" stroke="#3f8bff" strokeWidth="6" strokeLinecap="round" /></g>)}
        </g>
      </Moving>
    </Act>
  ),
};

const sockMatchmaker: Staging = {
  Place: ({ tier }) => (tier === 0 ? <Backstreet /> : <Laundry tier={tier} />),
  Scene: ({ player, tier }) => (
    <Act player={player} badge={tier} motion="do-sway arms-offer">
      <Table tier={tier} cloth="#e8413a" />
      <Moving x={300} y={396} motion="do-meet"><g transform="scale(-1 1)"><Sock color="#3f8bff" stripe="#fff" /></g></Moving>
      <Moving x={404} y={396} motion="do-meet other"><Sock color="#ff8a3d" stripe="#8fd14f" /></Moving>
      <Moving x={352} y={262} motion="do-pop">
        <Shape d="M0 34C-60-4-40-44-14-36Q-4-32 0-20Q4-32 14-36C40-44 60-4 0 34Z" fill="#ff5a7d" light="M-34-10Q-32-30-16-30L-20-6Z" width={4} />
      </Moving>
    </Act>
  ),
};

const waveStarter: Staging = {
  Place: Stands,
  Scene: ({ player, tier }) => (
    <Act
      player={player}
      badge={tier}
      motion="do-hop arms-up legs-apart"
      held={{ left: <g transform="rotate(180)"><FoamHand color="#ff5a4d" /></g>, right: <g transform="rotate(180) scale(-1 1)"><FoamHand color="#ff5a4d" /></g> }}
    >
      <Moving x={376} y={508} motion="do-hop last"><Pigeon /></Moving>
    </Act>
  ),
};

const SHIFTS: Record<Job, Staging> = {
  "ball-ironer": ballIroner,
  "bench-warmer": benchWarmer,
  "blade-counter": bladeCounter,
  "confetti-sorter": confettiSorter,
  "corner-flag-walker": cornerFlagWalker,
  "crossbar-duster": crossbarDuster,
  "crowd-noise-tuner": crowdNoiseTuner,
  "dive-coach": diveCoach,
  "excuse-writer": excuseWriter,
  "goalpost-guard": goalpostGuard,
  "half-time-orange-peeler": orangePeeler,
  "lace-untangler": laceUntangler,
  "mascot-stand-in": mascotStandIn,
  "mole-negotiator": moleNegotiator,
  "offside-line-painter": offsideLinePainter,
  "pie-taster": pieTaster,
  "puddle-inspector": puddleInspector,
  "referee-optician": refereeOptician,
  "sock-matchmaker": sockMatchmaker,
  "wave-starter": waveStarter,
};

/** A job that left the game while someone was at it borrows a scene. */
export const shiftOf = (job: string): Staging => (Object.hasOwn(SHIFTS, job) ? SHIFTS[job as Job] : benchWarmer);
