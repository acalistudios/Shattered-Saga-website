// Crawlable content pages, built from the game's own data at build time
// (vite.config.js sitePagesPlugin). The game itself is a single-page app, so
// without these a crawler (and AdSense review) sees an empty shell (Hans,
// 2026-11-26: AdSense rejected the site for "screens without publisher
// content" and "low value content"). Because every page comes from the data,
// the pages grow with each release. Pure: returns strings, writes nothing.
import { ADVENTURES_LIST } from '../data/adventures';
import { WORLD_REGIONS, MAP_NODES } from '../data/cartography';
import { PEOPLES, PEOPLE_HUBS } from '../data/peoples';
import { TAVERNS } from '../data/downtimeMerchants';
import { ADVENTURE_ECONOMY_METADATA } from '../data/adventureEconomy';
import { COMPANIONS } from '../data/companions';
import { KEYSTONE_SHARDS } from '../data/keystoneShards';
import { merchantPortraitPath } from '../utils/artMoments';
import manifest from '../data/artManifest.json';

export const SITE_ORIGIN = 'https://shatteredsaga.com';
const PAINTED = new Set(manifest);

export const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const firstSentence = (s) => {
  const t = String(s || '').trim();
  const m = t.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : t).trim();
};

const regionName = (adventureId) => {
  const id = MAP_NODES[adventureId]?.region;
  return WORLD_REGIONS.find(r => r.id === id)?.name.replace(/^Region \d+: /, '') || '';
};

const roomImage = (adv) => {
  const img = adv.settingImages?.[adv.settings?.[0]];
  return typeof img === 'string' && img.startsWith('/images/') ? img : null;
};

const NAV = [
  ['/', 'Home'],
  ['/adventures/', 'Adventures'],
  ['/world/', 'World'],
  ['/peoples/', 'Peoples'],
  ['/companions/', 'Companions'],
  ['/rules/', 'Game manual'],
  ['/about/', 'About'],
];

const STYLE = `
:root{--bg:#020617;--panel:#0b1329;--gold:#f59e0b;--text:#e2e8f0;--muted:#94a3b8;--line:rgba(245,158,11,.2)}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font-family:'Outfit',system-ui,sans-serif;line-height:1.65}
a{color:var(--gold)}
header,main,footer{max-width:960px;margin:0 auto;padding:0 16px}
header{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center;padding-top:20px;padding-bottom:12px;border-bottom:1px solid var(--line)}
header .brand{font-family:'Cinzel',serif;font-weight:800;font-size:1.25rem;color:var(--gold);text-decoration:none;margin-right:auto}
header nav a{color:var(--text);text-decoration:none;margin-right:14px}
.play{display:inline-block;background:var(--gold);color:#111;font-weight:700;padding:8px 16px;border-radius:6px;text-decoration:none}
h1,h2,h3{font-family:'Cinzel',serif;color:#fcd34d;line-height:1.25}
h1{font-size:2rem;margin:28px 0 8px}
h2{margin-top:32px}
.lede{color:var(--muted);font-size:1.1rem}
img.hero{width:100%;height:auto;border-radius:8px;border:1px solid var(--line);margin:12px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
.card{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:14px}
.card img{width:100%;height:auto;border-radius:6px}
.card h3{margin:8px 0 4px;font-size:1.05rem}
.meta{color:var(--muted);font-size:.9rem}
.people{display:flex;gap:12px;align-items:flex-start}
.people img{width:160px;flex:0 0 160px;height:auto;border-radius:6px}
footer{margin-top:48px;padding-top:16px;padding-bottom:32px;border-top:1px solid var(--line);color:var(--muted);font-size:.9rem}
@media (max-width:600px){.people{flex-direction:column}.people img{width:100%;flex:none}}
`;

