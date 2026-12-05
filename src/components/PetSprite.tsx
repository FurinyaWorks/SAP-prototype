import React from 'react';
import { EquipId, FoodId, PetSpeciesId } from '../data/animals';
import { DESIGN_METRICS, GOLDEN_PALETTE, PreviewMode, quantizeNativeAlpha } from '../spec/goldenSpec';

/**
 * Hand-crafted Super Auto Pets sticker-style vector primitives for each Turtle Pack animal.
 * Every animal is drawn with bold flat color fills + crisp black ink outlines, wrapped inside
 * a thick white outer sticker silhouette (pure SVG stroke duplication — zero CSS blur filters).
 */
function renderAnimalGeometry(species: PetSpeciesId): React.ReactNode {
  switch (species) {
    case 'cricket':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Hind spring legs */}
          <path d="M22 68 L14 48 L30 56" fill="none" strokeWidth="4" />
          <path d="M52 70 L66 56 L74 72" fill="none" strokeWidth="3.6" />
          <path d="M36 72 L32 82 M48 72 L52 82" fill="none" strokeWidth="3.5" />
          {/* Body */}
          <ellipse cx="48" cy="58" rx="22" ry="13" fill="#8C6D58" />
          {/* Green leaf wing */}
          <path d="M26 52 Q36 38 56 46 Q42 58 26 52 Z" fill="#6BBF3B" />
          {/* Head */}
          <circle cx="67" cy="50" r="11" fill="#7A5B47" />
          {/* Antennae */}
          <path d="M70 40 Q76 24 85 22" fill="none" strokeWidth="2.8" />
          <path d="M64 40 Q66 26 73 20" fill="none" strokeWidth="2.8" />
          {/* Cute eye */}
          <circle cx="71" cy="48" r="2.8" fill="#111111" stroke="none" />
          <circle cx="72" cy="47" r="1" fill="#FFFFFF" stroke="none" />
        </g>
      );

    case 'lizard':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Curled tail */}
          <path d="M28 66 Q12 68 14 52 Q16 40 28 46" fill="#F59B23" />
          {/* Body */}
          <ellipse cx="47" cy="60" rx="20" ry="14" fill="#F8AD28" />
          {/* Warm belly */}
          <ellipse cx="52" cy="64" rx="12" ry="8" fill="#FFE07D" stroke="none" />
          {/* Feet */}
          <path d="M35 72 L30 81 M56 72 L62 81" fill="none" strokeWidth="4" />
          {/* Spiky frill crest */}
          <path d="M52 38 L58 28 L64 38 L72 30 L74 42" fill="#F2721C" />
          {/* Head */}
          <path d="M54 46 Q74 36 82 50 Q76 62 56 58 Z" fill="#F8AD28" />
          {/* Eye */}
          <circle cx="70" cy="47" r="3" fill="#111111" stroke="none" />
          <circle cx="71" cy="46" r="1" fill="#FFFFFF" stroke="none" />
          {/* Smile */}
          <path d="M68 55 Q74 57 79 53" fill="none" strokeWidth="2.4" />
        </g>
      );

    case 'whale':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Tail fluke */}
          <path d="M22 52 Q10 38 18 32 Q26 36 28 46 Q20 34 12 42" fill="#64A5CB" />
          <path d="M18 54 L10 38 Q22 36 27 48 Z" fill="#64A5CB" />
          {/* Plump whale body */}
          <path d="M22 56 C22 30, 82 30, 84 56 C84 74, 68 78, 48 78 C28 78, 22 68, 22 56 Z" fill="#6BA9CE" />
          {/* Pale ribbed belly */}
          <path d="M40 76 C56 78, 80 72, 82 58 L54 58 C46 58, 40 65, 40 76 Z" fill="#DCEEF8" />
          <path d="M52 62 L50 75 M62 61 L60 74 M72 60 L70 71" fill="none" strokeWidth="2" />
          {/* Fin */}
          <path d="M44 64 Q36 74 48 74" fill="#5291B8" />
          {/* Water spout */}
          <path d="M54 32 Q50 20 42 22 M54 32 Q58 20 66 22" fill="none" stroke="#8AD6FF" strokeWidth="3" />
          {/* Cute eye */}
          <circle cx="68" cy="50" r="3" fill="#111111" stroke="none" />
          <circle cx="69" cy="49" r="1" fill="#FFFFFF" stroke="none" />
        </g>
      );

    case 'giraffe':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Legs */}
          <rect x="28" y="62" width="7" height="20" rx="3" fill="#F5B835" />
          <rect x="48" y="62" width="7" height="20" rx="3" fill="#F5B835" />
          {/* Body */}
          <ellipse cx="42" cy="58" rx="18" ry="13" fill="#F8C244" />
          {/* Long neck */}
          <path d="M48 52 L58 22 L70 24 L60 56 Z" fill="#F8C244" />
          {/* Spots */}
          <circle cx="38" cy="56" r="4" fill="#B86B21" stroke="none" />
          <circle cx="48" cy="60" r="3.2" fill="#B86B21" stroke="none" />
          <circle cx="59" cy="40" r="3" fill="#B86B21" stroke="none" />
          <circle cx="62" cy="31" r="2.5" fill="#B86B21" stroke="none" />
          {/* Ossicones (horns) */}
          <line x1="60" y1="22" x2="58" y2="14" strokeWidth="3" />
          <circle cx="58" cy="13" r="2.5" fill="#7A4415" />
          <line x1="67" y1="22" x2="68" y2="14" strokeWidth="3" />
          <circle cx="68" cy="13" r="2.5" fill="#7A4415" />
          {/* Head */}
          <ellipse cx="69" cy="26" rx="12" ry="8" fill="#F8C244" />
          <ellipse cx="76" cy="28" rx="5" ry="5" fill="#FFE09C" stroke="none" />
          {/* Eye */}
          <circle cx="69" cy="24" r="2.5" fill="#111111" stroke="none" />
        </g>
      );

    case 'eagle':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Raised dark wings */}
          <path d="M42 50 L18 22 Q34 22 46 36 Z" fill="#5D3A29" />
          <path d="M52 46 L34 18 Q50 20 58 38 Z" fill="#6F4633" />
          {/* Body */}
          <ellipse cx="52" cy="58" rx="18" ry="15" fill="#6B4432" />
          {/* Talons */}
          <path d="M46 72 L44 82 M56 72 L58 82" fill="none" stroke="#F4B223" strokeWidth="4" />
          {/* White bald eagle head */}
          <circle cx="66" cy="46" r="12" fill="#F8F8F6" />
          {/* Hooked yellow beak */}
          <path d="M74 44 L86 48 Q80 56 72 52 Z" fill="#F5B828" />
          {/* Fierce eye */}
          <circle cx="68" cy="44" r="2.6" fill="#111111" stroke="none" />
          <line x1="63" y1="40" x2="72" y2="42" strokeWidth="2.4" />
        </g>
      );

    case 'mammoth':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Chunky legs */}
          <rect x="24" y="64" width="12" height="18" rx="4" fill="#7D5242" />
          <rect x="52" y="64" width="12" height="18" rx="4" fill="#7D5242" />
          {/* Shaggy brown dome body */}
          <path d="M18 64 C16 32, 74 28, 76 62 C76 72, 20 74, 18 64 Z" fill="#916250" />
          {/* Ear */}
          <ellipse cx="52" cy="48" rx="9" ry="12" fill="#7A4F3E" />
          {/* Trunk */}
          <path d="M72 48 Q84 56 80 72 Q75 76 70 70 Q73 62 66 56" fill="#916250" />
          {/* Long curved ivory tusks */}
          <path d="M68 58 Q86 64 88 46 Q82 54 68 52 Z" fill="#FFF7DE" />
          {/* Eye */}
          <circle cx="65" cy="45" r="2.8" fill="#111111" stroke="none" />
        </g>
      );

    case 'rooster':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Plumed green-teal tail */}
          <path d="M28 54 Q12 36 22 28 Q32 34 36 48 Z" fill="#2A7B64" />
          <path d="M24 60 Q10 48 18 42 Q28 46 32 54 Z" fill="#3B997C" />
          {/* Legs */}
          <path d="M44 70 L42 82 M54 70 L58 82" fill="none" stroke="#E8A225" strokeWidth="3.5" />
          {/* Body */}
          <ellipse cx="48" cy="58" rx="18" ry="15" fill="#DE8338" />
          {/* Wing */}
          <path d="M38 56 Q50 52 56 64 Q44 68 38 56 Z" fill="#C46924" />
          {/* Red comb */}
          <path d="M56 34 Q58 22 64 30 Q68 20 72 32 Q76 26 76 38 Z" fill="#E33232" />
          {/* Head */}
          <circle cx="64" cy="42" r="11" fill="#E89342" />
          {/* Beak + red wattle */}
          <polygon points="73,41 85,44 73,48" fill="#F5C32E" />
          <circle cx="72" cy="52" r="4" fill="#E33232" />
          {/* Eye */}
          <circle cx="67" cy="40" r="2.6" fill="#111111" stroke="none" />
        </g>
      );

    case 'blowfish':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Spikes around sphere */}
          {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 50 + Math.cos(rad) * 23;
            const y1 = 54 + Math.sin(rad) * 22;
            const x2 = 50 + Math.cos(rad) * 32;
            const y2 = 54 + Math.sin(rad) * 30;
            return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#111111" strokeWidth="4" />;
          })}
          {/* Round puffed body */}
          <circle cx="50" cy="54" r="24" fill="#E4A653" />
          {/* Cream lower belly */}
          <path d="M28 58 A24 24 0 0 0 72 58 Q50 66 28 58 Z" fill="#FAF0DC" stroke="none" />
          {/* Small fin */}
          <path d="M24 52 L14 46 L14 60 Z" fill="#D48D38" />
          {/* Puffed lips */}
          <ellipse cx="75" cy="56" rx="4.5" ry="3.5" fill="#F4C578" />
          {/* Big cute eye */}
          <circle cx="62" cy="48" r="5" fill="#FFFFFF" strokeWidth="2.5" />
          <circle cx="64" cy="48" r="2.4" fill="#111111" stroke="none" />
        </g>
      );

    case 'duck':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Feet */}
          <path d="M42 70 L40 81 L48 81 M54 70 L54 81 L62 81" fill="none" stroke="#EC8924" strokeWidth="3.5" />
          {/* Body */}
          <ellipse cx="46" cy="58" rx="22" ry="15" fill="#9A6845" />
          <path d="M36 56 Q48 52 56 64 Q42 66 36 56 Z" fill="#7D5134" />
          {/* White collar ring */}
          <rect x="54" y="42" width="14" height="5" rx="2" fill="#FFFFFF" />
          {/* Mallard green head */}
          <circle cx="62" cy="34" r="12" fill="#237D43" />
          {/* Yellow duck bill */}
          <path d="M72 34 Q86 34 86 40 Q78 44 70 40 Z" fill="#F7C52B" />
          {/* Eye */}
          <circle cx="65" cy="32" r="2.6" fill="#111111" stroke="none" />
          <circle cx="66" cy="31" r="1" fill="#FFFFFF" stroke="none" />
        </g>
      );

    case 'parrot':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Long tail feather */}
          <path d="M34 64 L16 78 L28 80 L42 68 Z" fill="#2B9E44" />
          {/* Feet */}
          <path d="M48 72 L46 82 M58 72 L60 82" fill="none" stroke="#E89D24" strokeWidth="3.5" />
          {/* Vibrant green body */}
          <ellipse cx="52" cy="54" rx="17" ry="20" fill="#5CC635" />
          {/* Wing */}
          <path d="M38 50 Q50 48 56 66 Q40 68 38 50 Z" fill="#3FA622" />
          {/* Red crown forehead */}
          <path d="M46 32 Q58 22 68 32 Z" fill="#E83535" />
          {/* Curved yellow beak */}
          <path d="M64 36 Q78 36 78 48 Q70 46 64 46 Z" fill="#F9C929" />
          {/* White eye ring */}
          <circle cx="59" cy="38" r="5" fill="#FFFFFF" strokeWidth="2" />
          <circle cx="60" cy="38" r="2.4" fill="#111111" stroke="none" />
        </g>
      );

    case 'penguin':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Orange webbed feet */}
          <ellipse cx="42" cy="80" rx="8" ry="4" fill="#F28C22" />
          <ellipse cx="58" cy="80" rx="8" ry="4" fill="#F28C22" />
          {/* Plump dark body */}
          <ellipse cx="50" cy="54" rx="20" ry="26" fill="#2F3742" />
          {/* Crisp white belly */}
          <ellipse cx="54" cy="58" rx="13" ry="19" fill="#FFFFFF" stroke="none" />
          {/* Flipper wing */}
          <path d="M34 48 Q26 62 38 66 Q42 56 34 48 Z" fill="#232931" />
          {/* Orange beak */}
          <polygon points="64,38 78,42 64,46" fill="#F59422" />
          {/* Cute eye */}
          <circle cx="60" cy="36" r="2.8" fill="#111111" stroke="none" />
          <circle cx="61" cy="35" r="1" fill="#FFFFFF" stroke="none" />
        </g>
      );

    case 'hippo':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Legs */}
          <rect x="24" y="64" width="12" height="17" rx="4" fill="#7D799E" />
          <rect x="52" y="64" width="12" height="17" rx="4" fill="#7D799E" />
          {/* Chubby hippo body */}
          <ellipse cx="44" cy="56" rx="24" ry="18" fill="#8E8AB0" />
          {/* Small round ears */}
          <circle cx="52" cy="34" r="5" fill="#8E8AB0" />
          <circle cx="64" cy="34" r="5" fill="#8E8AB0" />
          {/* Massive snout */}
          <rect x="56" y="40" width="28" height="24" rx="11" fill="#A29EC2" />
          {/* Nostrils & teeth */}
          <circle cx="72" cy="48" r="2.2" fill="#3A3652" stroke="none" />
          <circle cx="79" cy="48" r="2.2" fill="#3A3652" stroke="none" />
          <rect x="64" y="61" width="5" height="6" rx="1" fill="#FFFFFF" />
          <rect x="75" y="61" width="5" height="6" rx="1" fill="#FFFFFF" />
          {/* Eye */}
          <circle cx="60" cy="42" r="2.8" fill="#111111" stroke="none" />
        </g>
      );

    case 'mosquito':
      return (
        <g stroke="#111111" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          {/* Translucent wings */}
          <ellipse cx="38" cy="34" rx="16" ry="7" transform="rotate(-22 38 34)" fill="#D6F0FF" />
          <ellipse cx="48" cy="32" rx="14" ry="6" transform="rotate(-10 48 32)" fill="#EBF8FF" />
          {/* Dangling legs */}
          <path d="M36 62 L28 78 M48 64 L46 80 M58 62 L64 78" fill="none" strokeWidth="2.8" />
          {/* Striped abdomen */}
          <ellipse cx="38" cy="54" rx="17" ry="9" fill="#6F7885" />
          <line x1="30" y1="47" x2="30" y2="61" strokeWidth="2.5" />
          <line x1="38" y1="46" x2="38" y2="62" strokeWidth="2.5" />
          {/* Thorax & head */}
          <circle cx="58" cy="48" r="10" fill="#5A626E" />
          {/* Long sharp proboscis needle */}
          <line x1="68" y1="49" x2="90" y2="54" stroke="#111111" strokeWidth="3.5" />
          {/* Big bug eye */}
          <circle cx="62" cy="45" r="3.5" fill="#E83B3B" strokeWidth="2" />
        </g>
      );

    case 'sheep':
    case 'ram': {
      const isRam = species === 'ram';
      const wool = isRam ? '#E8E0D0' : '#F8F5EE';
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Legs */}
          <rect x="30" y="64" width="8" height="17" rx="3" fill="#4B4640" />
          <rect x="52" y="64" width="8" height="17" rx="3" fill="#4B4640" />
          {/* Fluffy wool cloud */}
          <circle cx="34" cy="52" r="14" fill={wool} />
          <circle cx="48" cy="44" r="15" fill={wool} />
          <circle cx="56" cy="56" r="14" fill={wool} />
          <circle cx="42" cy="60" r="14" fill={wool} />
          {/* Head */}
          <ellipse cx="70" cy="48" rx="12" ry="10" fill="#4B4640" />
          {/* Wool puff on head */}
          <circle cx="66" cy="39" r="6" fill={wool} />
          {isRam && (
            <path d="M62 40 Q54 32 62 28 Q70 30 66 38" fill="none" stroke="#C99438" strokeWidth="4" />
          )}
          {/* Eye */}
          <circle cx="73" cy="47" r="2.6" fill="#FFFFFF" stroke="none" />
          <circle cx="74" cy="47" r="1.4" fill="#111111" stroke="none" />
        </g>
      );
    }

    case 'kangaroo':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Thick counter-balance tail */}
          <path d="M32 66 Q14 70 12 78 Q24 80 38 72 Z" fill="#C97932" />
          {/* Strong hind leg */}
          <path d="M40 66 L36 80 L56 80" fill="none" stroke="#C97932" strokeWidth="5" />
          {/* Body */}
          <ellipse cx="48" cy="56" rx="16" ry="18" fill="#DC893D" />
          {/* Joey pouch */}
          <path d="M48 56 Q62 56 60 68 Q50 70 48 56 Z" fill="#F2B872" />
          {/* Tall ears */}
          <ellipse cx="56" cy="22" rx="4.5" ry="11" transform="rotate(-12 56 22)" fill="#DC893D" />
          <ellipse cx="64" cy="22" rx="4.5" ry="11" transform="rotate(8 64 22)" fill="#DC893D" />
          {/* Head */}
          <ellipse cx="64" cy="36" rx="12" ry="9" fill="#DC893D" />
          {/* Boxing paws */}
          <path d="M58 50 L70 48" strokeWidth="4" />
          <circle cx="67" cy="35" r="2.5" fill="#111111" stroke="none" />
        </g>
      );

    case 'turkey':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Fan tail feathers */}
          <path d="M40 56 L14 38 L22 26 L36 42 L28 20 L42 22 L46 44 Z" fill="#A6552A" />
          <path d="M18 34 L25 29 M31 23 L39 24" stroke="#F4B42D" strokeWidth="3.5" />
          {/* Feet */}
          <path d="M46 70 L44 82 M56 70 L58 82" fill="none" stroke="#E59822" strokeWidth="3.5" />
          {/* Plump brown body */}
          <ellipse cx="50" cy="58" rx="18" ry="15" fill="#7D4325" />
          {/* Head */}
          <circle cx="66" cy="42" r="10" fill="#B8453B" />
          {/* Beak & snood */}
          <polygon points="75,40 85,43 75,46" fill="#F4C22C" />
          <path d="M74 44 Q77 54 71 54" fill="none" stroke="#E32F2F" strokeWidth="4" />
          <circle cx="68" cy="40" r="2.4" fill="#111111" stroke="none" />
        </g>
      );

    case 'shark':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          {/* Dorsal fin */}
          <path d="M44 40 L52 18 L60 40 Z" fill="#6086A6" />
          {/* Tail fin */}
          <path d="M24 54 L10 38 L16 54 L10 70 Z" fill="#6086A6" />
          {/* Torpedo body */}
          <path d="M22 54 C28 36, 76 34, 86 52 C80 68, 36 72, 22 54 Z" fill="#6D95B8" />
          {/* White belly */}
          <path d="M36 62 C52 68, 76 64, 84 54 C70 58, 50 58, 36 62 Z" fill="#EEF4F9" stroke="none" />
          {/* Grinning teeth */}
          <path d="M64 56 L70 60 L74 55 L80 58" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
          {/* Gill slits */}
          <line x1="50" y1="48" x2="49" y2="56" strokeWidth="2" />
          <line x1="55" y1="48" x2="54" y2="56" strokeWidth="2" />
          {/* Fierce eye */}
          <circle cx="69" cy="47" r="2.8" fill="#111111" stroke="none" />
        </g>
      );

    case 'bee':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          <ellipse cx="44" cy="36" rx="12" ry="8" fill="#DFF5FF" />
          <ellipse cx="56" cy="36" rx="10" ry="7" fill="#EBF9FF" />
          <ellipse cx="50" cy="56" rx="20" ry="15" fill="#F8C822" />
          <line x1="42" y1="42" x2="42" y2="70" strokeWidth="5" />
          <line x1="54" y1="42" x2="54" y2="70" strokeWidth="5" />
          <polygon points="30,56 20,58 30,61" fill="#111111" />
          <circle cx="63" cy="53" r="2.6" fill="#111111" stroke="none" />
        </g>
      );

    case 'ant':
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M32 66 L26 78 M46 66 L44 79 M60 66 L66 78" fill="none" strokeWidth="3.5" />
          <circle cx="30" cy="56" r="12" fill="#8B4628" />
          <circle cx="48" cy="58" r="9" fill="#9E5332" />
          <circle cx="66" cy="52" r="11" fill="#8B4628" />
          <path d="M68 42 Q74 28 82 30" fill="none" strokeWidth="2.8" />
          <circle cx="70" cy="50" r="2.5" fill="#111111" stroke="none" />
        </g>
      );

    case 'fish':
    case 'zombie_cricket':
    default:
      return (
        <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M26 54 L12 40 L12 68 Z" fill={species === 'zombie_cricket' ? '#58A83B' : '#3E9AE0'} />
          <ellipse cx="52" cy="54" rx="24" ry="17" fill={species === 'zombie_cricket' ? '#6AC24A' : '#4FB2F5'} />
          <path d="M46 37 L56 26 L62 38 Z" fill={species === 'zombie_cricket' ? '#468E2E' : '#2C82C4'} />
          <circle cx="64" cy="50" r="4.5" fill="#FFFFFF" strokeWidth="2" />
          <circle cx="65" cy="50" r="2.2" fill="#111111" stroke="none" />
        </g>
      );
  }
}

