// World map (after choosing a mode) and the level-complete card.
// Each world is a map with a winding path between level spots. Tap a spot and
// Sparklemane trots there, then the level starts. Locked spots are grey.

import { WORLDS, progress, unlocked, worldUnlocked, nextLevel, worldOf, rainbowPieces } from '../levels.js';

const apples = (list) => [0, 1, 2].map(i => `<i class="apl${list?.[i] ? ' on' : ''}"></i>`).join('');
const SVG = 'http://www.w3.org/2000/svg';

// Backgrounds drawn with simple SVG shapes
const SCENERY = {
  meadow: `<defs><linearGradient id="skyM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8ff"/><stop offset=".6" stop-color="#c4e8ff"/><stop offset="1" stop-color="#ffe6f2"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyM)"/>
    <g fill="#ffffff" opacity=".85"><ellipse cx="160" cy="70" rx="60" ry="18"/><ellipse cx="200" cy="58" rx="40" ry="20"/><ellipse cx="720" cy="60" rx="70" ry="18"/><ellipse cx="760" cy="48" rx="40" ry="20"/></g>
    <g opacity=".45" fill="none" stroke-width="10"><path d="M640 300a220 220 0 0 1 440 0" stroke="#ff7aa2"/><path d="M650 300a210 210 0 0 1 420 0" stroke="#ffe066"/><path d="M660 300a200 200 0 0 1 400 0" stroke="#7fe08a"/><path d="M670 300a190 190 0 0 1 380 0" stroke="#6fd0ff"/></g>
    <ellipse cx="200" cy="470" rx="420" ry="230" fill="#9fd889"/><ellipse cx="760" cy="480" rx="460" ry="240" fill="#8fd27a"/>
    <ellipse cx="480" cy="520" rx="520" ry="230" fill="#7cc866"/>
    <g fill="#ff9ccc"><circle cx="120" cy="230" r="16"/><circle cx="860" cy="250" r="18"/><circle cx="560" cy="250" r="14"/></g>
    <g fill="#b98a64"><rect x="117" y="244" width="6" height="22"/><rect x="857" y="266" width="6" height="22"/><rect x="557" y="262" width="6" height="20"/></g>`,
  cave: `<defs><radialGradient id="skyC" cx=".5" cy=".7" r=".8"><stop offset="0" stop-color="#3d2f6e"/><stop offset="1" stop-color="#0b0720"/></radialGradient></defs>
    <rect width="1000" height="420" fill="url(#skyC)"/>
    <g fill="#2a2052"><path d="M0 0h1000v40l-30 50-30-50-40 70-30-70-50 40-30-40-40 80-40-80-60 50-30-50-50 70-30-70-40 50-40-50-50 80-40-80-50 60-30-60-50 70-30-70-40 50-30-50-40 60-30-60z"/></g>
    <ellipse cx="500" cy="500" rx="620" ry="190" fill="#2e2358"/>
    <g opacity=".9"><path d="M60 380l14-60 14 60z" fill="#7ff0ff"/><path d="M80 380l10-40 10 40z" fill="#c9a2ff"/><path d="M640 390l16-70 16 70z" fill="#ff9fd6"/><path d="M660 390l10-44 10 44z" fill="#7ff0ff"/><path d="M960 380l12-56 12 56z" fill="#9fffe0"/><path d="M330 400l12-50 12 50z" fill="#c9a2ff"/></g>
    <g fill="#bff6ff" opacity=".7"><circle cx="150" cy="150" r="2"/><circle cx="420" cy="110" r="2.5"/><circle cx="610" cy="130" r="2"/><circle cx="820" cy="210" r="2.5"/><circle cx="300" cy="250" r="2"/><circle cx="930" cy="90" r="2"/></g>`,
};

