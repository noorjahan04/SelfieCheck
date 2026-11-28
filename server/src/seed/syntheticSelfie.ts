import sharp from 'sharp';

const PALETTE = ['#f4d3b5', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#d1a67a'];
const BACKGROUNDS = ['#cfe3f5', '#e6dcf3', '#d8efe0', '#f6e3cf', '#e3e3e3', '#f5d6dc'];

/** A cartoon face, different for every index. Real selfies are never stored as demo data. */
export function syntheticSelfie(index: number): Promise<Buffer> {
  const skin = PALETTE[index % PALETTE.length];
  const background = BACKGROUNDS[(index * 5) % BACKGROUNDS.length];
  const cx = 150 + ((index * 53) % 180);
  const cy = 250 + ((index * 37) % 80);
  const scale = 0.75 + ((index * 7) % 5) * 0.08;
  const angle = (index * 67) % 360;
  const lampX = (index * 97) % 420;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="600">
    <defs>
      <linearGradient id="bg" gradientTransform="rotate(${angle} 0.5 0.5)">
        <stop offset="0" stop-color="${background}"/><stop offset="1" stop-color="#4a4e69"/>
      </linearGradient>
    </defs>
    <rect width="480" height="600" fill="url(#bg)"/>
    <rect x="${lampX}" y="${(index * 41) % 200}" width="${50 + (index % 4) * 25}" height="${120 + (index % 3) * 90}" fill="#ffffff" opacity="0.55"/>
    <g transform="translate(${cx} ${cy}) scale(${scale})">
      <ellipse cx="0" cy="300" rx="190" ry="120" fill="${index % 2 ? '#3d5a80' : '#9a031e'}"/>
      <ellipse cx="0" cy="0" rx="130" ry="165" fill="${skin}"/>
      <path d="M-130 -50 Q0 ${-220 + (index % 5) * 15} 130 -50 L130 -100 Q0 -190 -130 -100 Z" fill="#2b2118"/>
      <ellipse cx="-50" cy="-20" rx="16" ry="10" fill="#fff"/><circle cx="-50" cy="-20" r="7" fill="#222"/>
      <ellipse cx="50" cy="-20" rx="16" ry="10" fill="#fff"/><circle cx="50" cy="-20" r="7" fill="#222"/>
      <path d="M0 0 L-12 50 L10 52" stroke="#7a4a2a" stroke-width="4" fill="none"/>
      <path d="M-45 90 Q0 ${115 + (index % 3) * 8} 45 90" stroke="#8b2f2f" stroke-width="6" fill="none"/>
    </g>
    <text x="240" y="585" font-family="Arial" font-size="22" fill="#ffffff" text-anchor="middle">DEMO IMAGE ${index + 1}</text>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toBuffer();
}