interface PetVectorProps {
  species: PetSpeciesId;
  facing?: 'right' | 'left';
  size?: number;
  hitFlash?: boolean;
  previewMode?: PreviewMode;
  alpha?: number;
}

export const PetSprite: React.FC<PetVectorProps> = ({
  species,
  facing = 'right',
  size = 104,
  hitFlash = false,
  previewMode = 'native',
  alpha = 1,
}) => {
  const isNative = previewMode === 'native';
  // Per-primitive quantized opacity (alpha_step = 32) in Native Constraints Preview (§3.2.3)
  const effectiveAlpha = isNative ? quantizeNativeAlpha(alpha, 32) : alpha;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 94"
      className="overflow-visible select-none"
      style={{
        transform: facing === 'left' ? 'scaleX(-1)' : undefined,
      }}
      aria-hidden="true"
    >
      {/* Free outer white sticker halo ONLY in Design Preview (marked UNVERIFIED in Native Preview!) */}
      {!isNative && (
        <g
          fillOpacity={effectiveAlpha}
          strokeOpacity={effectiveAlpha}
          className="[&_*]:!stroke-white [&_*]:!fill-white [&_*]:![stroke-width:11px] [&_*]:![stroke-linejoin:round]"
        >
          {renderAnimalGeometry(species)}
        </g>
      )}

      {/* Main vibrant cartoon animal layer with per-primitive alpha applied */}
      <g fillOpacity={effectiveAlpha} strokeOpacity={effectiveAlpha}>
        {renderAnimalGeometry(species)}
      </g>

      {/* Hit Flash: Native uses independent FlashOverlay soft circle (106025); Design uses silhouette copy */}
      {hitFlash &&
        (isNative ? (
          <ellipse cx="52" cy="52" rx="34" ry="28" fill="#FFFFFF" fillOpacity={Math.min(0.75, effectiveAlpha)} />
        ) : (
          <g opacity="0.86" className="[&_*]:!fill-white [&_*]:!stroke-white [&_*]:![stroke-width:4px]">
            {renderAnimalGeometry(species)}
          </g>
        ))}
    </svg>
  );
};