SCENERY.candy = `<defs><linearGradient id="skyK" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0ff"/><stop offset=".6" stop-color="#ffd1ea"/><stop offset="1" stop-color="#fff0d6"/></linearGradient>
    <pattern id="caneK" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="16" height="16" fill="#fff"/><rect width="7" height="16" fill="#ff4f7a"/></pattern></defs>
    <rect width="1000" height="420" fill="url(#skyK)"/>
    <g fill="#ffffff" opacity=".85"><ellipse cx="220" cy="70" rx="60" ry="18"/><ellipse cx="260" cy="58" rx="40" ry="20"/><ellipse cx="800" cy="64" rx="70" ry="18"/></g>
    <g fill="#f7a8d0"><path d="M560 250l90-150 90 150z"/><path d="M700 250l70-110 70 110z" fill="#e99ac8"/></g>
    <g fill="#fff6e6"><path d="M623 145l27-45 27 45-14 10-13-10-13 10z"/><path d="M750 172l20-32 20 32-10 7-10-7-10 7z"/></g>
    <g stroke="url(#caneK)" stroke-width="12" fill="none" stroke-linecap="round"><path d="M70 330v-120a22 22 0 0 0-44 0"/><path d="M955 330v-140a22 22 0 0 0-44 0"/></g>
    <ellipse cx="200" cy="470" rx="420" ry="230" fill="#ffc2dc"/><ellipse cx="760" cy="480" rx="460" ry="240" fill="#ffd3ae"/>
    <ellipse cx="480" cy="520" rx="520" ry="230" fill="#ffb3d1"/>
    <g><rect x="227" y="232" width="5" height="40" fill="#fff"/><circle cx="230" cy="226" r="18" fill="#7fe08a"/><circle cx="230" cy="226" r="9" fill="#fff" opacity=".6"/>
       <rect x="657" y="236" width="5" height="40" fill="#fff"/><circle cx="660" cy="230" r="18" fill="#6fc8ff"/><circle cx="660" cy="230" r="9" fill="#fff" opacity=".6"/></g>`;

SCENERY.woods = `<defs><linearGradient id="skyW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26245a"/><stop offset=".65" stop-color="#6b5aa6"/><stop offset="1" stop-color="#f4b6c6"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyW)"/>
    <g fill="#fff7c0"><circle cx="840" cy="70" r="26"/></g><circle cx="852" cy="62" r="24" fill="#3d3478"/>
    <g fill="#3c4f6a"><ellipse cx="200" cy="300" rx="380" ry="120"/><ellipse cx="800" cy="300" rx="400" ry="120"/></g>
    <g fill="#2a2148"><rect x="40" y="90" width="26" height="330"/><rect x="300" y="60" width="30" height="360"/><rect x="590" y="80" width="24" height="340"/><rect x="900" y="70" width="30" height="350"/></g>
    <g fill="#2f5a4a"><circle cx="53" cy="90" r="60"/><circle cx="315" cy="70" r="70"/><circle cx="602" cy="85" r="58"/><circle cx="915" cy="80" r="66"/></g>
    <ellipse cx="480" cy="520" rx="620" ry="230" fill="#2f4a3f"/>
    <g fill="#fff4a0"><circle cx="150" cy="200" r="3"/><circle cx="420" cy="160" r="2.5"/><circle cx="520" cy="230" r="3"/><circle cx="760" cy="190" r="2.5"/><circle cx="250" cy="260" r="2"/><circle cx="880" cy="250" r="3"/><circle cx="680" cy="140" r="2"/></g>
    <g><circle cx="150" cy="352" r="10" fill="#7fd8ff"/><rect x="147" y="358" width="6" height="14" fill="#e8f6ff"/><circle cx="700" cy="360" r="12" fill="#b9a2ff"/><rect x="697" y="368" width="6" height="14" fill="#efe6ff"/></g>`;
SCENERY.castle = `<defs><linearGradient id="skyR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d3478"/><stop offset=".6" stop-color="#8f7fc8"/><stop offset="1" stop-color="#ffd6ec"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyR)"/>
    <g fill="#5d547f" opacity=".95"><ellipse cx="500" cy="20" rx="560" ry="70"/><ellipse cx="300" cy="60" rx="160" ry="40"/><ellipse cx="720" cy="55" rx="180" ry="42"/></g>
    <path d="M520 70l-24 46h18l-16 40 40-54h-20l16-32z" fill="#ffe066"/>
    <g fill="#f4ecff" stroke="#b9a2ff" stroke-width="3"><rect x="300" y="150" width="400" height="200"/><rect x="250" y="110" width="80" height="240"/><rect x="670" y="110" width="80" height="240"/><rect x="455" y="90" width="90" height="140"/></g>
    <g fill="#ff9fd6"><path d="M250 110l40-60 40 60z"/><path d="M670 110l40-60 40 60z"/><path d="M455 90l45-70 45 70z"/></g>
    <g fill="#ffffff"><ellipse cx="120" cy="380" rx="220" ry="70"/><ellipse cx="880" cy="380" rx="240" ry="70"/><ellipse cx="500" cy="410" rx="420" ry="60"/></g>`;
