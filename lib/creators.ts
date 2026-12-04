// Known creators: used to snap OCR'd names to the right spelling ("MrBeas" → "MrBeast").

export const KNOWN_CREATORS: string[] = [
  "MrBeast", "PewDiePie", "Markiplier", "MKBHD", "Marques Brownlee", "Mark Rober", "IShowSpeed", "Dude Perfect",
  "Sidemen", "Ryan Trahan", "Veritasium", "Linus Tech Tips", "CarryMinati", "Dhruv Rathee", "Technical Guruji",
  "BB Ki Vines", "Kai Cenat", "Jacksepticeye", "Kurzgesagt", "Vsauce", "Tom Scott", "Smarter Every Day",
  "Mrwhosetheboss", "Unbox Therapy", "Casey Neistat", "Emma Chamberlain", "Logan Paul", "KSI", "Beta Squad",
  "Airrack", "Michelle Khare", "Dream", "Technoblade", "Ludwig", "xQc", "Pokimane", "Valkyrae", "Sykkuno",
  "Moistcr1tikal", "penguinz0", "Hasan Abi", "Good Mythical Morning", "Rhett & Link", "Smosh", "Hot Ones",
  "First We Feast", "Joshua Weissman", "Babish Culinary Universe", "Nick DiGiovanni", "Gordon Ramsay",
  "Mark Wiens", "Best Ever Food Review Show", "Sorted Food", "Bon Appétit", "Ali Abdaal", "Thomas Frank",
  "Graham Stephan", "Andrei Jikh", "Meet Kevin", "Johnny Harris", "Vox", "Wendover Productions",
  "Half as Interesting", "RealLifeLore", "Kings and Generals", "Oversimplified", "Historia Civilis",
  "Lemmino", "Nexpo", "MrBallen", "Bailey Sarian", "Kendall Rae", "Coffeehouse Crime", "JCS Criminal Psychology",
  "Danny Gonzalez", "Drew Gooden", "Kurtis Conner", "Cody Ko", "Noel Miller", "Eddy Burback", "Jarvis Johnson",
  "Captain Disillusion", "Corridor Crew", "Colin and Samir", "Peter McKinnon", "Mental Outlaw", "Fireship",
  "ThePrimeagen", "Theo", "NetworkChuck", "Two Minute Papers", "3Blue1Brown", "Numberphile", "Physics Girl",
  "SciShow", "CrashCourse", "TED", "TED-Ed", "Lex Fridman", "Joe Rogan", "JRE Clips", "Andrew Huberman",
  "Diary of a CEO", "Impaulsive", "Flagrant", "H3 Podcast", "Call Her Daddy", "Theo Von", "Chris Williamson",
  "Jubilee", "Yes Theory", "Bright Side", "5-Minute Crafts", "Ms Rachel", "Cocomelon", "Blippi",
  "Like Nastya", "Vlad and Niki", "Diana and Roma", "Kids Diana Show", "Zach King", "Brent Rivera",
  "Alan's Universe", "Stokes Twins", "Jordan Matter", "Mythpat", "Triggered Insaan", "Ashish Chanchlani",
  "Round2hell", "Total Gaming", "Techno Gamerz", "Sourav Joshi Vlogs", "Fukra Insaan", "Elvish Yadav",
  "Samay Raina", "Tanmay Bhat", "Nikhil Kamath", "BeerBiceps", "Ranveer Allahbadia", "Abhi and Niyu",
  "Physics Wallah", "Khan Academy", "Luisito Comunica", "Fernanfloo", "ElRubius", "AuronPlay", "Ibai",
  "Whindersson Nunes", "Felipe Neto", "Enaldinho", "Squeezie", "Cyprien", "Gronkh", "Unge", "Bratayley",
  "Taylor Swift", "BLACKPINK", "BTS", "HYBE LABELS", "T-Series", "SET India", "Zee Music Company",
  "WWE", "NBA", "NFL", "F1", "Formula 1", "UFC", "ESPN", "Sky Sports", "Premier League", "Real Madrid",
  "FC Barcelona", "Cristiano Ronaldo", "Chess.com", "GothamChess", "Hikaru", "Daniel Naroditsky",
  "SpaceX", "NASA", "Doug DeMuro", "Cleetus McFarland", "Donut Media", "Top Gear", "Grand Tour",
  "Jimmy Kimmel Live", "The Tonight Show", "Saturday Night Live", "Late Night with Seth Meyers",
  "Dhar Mann", "Daily Dose of Internet", "Mr Beast Gaming", "Beast Reacts", "Typical Gamer", "SSSniperWolf",
  "Preston", "Unspeakable", "Aphmau", "LankyBox", "Caseoh", "Jynxzi", "Duke Dennis",
  "AMP", "Fanum", "Agent 00", "Nelk Boys", "Jidion", "Tyler1", "Asmongold", "Shroud", "Ninja",
  "TommyInnit", "Philza", "Grian", "Mumbo Jumbo", "GeminiTay", "Hermitcraft", "Wilbur Soot",
  "Tim Pool", "Philip DeFranco", "Johnny Depp", "Primitive Technology", "Outdoor Boys", "Steve Mould",
  "Stuff Made Here", "Michael Reeves", "William Osman", "Allen Pan", "Hacksmith", "Styropyro", "NileRed",
  "ChubbyEmu", "Doctor Mike", "Dr. Mike", "Jeff Nippard", "Athlean-X", "Chloe Ting", "Pamela Reif",
  "Yoga with Adriene", "Matt D'Avella", "Nathaniel Drew", "Struthless", "Pick Up Limes", "Lofi Girl",
];

function norm(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const INDEX = KNOWN_CREATORS.map((name) => ({ name, n: norm(name) }));

function lev(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Snap a (possibly misread) name to a known creator, or null. */
export function matchCreator(raw: string): string | null {
  const n = norm(raw);
  if (n.length < 2) return null;
  const exact = INDEX.find((c) => c.n === n);
  if (exact) return exact.name;
  if (n.length < 5) return null;
  const max = n.length >= 9 ? 2 : 1;
  let best: { name: string; d: number } | null = null;
  for (const c of INDEX) {
    const d = lev(n, c.n, max);
    if (d <= max && (!best || d < best.d)) best = { name: c.name, d };
  }
  return best?.name ?? null;
}

export function siteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}