export const FoodSprite: React.FC<{ foodId: FoodId; size?: number; previewMode?: PreviewMode }> = ({
  foodId,
  size = 94,
  previewMode = 'native',
}) => {
  const isNative = previewMode === 'native';
  const renderFood = () => {
    switch (foodId) {
      case 'pickle':
        return (
          <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round">
            <rect
              x="22"
              y="34"
              width="58"
              height="26"
              rx="13"
              transform="rotate(-38 51 47)"
              fill="#62B634"
            />
            <circle cx="42" cy="54" r="2.2" fill="#3D7D1C" stroke="none" />
            <circle cx="54" cy="44" r="2.4" fill="#3D7D1C" stroke="none" />
            <circle cx="62" cy="36" r="2" fill="#3D7D1C" stroke="none" />
            <circle cx="36" cy="60" r="2" fill="#3D7D1C" stroke="none" />
          </g>
        );
      case 'canned_food':
        return (
          <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round">
            <rect x="26" y="24" width="48" height="54" rx="6" fill="#529E3B" />
            <ellipse cx="50" cy="24" rx="24" ry="7" fill="#D5DCE2" />
            <ellipse cx="50" cy="24" rx="16" ry="3.5" fill="#B5BFC8" strokeWidth="1.5" />
            <rect x="26" y="38" width="48" height="28" fill="#78C257" strokeWidth="2.5" />
            <circle cx="50" cy="52" r="10" fill="#F5B22A" strokeWidth="2.2" />
          </g>
        );
      case 'apple':
        return (
          <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round">
            <path d="M50 32 L52 18" fill="none" stroke="#6E3E1C" strokeWidth="4" />
            <path d="M52 24 Q66 16 68 28 Q58 32 52 24 Z" fill="#54B435" />
            <circle cx="42" cy="54" r="19" fill="#E53535" />
            <circle cx="58" cy="54" r="19" fill="#E53535" />
            <ellipse cx="38" cy="46" rx="5" ry="8" fill="#FF7878" stroke="none" opacity="0.65" />
          </g>
        );
      case 'melon':
        return (
          <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round">
            <circle cx="50" cy="52" r="26" fill="#3B9B36" />
            <path d="M40 28 Q34 52 40 76 M50 26 L50 78 M60 28 Q66 52 60 76" fill="none" stroke="#1F631F" strokeWidth="4" />
          </g>
        );
      case 'garlic':
        return (
          <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round">
            <path d="M50 20 C56 32, 74 42, 72 62 C70 74, 30 74, 28 62 C26 42, 44 32, 50 20 Z" fill="#F5EFE2" />
            <path d="M50 26 Q42 52 44 70 M50 26 Q58 52 56 70" fill="none" stroke="#CFC4B0" strokeWidth="2.4" />
          </g>
        );
      case 'honey':
      default:
        return (
          <g stroke="#111111" strokeWidth="3.2" strokeLinejoin="round">
            <rect x="28" y="34" width="44" height="42" rx="14" fill="#F4A822" />
            <rect x="34" y="24" width="32" height="12" rx="4" fill="#E87D18" />
            <path d="M32 42 Q40 50 48 42 Q56 50 66 42" fill="none" stroke="#FFE173" strokeWidth="4" />
          </g>
        );
    }
  };

  return (
    <svg width={size} height={size} viewBox="0 0 100 94" className="overflow-visible select-none" aria-hidden="true">
      {!isNative && (
        <g className="[&_*]:!stroke-white [&_*]:!fill-white [&_*]:![stroke-width:11px] [&_*]:![stroke-linejoin:round]">
          {renderFood()}
        </g>
      )}
      <g>{renderFood()}</g>
    </svg>
  );
};