SCENERY.clouds = `<defs><linearGradient id="skyCl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fa8ff"/><stop offset=".6" stop-color="#9fd6ff"/><stop offset="1" stop-color="#fff4e0"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyCl)"/>
    <g fill="#ffffff"><ellipse cx="150" cy="120" rx="90" ry="30"/><ellipse cx="190" cy="100" rx="60" ry="32"/><ellipse cx="780" cy="90" rx="100" ry="30"/><ellipse cx="830" cy="72" rx="60" ry="30"/></g>
    <g stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".8" fill="none"><path d="M330 150h90"/><path d="M360 170h70"/><path d="M600 210h80"/><path d="M620 230h60"/></g>
    <g><path d="M480 60l22-34 22 34-22 40z" fill="#ff7aa2"/><path d="M502 100q-10 30 6 60t-4 60" stroke="#ffe066" stroke-width="3" fill="none"/>
       <path d="M880 170l16-26 16 26-16 30z" fill="#7fe08a"/><path d="M896 200q-8 24 4 48" stroke="#6fc8ff" stroke-width="3" fill="none"/></g>
    <g fill="#ffffff"><ellipse cx="200" cy="470" rx="420" ry="230"/><ellipse cx="760" cy="480" rx="460" ry="240" fill="#eef6ff"/><ellipse cx="480" cy="520" rx="520" ry="230" fill="#f8fbff"/></g>`;
SCENERY.frost = `<defs><linearGradient id="skyF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f9fe8"/><stop offset=".6" stop-color="#bfe0ff"/><stop offset="1" stop-color="#f4f8ff"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyF)"/>
    <g fill="#9fb8dc"><path d="M40 330L220 90 400 330z"/><path d="M330 330L520 60 720 330z"/><path d="M640 330L830 110 1000 330z"/></g>
    <g fill="#ffffff"><path d="M175 150L220 90 265 150 245 140 220 160 195 140z"/><path d="M470 130L520 60 570 130 548 118 520 140 492 118z"/><path d="M790 160L830 110 870 160 852 150 830 168 808 150z"/></g>
    <g fill="#3f7a6a"><path d="M120 340l20-50 20 50z"/><path d="M880 330l18-46 18 46z"/><path d="M620 350l16-40 16 40z"/></g>
    <g fill="#ffffff" opacity=".9"><circle cx="90" cy="60" r="3"/><circle cx="300" cy="40" r="2.5"/><circle cx="420" cy="170" r="3"/><circle cx="660" cy="50" r="2.5"/><circle cx="940" cy="80" r="3"/><circle cx="760" cy="200" r="2"/></g>
    <g fill="#ffffff"><ellipse cx="200" cy="470" rx="420" ry="230"/><ellipse cx="760" cy="480" rx="460" ry="240" fill="#eef6ff"/><ellipse cx="480" cy="520" rx="520" ry="230" fill="#f8fbff"/></g>`;
SCENERY.lagoon = `<defs><linearGradient id="skyL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fa8ff"/><stop offset=".55" stop-color="#9fe0ff"/><stop offset="1" stop-color="#fff4e0"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyL)"/>
    <rect y="150" width="1000" height="80" fill="#3fc8e0"/><path d="M0 150h1000" stroke="#ffffff" stroke-width="3" opacity=".7"/>
    <circle cx="860" cy="70" r="34" fill="#fff0a0"/>
    <g fill="#ffffff" opacity=".8"><circle cx="240" cy="130" r="6"/><circle cx="252" cy="110" r="4"/><circle cx="246" cy="92" r="3"/><circle cx="640" cy="135" r="5"/><circle cx="648" cy="116" r="3.5"/></g>
    <g stroke="#a0704a" stroke-width="7" fill="none" stroke-linecap="round"><path d="M110 330q10-70 30-110"/><path d="M900 330q-8-60-26-100"/></g>
    <g fill="#3faa5a"><path d="M140 220q-40-10-60 14q30-6 60-14z"/><path d="M140 220q40-14 64 6q-34-4-64-6z"/><path d="M140 220q-10-34 10-50q-4 26-10 50z"/><path d="M874 230q-40-10-60 14q30-6 60-14z"/><path d="M874 230q40-14 64 6q-34-4-64-6z"/></g>
    <g fill="#ffe8b8"><ellipse cx="200" cy="470" rx="420" ry="230"/><ellipse cx="760" cy="480" rx="460" ry="240" fill="#ffdca0"/><ellipse cx="480" cy="520" rx="520" ry="230" fill="#fff0cc"/></g>`;