/** A complete standalone HTML page in the site's look. */
export function renderPage({ path, title, description, body, image, robots, adsenseClient }) {
  const url = SITE_ORIGIN + path;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${adsenseClient ? `<meta name="google-adsense-account" content="${esc(adsenseClient)}">\n` : ''}${robots ? `<meta name="robots" content="${esc(robots)}">\n` : `<link rel="canonical" href="${url}">\n`}<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${image ? `<meta property="og:image" content="${SITE_ORIGIN}${image}">\n` : ''}<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;800&family=Outfit:wght@300;400;500;700&display=swap" rel="stylesheet">
<style>${STYLE}</style>
</head>
<body>
${siteHeader()}
<main>
${body}
</main>
${siteFooter()}
</body>
</html>
`;
}

function siteHeader() {
  return `<header><a class="brand" href="/">Shattered Saga</a><nav>${NAV.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</nav><a class="play" href="/">Play free</a></header>`;
}

function siteFooter() {
  return `<footer>Shattered Saga is a dark fantasy role-playing game by ACALI Studios in which an AI Game Master narrates your story while a deterministic tabletop rules engine decides every roll, wound and reward. <a href="/about/">About</a> · <a href="/contact/">Contact</a> · <a href="/privacy.html">Privacy</a> · <a href="/terms.html">Terms</a></footer>`;
}

function adventureCard(adv) {
  const img = roomImage(adv);
  return `<div class="card">${img ? `<a href="/adventures/${adv.id}/"><img src="${img}" alt="${esc(adv.name)}" loading="lazy" width="640" height="360"></a>` : ''}
<h3><a href="/adventures/${adv.id}/">${esc(adv.name)}</a></h3>
<div class="meta">${esc(regionName(adv.id))}${adv.element ? ` · ${esc(adv.element)} element` : ''}</div>
<p>${esc(adv.desc)}</p></div>`;
}

const playable = () => ADVENTURES_LIST.filter(a => a.settings?.length && !a.isPatrol && !a.isArena);

/** The landing page's text, placed inside #root so crawlers see it; the game replaces it on load. */
export function homeContent() {
  const advs = playable();
  return `<div style="max-width:960px;margin:0 auto;padding:24px 16px;font-family:'Outfit',sans-serif;color:#e2e8f0">
<p id="boot-status" role="status" style="color:#fcd34d;font-weight:700">Loading the game…</p>
<h1 style="font-family:'Cinzel',serif;color:#fcd34d">Shattered Saga: a dark fantasy RPG with an AI Game Master</h1>
<p>Shattered Saga is a text role-playing game set in a world broken by the Shattering. You create a character, choose an elemental affinity, and play through hand-written adventures while an AI Game Master narrates every scene. The game's own rules engine rolls the dice and tracks health, fatigue, gear, wounds and rewards, so the story stays fair.</p>
<h2 style="font-family:'Cinzel',serif;color:#fcd34d">What you will find</h2>
<ul>
<li>${advs.length} adventures across four regions, from the haunted keep of Ashveil to the floating isles of the Astral Reach.</li>
<li>Peoples with their own homes and grudges: goblin clans, dwarf forge holds, elves and their restless dead, tide-folk and sky-folk.</li>
<li>Real consequences: companions who remember you, merchants who raise or lower prices, peoples who welcome or hunt you depending on what you did.</li>
<li>A full game manual covering combat, magic, armour, death and resurrection.</li>
</ul>
<p><a href="/adventures/" style="color:#f59e0b">Browse the adventures</a> · <a href="/world/" style="color:#f59e0b">Explore the world</a> · <a href="/peoples/" style="color:#f59e0b">Meet the peoples</a> · <a href="/companions/" style="color:#f59e0b">Companions</a> · <a href="/rules/" style="color:#f59e0b">Read the game manual</a> · <a href="/about/" style="color:#f59e0b">About</a> · <a href="/contact/" style="color:#f59e0b">Contact</a></p>
</div>`;
}

export function adventuresIndexPage() {
  const advs = playable();
  const byRegion = WORLD_REGIONS.map(r => ({ r, list: advs.filter(a => MAP_NODES[a.id]?.region === r.id) })).filter(g => g.list.length);
  const body = `<h1>Adventures</h1>
<p class="lede">Every adventure in Shattered Saga is hand-written: its places, people, secrets and endings are fixed, and the AI Game Master brings them to life. These are the ${advs.length} adventures in the game today.</p>
${byRegion.map(({ r, list }) => `<h2>${esc(r.name.replace(/^Region \d+: /, ''))}</h2><p class="meta">${esc(r.desc)}</p><div class="grid">${list.map(adventureCard).join('\n')}</div>`).join('\n')}`;
  return { path: '/adventures/', title: 'Adventures — Shattered Saga', description: `The ${advs.length} hand-written adventures of Shattered Saga, a dark fantasy RPG with an AI Game Master.`, body };
}

export function adventurePage(adv) {
  const img = roomImage(adv);
  const people = (adv.npcs || []).map(n => {
    const id = n.portrait?.id;
    const src = id ? `/images/npcs/${adv.id}/${id}.webp` : null;
    const pic = src && PAINTED.has(src) ? `<img src="${src}" alt="${esc(n.name)}" loading="lazy" width="320" height="180">` : '';
    return `<div class="card people">${pic}<div><h3>${esc(n.name)}</h3><div class="meta">${esc(n.role)}</div><p>${esc(firstSentence(n.desc))}</p></div></div>`;
  });
  const merchants = ADVENTURE_ECONOMY_METADATA[adv.id]?.merchants || [];
  const tavern = TAVERNS[adv.id];
  const places = (adv.settings || [])
    .filter(room => !adv.secretRooms?.[room])
    .map(room => {
      const pic = adv.settingImages?.[room];
      return `<div class="card">${typeof pic === 'string' && pic.startsWith('/images/') ? `<img src="${pic}" alt="${esc(room)}" loading="lazy" width="640" height="360">` : ''}<h3>${esc(room)}</h3><p>${esc(adv.settingDescriptions?.[room] || '')}</p></div>`;
    });
  const body = `<h1>${esc(adv.name)}</h1>
<p class="meta">${esc(regionName(adv.id))}${adv.element ? ` · ${esc(adv.element)} element` : ''}</p>
${img ? `<img class="hero" src="${img}" alt="${esc(adv.name)}" width="1280" height="720">` : ''}
<p class="lede">${esc(adv.desc)}</p>
<h2>The story</h2>
<p>${esc(adv.backstory)}</p>
${adv.objectives?.length ? `<h2>What you must do</h2><ul>${adv.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}
<h2>Places</h2>
<div class="grid">${places.join('\n')}</div>
<h2>People you will meet</h2>
<div class="grid">${people.join('\n')}</div>
${merchants.length || tavern ? `<h2>Trade and rest</h2><ul>${merchants.map(m => `<li><strong>${esc(m.name)}</strong>, ${esc(m.role)} (${esc(m.location)})${m.notes ? `: ${esc(m.notes)}` : ''}</li>`).join('')}${tavern ? `<li><strong>${esc(tavern.name)}</strong>, kept by ${esc(tavern.keeper)}: ${esc(tavern.mealName)}.</li>` : ''}</ul>` : ''}
${Object.keys(adv.rewards || {}).length ? `<h2>How it can end</h2><p>This adventure has ${Object.keys(adv.rewards).length} different endings, each with its own rewards and consequences for the rest of your campaign.</p>` : ''}
<p><a class="play" href="/">Play ${esc(adv.name)} free</a></p>`;
  return { path: `/adventures/${adv.id}/`, title: `${adv.name} — Shattered Saga adventure`, description: firstSentence(adv.desc) || adv.name, body, image: img };
}

export function peoplesPage() {
  const sections = Object.entries(PEOPLES).map(([id, p]) => {
    const hub = PEOPLE_HUBS.find(h => h.id === p.hub);
    const keeper = hub && TAVERNS[hub.id];
    const merchants = hub ? (ADVENTURE_ECONOMY_METADATA[hub.id]?.merchants || []) : [];
    const faces = [...merchants.map(m => ({ name: m.name, role: m.role, src: merchantPortraitPath(hub.id, m.portrait) })),
      ...(keeper ? [{ name: keeper.keeper, role: `keeper of ${keeper.name}`, src: merchantPortraitPath(hub.id, keeper.portrait) }] : [])]
      .filter(f => PAINTED.has(f.src));
    return `<h2 id="${id}">${esc(p.name)}</h2>
<p class="meta">${esc(WORLD_REGIONS.find(r => r.id === p.region)?.name.replace(/^Region \d+: /, '') || '')}${hub ? ` · home: ${esc(hub.name)}` : ''}</p>
<p>${esc(p.summary)}</p>
<p>How they greet you on the road depends on what you have done: a friend may be welcomed into their home, a stranger is met with caution, and someone who wronged them is hunted.</p>
${faces.length ? `<div class="grid">${faces.map(f => `<div class="card"><img src="${f.src}" alt="${esc(f.name)}" loading="lazy" width="640" height="360"><h3>${esc(f.name)}</h3><div class="meta">${esc(f.role)}</div></div>`).join('')}</div>` : ''}`;
  });
  const body = `<h1>Peoples of the Shattered World</h1>
<p class="lede">Humans are not alone in the Shattered world. These peoples have their own homes, trades and long memories, and they treat you according to what you have done.</p>
${sections.join('\n')}`;
  return { path: '/peoples/', title: 'Peoples of the Shattered World — Shattered Saga', description: 'Goblins, dwarves, elves, tide-folk and sky-folk: the peoples of Shattered Saga and how they treat the player.', body };
}

/** The player's manual (GAME_RULES.md) as HTML: headings, lists, quotes and paragraphs. */
export function markdownToHtml(md) {
  const out = [];
  let list = false;
  const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
  for (const raw of String(md).split(/\r?\n/)) {
    const line = raw.trimEnd();
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    const li = line.match(/^\s*[-*]\s+(.*)$/);
    if (!li && list) { out.push('</ul>'); list = false; }
    if (h) out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
    else if (li) { if (!list) { out.push('<ul>'); list = true; } out.push(`<li>${inline(li[1])}</li>`); }
    else if (line.startsWith('>')) out.push(`<p class="meta">${inline(line.replace(/^>\s?/, ''))}</p>`);
    else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
  }
  if (list) out.push('</ul>');
  return out.join('\n');
}

export function rulesPage(rulesMarkdown) {
  const body = markdownToHtml(String(rulesMarkdown)
    .replace(/^> Generated from.*$/m, '')
    .replace(/^# .*$/m, '# The Shattered Saga game manual'));
  return { path: '/rules/', title: 'Game manual — Shattered Saga', description: 'The complete rules of Shattered Saga: checks, combat, magic, armour, gear, companions, death and resurrection.', body };
}

/** Custom 404 page: having dist/404.html disables Cloudflare Pages SPA fallback
 * so missing /assets/*.js chunks return HTTP 404 instead of 200 text/html. */
export function notFoundPage() {
  const body = `<h1>Page Not Found</h1>
<p class="lede">The path you followed leads beyond the charted realm.</p>
<p>If you arrived here from an older cached version of Shattered Saga, reload the home page to pick up the latest build.</p>
<p><a class="play" href="/">Return to Shattered Saga</a> &nbsp; <a href="/adventures/">Browse adventures</a></p>`;
  return renderPage({
    path: '/404.html',
    title: 'Page Not Found — Shattered Saga',
    description: 'The requested page or asset could not be found on Shattered Saga.',
    body,
    robots: 'noindex',
  });
}

export function worldPage() {
  const regionCards = WORLD_REGIONS.map(r => {
    const advs = playable().filter(a => MAP_NODES[a.id]?.region === r.id);
    return `<div class="card"><h3>${esc(r.name)}</h3><p>${esc(r.desc)}</p><p class="meta">Adventures (${advs.length}): ${advs.map(a => `<a href="/adventures/${a.id}/">${esc(a.name)}</a>`).join(', ')}</p></div>`;
  });
  const shardList = Object.values(KEYSTONE_SHARDS || {});
  const shardCards = shardList.map(s => `<div class="card"><h3>${esc(s.name)}</h3><div class="meta">${esc(s.element || '')} affinity · ${esc(s.resonanceName || 'Keystone Resonance')}</div><p>${esc(s.lore || s.description || s.summary || '')}</p></div>`);
  const body = `<h1>The Shattered World &amp; The Fivefold Font</h1>
<p class="lede">Long before the current kingdoms settled their borders, the Shattering cracked the continent into four distinct elemental territories and scattered five Keystone Shards across forgotten keeps, mines, sunken spires, and frozen crypts.</p>
<h2>The Four Regions</h2>
<p>Every campaign begins in the temperate borderlands of Region 1, where haunted keeps, debtor mines, and bandit roads test new adventurers. As your hero restores Keystone Shards at the Fivefold Font, earns regional charters, and prepares survival elixirs, transit routes open into volcanic calderas, submerged elven libraries, glacial caverns, and the floating islands of the Astral Reach.</p>
<div class="grid">${regionCards.join('\n')}</div>
<h2>The Five Keystone Shards</h2>
<p>Restoring a Keystone Shard at the Fivefold Font awakens a permanent resonance that shapes your character's survival, combat endurance, and arcane or divine mastery across the rest of the campaign. Each shard reflects one of the five primal elements: Fire, Earth, Water, Air, and Aether.</p>
<div class="grid">${shardCards.join('\n')}</div>
<h2>Living World Consequences</h2>
<p>The Shattered World remembers how you travel through it. Merchants adjust their prices based on supply saturation and your local standing; towns offer safe houses, pack animals, and master trainers; and road patrols between adventures reflect whether you aided or wronged the region's peoples.</p>
<p><a class="play" href="/">Begin your campaign free</a> &nbsp; <a href="/adventures/">Explore all 18 adventures</a></p>`;
  return { path: '/world/', title: 'World & Regions — Shattered Saga', description: 'Explore the four regions of the Shattered World, the Fivefold Font, and the five elemental Keystone Shards of Shattered Saga.', body };
}

export function companionsPage() {
  const list = Object.values(COMPANIONS || {});
  const cards = list.map(c => `<div class="card"><h3>${esc(c.name)}</h3><div class="meta">${esc(c.role || 'Companion')} · Specialty: ${esc((c.specialtySkills || []).join(', ').replace(/_/g, ' '))}</div><p>${esc(c.description || c.bio || '')}</p>${c.partingBoon?.partingTitle ? `<p class="meta"><strong>Parting Boon:</strong> ${esc(c.partingBoon.partingTitle)} — ${esc(c.partingBoon.rewardItem || '')}</p>` : ''}</div>`);
  const body = `<h1>Companions &amp; Allies of Shattered Saga</h1>
<p class="lede">You do not have to walk the Shattered World alone. Across key adventures, you can meet, earn the trust of, and recruit loyal companions who scout ahead, assist on crucial skill checks, share campfire duties, and leave behind lasting parting gifts.</p>
<h2>How Companions Work</h2>
<p>Unlike passive flavor text, companions in Shattered Saga are mechanically integrated into the rules engine. Whenever you attempt a skill check that matches your active companion's specialty, they automatically add a bonus die to your roll. You can also ask your companion for tactical observations mid-scene, carry extra pack weight together, and assign them a campfire duty during 8-hour rests to forage rations, reinforce your armor, or tend your wounds.</p>
<p>Companions also shape how factions react to you on the road and inside dungeons. Traveling alongside a trusted goblin scout changes how goblin patrols treat you, while marching with a liberated miner opens doors among the oppressed laborers of the Saltblood ridge.</p>
<h2>Recruitable Companions</h2>
<div class="grid">${cards.join('\n')}</div>
<p><a class="play" href="/">Meet them in-game</a> &nbsp; <a href="/peoples/">Read about the world's peoples</a></p>`;
  return { path: '/companions/', title: 'Companions & Allies — Shattered Saga', description: 'Meet the recruitable companions of Shattered Saga, their specialties, campfire duties, and lasting parting boons.', body };
}

export function aboutPage() {
  const advCount = playable().length;
  const body = `<h1>About Shattered Saga &amp; ACALI Studios</h1>
<p class="lede">Shattered Saga is an independent dark fantasy tabletop-style RPG built by ACALI Studios, combining authored adventure modules and a deterministic dice engine with adaptive AI Game Master narration.</p>
<h2>Our Design Philosophy</h2>
<p>Most AI text adventures suffer from the same two flaws: either the story drifts without stakes because the AI invents effortless wins, or the rules feel arbitrary because nothing tracks your actual health, armor, inventory, or choices. Shattered Saga solves this by separating storytelling from game mechanics.</p>
<p>Every roll in Shattered Saga uses our transparent Step-Die tabletop system. Your attributes, trained skills, weapon traits, armor soak, shields, bleeding tiers, fatigue, spell points, and encumbrance are calculated deterministically by the game engine. The AI Game Master narrates the world, voices NPCs, and reacts to creative plans—but it cannot cheat the dice, hand out unearned loot, or ignore your wounds.</p>
<h2>Hand-Authored Adventures</h2>
<p>Rather than generating generic rooms on the fly, Shattered Saga features ${advCount} hand-crafted adventures across four interconnected regions. Each module includes 8 to 14 connected rooms, ordered main quest steps, locked chambers, optional side quests, hidden secret rooms with varied risk and reward, local merchants, and multiple endings whose consequences carry forward across your entire campaign.</p>
<h2>Playing Free &amp; Supporting Indie Development</h2>
<p>Every new player receives free turns at sign-up and a generous bonus upon verifying their email—enough to play through a complete adventure without paying a cent. Players who want longer sessions or priority narration models can optionally support development through turn packs, subscriptions, or Bring-Your-Own-Key (BYOK) access.</p>
<h2>Soundtrack Credits</h2>
<p>The original medieval-inspired score follows the roads, settlements and adventures of Shattered Saga. The following orchestral recordings provide an alternative on browsers without Web Audio.</p>
<p>Orchestral music tracks (<em>Teller of the Tales</em>, <em>Minstrel Guild</em>, <em>Shadowlands 1 - Horizon</em>, <em>Oppressive Gloom</em>, <em>Clash Defiant</em>, <em>Shadowlands 2 - Bridge</em>, <em>Nerves</em>, <em>Crusade</em>, <em>Frozen Star</em>, <em>Darkest Child</em>, <em>Volatile Reaction</em>, <em>Deep Noise</em>, <em>Unseen Horrors</em>, and <em>Five Armies</em>) by Kevin MacLeod (<a href="https://incompetech.com" rel="noopener noreferrer">incompetech.com</a>), licensed under <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener noreferrer">Creative Commons: By Attribution 4.0</a>.</p>
<p><a class="play" href="/">Play Shattered Saga free</a> &nbsp; <a href="/rules/">Read the complete Game Manual</a> &nbsp; <a href="/contact/">Contact ACALI Studios</a></p>`;
  return { path: '/about/', title: 'About Shattered Saga — ACALI Studios', description: 'Learn about Shattered Saga, ACALI Studios, and how our deterministic Step-Die tabletop engine pairs with AI Game Masters.', body };
}

export function contactPage() {
  const body = `<h1>Contact &amp; Support — ACALI Studios</h1>
<p class="lede">Have a question about Shattered Saga, spotted a bug in an adventure, or need help with your account or billing? We read every message and continuously refine the game based on player feedback.</p>
<h2>Player Support &amp; Bug Reports</h2>
<p>For account assistance, turn-balance questions, subscription help, or bug reports, email us directly at <a href="mailto:support@shatteredsaga.com">support@shatteredsaga.com</a>. We typically respond within one to two business days, and priority billing or login lockouts are handled first.</p>
<h2>What to Include in a Bug Report</h2>
<p>Because Shattered Saga combines a deterministic tabletop rules engine with live narration, a few quick details help us track down and fix issues rapidly. When reporting a gameplay bug, please include the adventure name, the room you were standing in, the action or item you used, and your browser or device type. You can also export your Adventure Journal or copy a brief note of the dice roll or error banner directly from the game screen.</p>
<h2>Feedback &amp; Adventure Suggestions</h2>
<p>Shattered Saga is actively developed by ACALI Studios. We welcome feedback on tabletop balance, skill check difficulty, new adventure themes, companion stories, and accessibility improvements. Reach out anytime at <a href="mailto:support@shatteredsaga.com">support@shatteredsaga.com</a>.</p>
<h2>Privacy, Data Deletion &amp; Legal</h2>
<p>You can manage or delete your account and cloud saves at any time inside your Account screen, or review our published policies:</p>
<ul>
<li><a href="/privacy.html">Privacy Policy</a> — how we handle authentication, cloud saves, and advertising disclosures.</li>
<li><a href="/terms.html">Terms of Service</a> — rules for using Shattered Saga and optional purchases.</li>
<li><a href="/data-deletion.html">Data Deletion Instructions</a> — step-by-step instructions to remove your account data.</li>
</ul>
<p><a class="play" href="/">Return to Shattered Saga</a> &nbsp; <a href="/about/">About ACALI Studios</a></p>`;
  return { path: '/contact/', title: 'Contact & Support — Shattered Saga', description: 'Contact ACALI Studios for Shattered Saga player support, bug reports, feedback, and account or privacy inquiries.', body };
}

/** Every content page, plus sitemap.xml, robots.txt, and 404.html. */
export function buildSitePages(rulesMarkdown, { adsenseClient = '' } = {}) {
  const pages = [
    adventuresIndexPage(),
    ...playable().map(adventurePage),
    worldPage(),
    peoplesPage(),
    companionsPage(),
    rulesPage(rulesMarkdown),
    aboutPage(),
    contactPage(),
  ];
  const urls = ['/', ...pages.map(p => p.path), '/privacy.html', '/terms.html'];
  const today = new Date().toISOString().slice(0, 10);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE_ORIGIN}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`;
  const robots = `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
  return { pages: pages.map(p => ({ ...p, html: renderPage({ ...p, adsenseClient }) })), sitemap, robots, home: homeContent(), notFound: notFoundPage() };
}