export const EquipSticker: React.FC<{ equip: EquipId; scale?: number }> = ({ equip, scale = 1 }) => {
  if (equip === 'none') return null;
  const s = Math.round(34 * scale);
  return (
    <svg width={s} height={s} viewBox="0 0 36 36" className="overflow-visible select-none" aria-hidden="true">
      {equip === 'melon' && (
        <g stroke="#111111" strokeWidth="2.6">
          <circle cx="18" cy="18" r="13" fill="#43AD3B" />
          <path d="M13 6 Q10 18 13 30 M23 6 Q26 18 23 30" fill="none" stroke="#1E5F1A" strokeWidth="2.5" />
        </g>
      )}
      {equip === 'garlic' && (
        <g stroke="#111111" strokeWidth="2.6">
          <path d="M18 5 C22 12, 30 16, 29 25 C28 31, 8 31, 7 25 C6 16, 14 12, 18 5 Z" fill="#F7F0E2" />
        </g>
      )}
      {equip === 'honey' && (
        <g stroke="#111111" strokeWidth="2.6">
          <path d="M18 5 C25 14, 29 20, 27 26 C25 31, 11 31, 9 26 C7 20, 11 14, 18 5 Z" fill="#F8C626" />
          <circle cx="15" cy="19" r="2.2" fill="#FFF3B0" stroke="none" />
        </g>
      )}
      {(equip === 'pepper' || equip === 'steak') && (
        <g stroke="#111111" strokeWidth="2.6">
          <circle cx="18" cy="18" r="12" fill={equip === 'pepper' ? '#E63939' : '#B84A39'} />
        </g>
      )}
    </svg>
  );
};