SCENERY.tinker = `<defs><linearGradient id="skyT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ab8ff"/><stop offset=".6" stop-color="#bfe4ff"/><stop offset="1" stop-color="#fff0d8"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyT)"/>
    <g fill="none" stroke="#c9a050" stroke-width="10"><circle cx="160" cy="130" r="56"/><circle cx="820" cy="110" r="70"/><circle cx="520" cy="80" r="34"/></g>
    <g stroke="#c9a050" stroke-width="8"><path d="M104 130h112M160 74v112M750 110h140M820 40v140M486 80h68M520 46v68"/></g>
    <g fill="#c9a050"><circle cx="160" cy="130" r="12"/><circle cx="820" cy="110" r="14"/><circle cx="520" cy="80" r="8"/></g>
    <g fill="#ff7aa2"><circle cx="300" cy="300" r="7"/><circle cx="680" cy="310" r="7"/></g><g fill="#ffd04a"><circle cx="340" cy="320" r="6"/><circle cx="640" cy="290" r="6"/></g>
    <g fill="#8fd88a"><ellipse cx="200" cy="470" rx="420" ry="230"/><ellipse cx="760" cy="480" rx="460" ry="240" fill="#7fcf7a"/><ellipse cx="480" cy="520" rx="520" ry="230" fill="#9fe09a"/></g>`;
SCENERY.moon = `<defs><linearGradient id="skyM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141440"/><stop offset=".6" stop-color="#3a3a80"/><stop offset="1" stop-color="#9a8fd0"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyM)"/>
    <circle cx="820" cy="80" r="46" fill="#e8e4d0" opacity=".85"/><circle cx="820" cy="80" r="64" fill="#c8c0ff" opacity=".15"/>
    <g fill="#fff8e0"><circle cx="80" cy="50" r="2.5"/><circle cx="160" cy="110" r="2"/><circle cx="260" cy="40" r="3"/><circle cx="380" cy="90" r="2"/><circle cx="470" cy="30" r="2.5"/><circle cx="560" cy="120" r="2"/><circle cx="640" cy="60" r="3"/><circle cx="700" cy="150" r="2"/><circle cx="930" cy="170" r="2.5"/><circle cx="330" cy="170" r="2"/></g>
    <g><rect x="560" y="200" width="90" height="70" fill="#6a6a9a"/><path d="M552 200a53 53 0 0 1 106 0z" fill="#d8dcf0"/><rect x="616" y="150" width="14" height="60" fill="#c9a050" transform="rotate(35 623 180)"/></g>
    <g fill="#2a3a5a"><ellipse cx="200" cy="470" rx="420" ry="230"/><ellipse cx="760" cy="480" rx="460" ry="240" fill="#34466a"/><ellipse cx="480" cy="520" rx="520" ry="230" fill="#2f405f"/></g>`;
SCENERY.marsh = `<defs><linearGradient id="skyMa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3a70"/><stop offset=".6" stop-color="#8a6aa0"/><stop offset="1" stop-color="#ffb98a"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyMa)"/>
    <circle cx="180" cy="90" r="34" fill="#fff2c8" opacity=".7"/>
    <g fill="#fff27a"><circle cx="300" cy="200" r="3"/><circle cx="420" cy="160" r="2.5"/><circle cx="520" cy="230" r="3"/><circle cx="640" cy="180" r="2.5"/><circle cx="760" cy="220" r="3"/><circle cx="860" cy="150" r="2.5"/></g>
    <g fill="#3f6a4a"><ellipse cx="120" cy="250" rx="70" ry="60"/><ellipse cx="880" cy="240" rx="80" ry="70"/><rect x="114" y="250" width="12" height="80" fill="#4a3a2a"/><rect x="874" y="240" width="12" height="90" fill="#4a3a2a"/></g>
    <g fill="#3a6a5a"><ellipse cx="500" cy="440" rx="560" ry="150"/></g><g fill="#4a8a6a" opacity=".7"><ellipse cx="500" cy="380" rx="420" ry="40"/></g>
    <g fill="#5fbf4a"><ellipse cx="300" cy="380" rx="30" ry="9"/><ellipse cx="460" cy="372" rx="26" ry="8"/><ellipse cx="640" cy="384" rx="32" ry="9"/></g>`;