export const TierDie: React.FC<{ tier: 1 | 2 | 3 | 4 | 5 | 6; scale?: number; previewMode?: PreviewMode }> = ({
  tier,
  scale = 1,
  previewMode = 'native',
}) => {
  const size = Math.round(35 * scale);
  const isNative = previewMode === 'native';
  const pipsMap: Record<number, Array<[number, number]>> = {
    1: [[16, 16]],
    2: [
      [10, 10],
      [22, 22],
    ],
    3: [
      [9.5, 9.5],
      [16, 16],
      [22.5, 22.5],
    ],
    4: [
      [10, 10],
      [22, 10],
      [10, 22],
      [22, 22],
    ],
    5: [
      [9.5, 9.5],
      [22.5, 9.5],
      [16, 16],
      [9.5, 22.5],
      [22.5, 22.5],
    ],
    6: [
      [10, 8.8],
      [22, 8.8],
      [10, 16],
      [22, 16],
      [10, 23.2],
      [22, 23.2],
    ],
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className="overflow-visible select-none"
      style={{ colorScheme: 'light' }}
      aria-label={`Tier ${tier}`}
    >
      {!isNative && (
        <rect x="1.5" y="1.5" width="29" height="29" rx="6.5" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="4.5" />
      )}
      {/* Explicit white die face with subtle warm shading so pips always pop even under bright or dark surroundings */}
      <rect x="2.5" y="2.5" width="27" height="27" rx={isNative ? 4 : 5.5} fill="#FFFFFF" stroke="#111111" strokeWidth="2.8" />
      <rect x="4.5" y="4.5" width="23" height="23" rx={isNative ? 2.5 : 3.5} fill="#FFFDF7" />
      {pipsMap[tier].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3.1" fill="#111111" />
      ))}
    </svg>
  );
};