SCENERY.desert = `<defs><linearGradient id="skyD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a5aa0"/><stop offset=".55" stop-color="#f0a080"/><stop offset="1" stop-color="#ffe0a0"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyD)"/>
    <circle cx="800" cy="70" r="30" fill="#f4f0e0" opacity=".8"/>
    <g fill="#fff8e0"><circle cx="120" cy="40" r="2"/><circle cx="260" cy="70" r="2.5"/><circle cx="420" cy="30" r="2"/><circle cx="600" cy="60" r="2"/><circle cx="920" cy="40" r="2.5"/></g>
    <g fill="#e8b880"><ellipse cx="180" cy="420" rx="360" ry="170"/><ellipse cx="760" cy="430" rx="420" ry="190" fill="#f0cc90"/><ellipse cx="480" cy="470" rx="520" ry="170" fill="#e8c080"/></g>
    <g fill="#4f9f4a"><rect x="140" y="200" width="16" height="70" rx="8"/><rect x="124" y="222" width="12" height="30" rx="6"/><rect x="858" y="210" width="16" height="60" rx="8"/><rect x="874" y="226" width="12" height="26" rx="6"/></g>`;
SCENERY.ember = `<defs><linearGradient id="skyE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2a4a"/><stop offset=".55" stop-color="#c85a4a"/><stop offset="1" stop-color="#ffb06a"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyE)"/>
    <path d="M380 300 L520 110 L560 110 L700 300 Z" fill="#4a2a2a"/><ellipse cx="540" cy="112" rx="24" ry="6" fill="#ff8a3a"/>
    <g fill="#e8d8d0" opacity=".6"><circle cx="545" cy="80" r="22"/><circle cx="565" cy="50" r="26"/><circle cx="590" cy="20" r="28"/></g>
    <g fill="#5a3a30"><ellipse cx="160" cy="440" rx="380" ry="180"/><ellipse cx="820" cy="450" rx="420" ry="190" fill="#6a4035"/><ellipse cx="480" cy="490" rx="520" ry="170" fill="#5a3530"/></g>
    <g fill="#ffffff" opacity=".7"><ellipse cx="260" cy="300" rx="10" ry="30"/><ellipse cx="760" cy="290" rx="10" ry="34"/></g>`;
SCENERY.manor = `<defs><linearGradient id="skyMn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1440"/><stop offset=".6" stop-color="#4a3a80"/><stop offset="1" stop-color="#a890d0"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyMn)"/>
    <circle cx="160" cy="80" r="36" fill="#f0ecd8" opacity=".85"/>
    <g fill="#2a2440"><rect x="420" y="150" width="200" height="110"/><path d="M400 150 L520 80 L640 150 Z"/><rect x="620" y="90" width="26" height="170"/><path d="M612 92 L633 40 L654 92 Z"/></g>
    <g fill="#ffd88a"><rect x="440" y="175" width="18" height="24"/><rect x="480" y="175" width="18" height="24"/><rect x="560" y="175" width="18" height="24"/><rect x="520" y="215" width="18" height="24"/><rect x="626" y="120" width="12" height="18"/></g>
    <g fill="#3a3460"><ellipse cx="180" cy="460" rx="400" ry="190"/><ellipse cx="800" cy="470" rx="420" ry="190" fill="#433c6a"/></g>
    <g fill="#f4f0ff" opacity=".8"><path d="M300 200 q14 -30 28 0 v18 l-7 -6 l-7 6 l-7 -6 l-7 6 z"/><path d="M760 230 q12 -26 24 0 v16 l-6 -5 l-6 5 l-6 -5 l-6 5 z"/></g>`;
SCENERY.lake = `<defs><linearGradient id="skyLk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3a7a"/><stop offset=".55" stop-color="#7a9ad0"/><stop offset="1" stop-color="#e0e8ff"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyLk)"/>
    <circle cx="780" cy="80" r="40" fill="#f4f0dc"/>
    <rect x="0" y="230" width="1000" height="190" fill="#8ab0e8"/>
    <ellipse cx="780" cy="300" rx="22" ry="60" fill="#fff8e0" opacity=".35"/>
    <g stroke="#f0f0f0" stroke-width="7"><line x1="90" y1="380" x2="95" y2="200"/><line x1="150" y1="390" x2="146" y2="220"/><line x1="880" y1="390" x2="885" y2="210"/></g>
    <g fill="#9fcfb0"><ellipse cx="95" cy="200" rx="34" ry="44"/><ellipse cx="146" cy="220" rx="30" ry="40"/><ellipse cx="885" cy="210" rx="34" ry="44"/></g>
    <g fill="#4a7a7a"><ellipse cx="200" cy="470" rx="420" ry="170"/><ellipse cx="820" cy="480" rx="400" ry="170" fill="#558a85"/></g>`;