export const LevelPips: React.FC<{ level: 1 | 2 | 3; exp: number; scale?: number; alpha?: number }> = ({
  level,
  exp,
  scale = 1,
  alpha = 1,
}) => {
  const maxPips = level === 1 ? 2 : 3;
  const filled = level === 3 ? 3 : Math.min(maxPips, exp);

  return (
    <div
      className="flex flex-col items-start pointer-events-none select-none leading-none"
      style={{ transform: `scale(${scale})`, transformOrigin: 'bottom center', opacity: alpha }}
    >
      <span className="sap-stroke-num text-white font-black text-[15px] tracking-tight mb-0.5">
        Lvl<span className="text-[19px] text-[#FFD34E] ml-0.5">{level}</span>
      </span>
      <div className="flex items-center gap-[3px]">
        {Array.from({ length: maxPips }).map((_, idx) => (
          <span
            key={idx}
            className="inline-block h-[8px] w-[16px] rounded-full border-[2.2px] border-[#111111]"
            style={{
              backgroundColor: idx < filled ? GOLDEN_PALETTE.expFilled : GOLDEN_PALETTE.expEmpty,
            }}
          />
        ))}
      </div>
    </div>
  );
};

export const StatBadges: React.FC<{
  atk: number;
  hp: number;
  scale?: number;
  previewMode?: PreviewMode;
  alpha?: number;
}> = ({ atk, hp, scale = 1, previewMode = 'native', alpha = 1 }) => {
  const isNative = previewMode === 'native';
  const badgeW = Math.round(DESIGN_METRICS.shop.badgeBaseW * scale);
  const badgeH = Math.round(DESIGN_METRICS.shop.badgeBaseH * scale);
  const baseFont = DESIGN_METRICS.shop.badgeBaseFontPx * scale;
  const atkFontSize = Math.round(atk >= 100 ? baseFont * 0.74 : atk >= 10 ? baseFont * 0.94 : baseFont);
  const hpFontSize = Math.round(hp >= 100 ? baseFont * 0.74 : hp >= 10 ? baseFont * 0.94 : baseFont);
  const effectiveAlpha = isNative ? quantizeNativeAlpha(alpha, 32) : alpha;

  return (
    <div
      className="flex items-center justify-center gap-1 pointer-events-none select-none"
      style={{ opacity: effectiveAlpha }}
    >
      {/* Attack Badge (Native ref: 110018 Attack Fist / Stone Shield) */}
      <div className="relative flex items-center justify-center" style={{ width: badgeW, height: badgeH }}>
        <svg viewBox="0 0 42 40" className="absolute inset-0 h-full w-full overflow-visible">
          {!isNative && (
            <path
              d="M8 7 L34 7 L37 22 L21 36 L5 22 Z"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="7.5"
              strokeLinejoin="round"
            />
          )}
          <path
            d="M8 7 L34 7 L37 22 L21 36 L5 22 Z"
            fill={GOLDEN_PALETTE.attackShieldFill}
            stroke="#111111"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path d="M11 10 L31 10 L33 17 L9 17 Z" fill={GOLDEN_PALETTE.attackShieldLight} opacity="0.65" />
        </svg>
        <span
          className="relative z-10 sap-stroke-num text-white font-black tabular-nums leading-none"
          style={{ fontSize: atkFontSize }}
        >
          {atk}
        </span>
      </div>

      {/* Health Heart Badge (Native ref: 103102 Heart) */}
      <div className="relative flex items-center justify-center" style={{ width: badgeW, height: badgeH }}>
        <svg viewBox="0 0 42 40" className="absolute inset-0 h-full w-full overflow-visible">
          {!isNative && (
            <path
              d="M21 36 C16 32, 4 24, 4 14 C4 7.5, 9.5 4, 15 5 C18 5.6, 20 7.6, 21 9.5 C22 7.6, 24 5.6, 27 5 C32.5 4, 38 7.5, 38 14 C38 24, 26 32, 21 36 Z"
              fill="#FFFFFF"
              stroke="#FFFFFF"
              strokeWidth="7.5"
              strokeLinejoin="round"
            />
          )}
          <path
            d="M21 36 C16 32, 4 24, 4 14 C4 7.5, 9.5 4, 15 5 C18 5.6, 20 7.6, 21 9.5 C22 7.6, 24 5.6, 27 5 C32.5 4, 38 7.5, 38 14 C38 24, 26 32, 21 36 Z"
            fill={GOLDEN_PALETTE.healthHeartFill}
            stroke="#111111"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <ellipse cx="13" cy="13" rx="3.5" ry="2.2" transform="rotate(-25 13 13)" fill={GOLDEN_PALETTE.healthHeartLight} />
        </svg>
        <span
          className="relative z-10 sap-stroke-num text-white font-black tabular-nums leading-none"
          style={{ fontSize: hpFontSize }}
        >
          {hp}
        </span>
      </div>
    </div>
  );
};

export const IceFreezeOverlay: React.FC = () => (
  <svg
    viewBox="0 0 100 100"
    className="absolute inset-0 h-full w-full pointer-events-none select-none z-20"
    aria-label="已冻结"
  >
    <rect
      x="6"
      y="8"
      width="88"
      height="84"
      rx="16"
      fill={GOLDEN_PALETTE.freezeIce}
      fillOpacity="0.48"
      stroke="#DDF6FF"
      strokeWidth="3.5"
    />
    <path d="M22 22 L42 22 L22 44 Z" fill={GOLDEN_PALETTE.freezeHighlight} fillOpacity="0.72" />
    <line x1="20" y1="68" x2="54" y2="28" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
    <line x1="48" y1="78" x2="78" y2="42" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
  </svg>
);