SCENERY.dream = `<defs><linearGradient id="skyDr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a5ac8"/><stop offset=".6" stop-color="#d8a8e8"/><stop offset="1" stop-color="#ffe0f0"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyDr)"/>
    <g fill="#fff8c0"><circle cx="120" cy="60" r="3"/><circle cx="300" cy="40" r="2.5"/><circle cx="520" cy="70" r="3"/><circle cx="700" cy="35" r="2.5"/><circle cx="880" cy="80" r="3"/><circle cx="420" cy="110" r="2"/></g>
    <path d="M820 90 a34 34 0 1 1 -10 -50 a26 26 0 1 0 10 50 z" fill="#fff4c0"/>
    <g fill="#ffffff" opacity=".9"><ellipse cx="200" cy="150" rx="90" ry="26"/><ellipse cx="250" cy="135" rx="50" ry="26"/><ellipse cx="640" cy="170" rx="100" ry="28"/><ellipse cx="690" cy="152" rx="55" ry="28"/></g>
    <g fill="#fff0fa"><ellipse cx="180" cy="470" rx="420" ry="190"/><ellipse cx="820" cy="480" rx="420" ry="190" fill="#f0e0ff"/></g>`;
SCENERY.toybox = `<defs><linearGradient id="skyTb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ab0ff"/><stop offset=".6" stop-color="#ffd8a8"/><stop offset="1" stop-color="#fff4d8"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyTb)"/>
    <g><rect x="760" y="40" width="70" height="60" fill="#ff6a6a"/><rect x="765" y="100" width="60" height="60" fill="#ffd04a"/><rect x="770" y="160" width="50" height="60" fill="#4ab0ff"/><rect x="775" y="220" width="40" height="60" fill="#6ad86a"/></g>
    <g><rect x="80" y="200" width="70" height="70" fill="#c88aff"/><rect x="150" y="215" width="55" height="55" fill="#ff6a6a"/><rect x="105" y="145" width="55" height="55" fill="#ffd04a"/></g>
    <circle cx="520" cy="230" r="40" fill="#4ab0ff"/><path d="M480 230 a40 40 0 0 1 80 0" fill="#ffffff" opacity=".8"/>
    <g fill="#ffd8a0"><ellipse cx="180" cy="470" rx="420" ry="180"/><ellipse cx="820" cy="480" rx="420" ry="180" fill="#ffe0b8"/></g>`;
SCENERY.starlight = `<defs><linearGradient id="skySl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e0e3a"/><stop offset=".6" stop-color="#3a3a8a"/><stop offset="1" stop-color="#9a8ae0"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skySl)"/>
    <g fill="#fff8c0"><circle cx="90" cy="50" r="2.5"/><circle cx="260" cy="90" r="2"/><circle cx="430" cy="40" r="3"/><circle cx="610" cy="110" r="2"/><circle cx="900" cy="60" r="2.5"/><circle cx="350" cy="150" r="2"/></g>
    <circle cx="300" cy="110" r="46" fill="#ff9fd0"/><ellipse cx="300" cy="110" rx="80" ry="14" fill="none" stroke="#ffe0f4" stroke-width="6" opacity=".8"/>
    <circle cx="760" cy="90" r="24" fill="#9fe8d8"/>
    <g fill="#fff27a"><path d="M560 200 l6 14 15 1 -12 9 4 15 -13 -8 -13 8 4 -15 -12 -9 15 -1z"/><path d="M660 170 l4 9 10 1 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -1z"/></g>
    <g fill="#3a4a8a"><ellipse cx="180" cy="470" rx="420" ry="190"/><ellipse cx="820" cy="480" rx="420" ry="190" fill="#44559a"/></g>`;
SCENERY.storm = `<defs><radialGradient id="skySt" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#e8e0ff"/><stop offset=".25" stop-color="#8a86b8"/><stop offset="1" stop-color="#2a2a50"/></radialGradient></defs>
    <rect width="1000" height="420" fill="url(#skySt)"/>
    <g fill="none" stroke-width="22" opacity=".55"><ellipse cx="500" cy="126" rx="170" ry="60" stroke="#6a6890"/><ellipse cx="500" cy="126" rx="300" ry="105" stroke="#55537a"/><ellipse cx="500" cy="126" rx="440" ry="150" stroke="#4a4870"/></g>
    <g fill="#ffe04a"><path d="M180 60 l22 0 -12 30 16 0 -34 50 10 -36 -14 0z"/><path d="M820 80 l18 0 -10 24 13 0 -28 40 8 -29 -11 0z"/></g>
    <g fill="#3a3a58"><ellipse cx="180" cy="470" rx="420" ry="190"/><ellipse cx="820" cy="480" rx="420" ry="190" fill="#454566"/></g>`;
SCENERY.heart = `<defs><linearGradient id="skyHt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9fcf"/><stop offset=".55" stop-color="#ffc8b0"/><stop offset="1" stop-color="#fff0c0"/></linearGradient></defs>
    <rect width="1000" height="420" fill="url(#skyHt)"/>
    <circle cx="500" cy="300" r="90" fill="#fff6c8"/>
    <g fill="none" stroke-width="16" opacity=".75"><path d="M120 330 A380 290 0 0 1 880 330" stroke="#ff5c8a"/><path d="M136 330 A364 274 0 0 1 864 330" stroke="#ffd93d"/><path d="M152 330 A348 258 0 0 1 848 330" stroke="#6bdc6b"/><path d="M168 330 A332 242 0 0 1 832 330" stroke="#4fc3f7"/><path d="M184 330 A316 226 0 0 1 816 330" stroke="#9b7bff"/></g>
    <g fill="#ffffff"><ellipse cx="150" cy="90" rx="60" ry="20"/><ellipse cx="190" cy="80" rx="40" ry="22"/><ellipse cx="820" cy="120" rx="60" ry="20"/><ellipse cx="860" cy="110" rx="40" ry="22"/></g>
    <g fill="#ffffff"><rect x="470" y="190" width="60" height="70"/><rect x="455" y="170" width="20" height="90"/><rect x="525" y="170" width="20" height="90"/><path d="M455 170 l10 -22 10 22z M525 170 l10 -22 10 22z M470 190 l30 -40 30 40z" fill="#ff9fd0"/></g>
    <g fill="#b8e8a0"><ellipse cx="180" cy="470" rx="420" ry="190"/><ellipse cx="820" cy="480" rx="420" ry="190" fill="#c8f0b0"/></g>`;
const DARK_MAP = { cave: true, woods: true, moon: true, manor: true, starlight: true, storm: true };

export function initLevelSelect(h) {
  const box = document.getElementById('levels');
  const done = document.getElementById('done');
  const svg = box.querySelector('svg.map');
  let mode = 'adventure', wi = 0, here = null, busy = false;

  const draw = () => {
    const w = WORLDS[wi];
    box.querySelector('.wname').textContent = `World ${w.n} · ${w.name}`;
    box.querySelector('.sub').textContent = (mode === 'math' ? 'Rainbow Gates' : 'Adventure') + (w.ability ? ` · new: ${w.ability}` : '') + (w.n >= 16 ? ` · friendship stars ${WORLDS.filter(x => x.star && x.levels.some(l => l.boss && progress[l.id]?.done)).length} of 4` : w.n >= 11 ? ` · moonbeams ${WORLDS.filter(x => x.moonbeam && x.levels.some(l => l.boss && progress[l.id]?.done)).length} of 5` : w.n >= 6 ? ` · friends found ${WORLDS.filter(x => x.friend && x.levels.some(l => l.boss && progress[l.id]?.done)).length} of 5` : ` · rainbow pieces ${Math.min(4, rainbowPieces())} of 4`);
    box.querySelector('.prev').disabled = wi === 0;
    box.querySelector('.next').disabled = wi === WORLDS.length - 1;
    const nodes = [...(w.practice ? [w.practice] : []), ...w.levels];
    const pts = nodes.map(l => l.node);
    let path = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], mx = (ax + bx) / 2;
      path += ` C${mx} ${ay} ${mx} ${by} ${bx} ${by}`;
    }
    let html = SCENERY[w.theme] + `<path d="${path}" fill="none" stroke="#fff6d8" stroke-width="16" stroke-linecap="round" opacity=".9"/>
      <path d="${path}" fill="none" stroke="#e8b86b" stroke-width="4" stroke-dasharray="2 14" stroke-linecap="round"/>`;
    const locked = !worldUnlocked(w, h.settings) && !w.practice;
    nodes.forEach((l, i) => {
      const open = unlocked(l.id, h.settings), p = progress[l.id];
      const [x, y] = l.node, num = l === w.practice ? '★' : l.boss ? '♛' : `${w.n}-${w.levels.indexOf(l) + 1}`;
      const fill = !open ? '#b8b0c8' : p?.done ? '#7fd36a' : l.boss ? '#ffd54a' : l.beat ? '#ff9fd6' : l.sky ? '#9fdcff' : '#ffffff';
      html += `<g class="node${open ? '' : ' locked'}" data-i="${i}" transform="translate(${x} ${y})">
        <circle r="${l.boss ? 34 : 30}" fill="${fill}" stroke="#7a4fb3" stroke-width="5"/>
        <text y="9" text-anchor="middle" font-size="${num.length > 2 ? 22 : 26}" font-weight="900" fill="#4a2f73">${open ? num : '🔒'}</text>
        <text y="-40" text-anchor="middle" font-size="17" font-weight="900" fill="${DARK_MAP[w.theme] ? '#f3ecff' : '#3d2763'}" stroke="${DARK_MAP[w.theme] ? '#1d1538' : '#ffffff'}" stroke-width="4" paint-order="stroke">${l.name}</text>
        ${l === w.practice ? '' : [0, 1, 2].map(k => `<circle cx="${-22 + k * 15}" cy="44" r="6" fill="${p?.apples?.[k] ? '#ffcc33' : 'rgba(255,255,255,.45)'}" stroke="#7a4fb3" stroke-width="1.5"/>`).join('') +
          `<circle cx="26" cy="44" r="6" fill="${p?.moon ? '#c9d6ff' : 'rgba(255,255,255,.3)'}" stroke="#7a4fb3" stroke-width="1.5"/>`}
      </g>`;
    });
    // Sparklemane stands on the last level played in this world, or the first open one
    const at = nodes.find(l => l.id === here) || [...nodes].reverse().find(l => unlocked(l.id, h.settings) && l !== w.practice) || nodes[0];
    // (to the right of the stop, so the level names stay readable)
    html += `<g class="me" style="transform: translate(${at.node[0] + 50}px, ${at.node[1] + 22}px)"><image href="icons/icon-192.png" x="-22" y="-44" width="44" height="44" clip-path="inset(0 round 12px)"/></g>`;
    if (w.more) html += `<text x="${Math.min(940, w.levels.at(-1).node[0] + 130)}" y="330" text-anchor="middle" font-size="16" font-weight="900" fill="#7a4fb3" stroke="#ffffff" stroke-width="4" paint-order="stroke">${w.more.replace(' are on the way', '')}</text>
      <text x="${Math.min(940, w.levels.at(-1).node[0] + 130)}" y="352" text-anchor="middle" font-size="16" font-weight="900" fill="#7a4fb3" stroke="#ffffff" stroke-width="4" paint-order="stroke">are on the way!</text>`;
    if (locked) html += `<rect width="1000" height="420" fill="rgba(20,10,40,.45)"/><text x="500" y="215" text-anchor="middle" font-size="34" font-weight="900" fill="#fff">Finish World ${w.n - 1} to open</text>`;
    svg.innerHTML = html;
    svg.querySelectorAll('.node').forEach(g => {
      g.onclick = () => {
        if (busy || g.classList.contains('locked') || locked) return;
        const l = nodes[+g.dataset.i];
        h.click(); busy = true;
        const me = svg.querySelector('.me');
        me.style.transform = `translate(${l.node[0] + 50}px, ${l.node[1] + 22}px)`;
        setTimeout(() => { busy = false; here = l.id; box.hidden = true; h.start(mode, l.id); }, 550);
      };
    });
  };

  const show = (m) => {
    if (m) mode = m;
    if (here) wi = WORLDS.indexOf(worldOf(here));
    draw();
    box.hidden = false;
  };
  box.querySelector('.back').onclick = () => { h.click(); box.hidden = true; document.getElementById('title').hidden = false; };
  box.querySelector('.prev').onclick = () => { if (wi > 0) { h.click(); wi--; draw(); } };
  box.querySelector('.next').onclick = () => { if (wi < WORLDS.length - 1) { h.click(); wi++; draw(); } };

  // run: { id, gems, apples[], moon }
  const complete = (run) => {
    here = run.id;
    const nxt = nextLevel(run.id);
    done.querySelector('.stats').innerHTML =
      `<div class="pill big-pill"><span class="gem"></span>${run.gems}</div>` +
      `<div class="pill big-pill">${apples(run.apples)}</div>` +
      `<div class="pill big-pill"><i class="mn${run.moon ? ' on' : ''}"></i>${run.moon ? 'Moon shard!' : ''}</div>`;
    const nb = done.querySelector('.next');
    nb.hidden = !nxt || run.id === 'sandbox';
    nb.onclick = () => { h.click(); done.hidden = true; here = nxt.id; h.start(mode, nxt.id); };
    done.querySelector('.replay').onclick = () => { h.click(); done.hidden = true; h.start(mode, run.id); };
    done.querySelector('.levels').onclick = () => { h.click(); done.hidden = true; h.toTitle(); show(); };
    done.hidden = false;
  };

  return { show, complete, setHere: (id) => { here = id; } };
}
