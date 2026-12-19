const sky = ["#EDE7D9", "#F3EDDF", "#E8DFCF", "#F6F0E4", "#DCE4DE", "#E4E6D8", "#F0E7D5"];
const water = ["#729DAC", "#83B5AD", "#A0BCB5", "#C8D0B9", "#567C91", "#91AEB9", "#BCC6B7"];
const stone = ["#628EA9", "#73A6C4", "#385B72", "#557F99", "#8BB0BA", "#203B54", "#A1BBC0"];
const arch = ["#D99B83", "#E0AF8E", "#D5AC72", "#E4C47D", "#BA806B", "#A56E61", "#E5BA98"];

function variation(seed: number) {
  const value = Math.sin(seed * 78.233 + 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function fragments(width: number, height: number, columns: number, rows: number, colors: string[], seed: number) {
  const point = (column: number, row: number) => {
    const index = row * (columns + 1) + column + seed;
    const tileWidth = width / columns;
    const tileHeight = height / rows;
    const x = column * tileWidth + (column === 0 || column === columns ? 0 : (variation(index) - .5) * tileWidth * .68);
    const y = row * tileHeight + (row === 0 || row === rows ? 0 : (variation(index + 139) - .5) * tileHeight * .62);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };

  return Array.from({ length: columns * rows }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const points = [point(column, row), point(column + 1, row), point(column + 1, row + 1), point(column, row + 1)];
    const fill = colors[Math.floor(variation(index + seed + 29) * colors.length)];
    if (variation(index + seed) > .79) {
      return <g key={index}><polygon points={`${points[0]} ${points[1]} ${points[3]}`} fill={fill} /><polygon points={`${points[1]} ${points[2]} ${points[3]}`} fill={colors[(index + seed + 2) % colors.length]} /></g>;
    }
    return <polygon key={index} points={points.join(" ")} fill={fill} />;
  });
}

function archTiles() {
  const count = 19;
  function edge(index: number, outer: boolean) {
    const theta = (index / count) * Math.PI + (index === 0 || index === count ? 0 : (variation(index + (outer ? 5 : 35)) - .5) * .045);
    const radius = (outer ? 175 : 122) + (variation(index + (outer ? 76 : 126)) - .5) * 8;
    return `${(300 - Math.cos(theta) * radius).toFixed(1)},${(348 - Math.sin(theta) * radius).toFixed(1)}`;
  }

  return Array.from({ length: count }, (_, index) => (
    <polygon key={index} points={`${edge(index, false)} ${edge(index + 1, false)} ${edge(index + 1, true)} ${edge(index, true)}`} fill={arch[(index * 3 + Math.floor(index / 4)) % arch.length]} />
  ));
}

export default function BridgeMosaic() {
  return <svg className="mosaic-illustration" viewBox="0 0 600 460" role="img" aria-labelledby="bridge-art-title bridge-art-description">
    <title id="bridge-art-title">A ceramic mosaic of an arched bridge</title>
    <desc id="bridge-art-description">Dusty blue and terracotta fragments form a bridge over a teal river beneath a muted gold sun.</desc>
    <defs>
      <clipPath id="mosaic-scene"><rect x="0" y="0" width="600" height="460" rx="2" /></clipPath>
      <clipPath id="mosaic-sun"><circle cx="432" cy="111" r="63" /></clipPath>
      <clipPath id="mosaic-banks"><path d="M0 318 52 296 115 305 165 330 196 376 139 390 96 421 0 436ZM600 292 546 311 489 311 456 341 425 371 477 391 520 415 600 420Z" /></clipPath>
      <clipPath id="mosaic-body"><path clipRule="evenodd" d="M34 151 566 151 566 351 420 351 419 348 A119 119 0 0 0 181 348 L180 351 34 351Z" /></clipPath>
      <filter id="mosaic-grain"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" seed="13" stitchTiles="stitch" /></filter>
    </defs>
    <g clipPath="url(#mosaic-scene)" stroke="#F7EFDF" strokeWidth="2" strokeLinejoin="round" paintOrder="fill stroke">
      <rect width="600" height="460" fill="#EDE7D9" stroke="none" />
      {fragments(600, 350, 15, 12, sky, 8)}
      <g clipPath="url(#mosaic-sun)"><g transform="translate(369 48)">{fragments(126, 126, 6, 6, ["#E4C47D", "#DFC395", "#EBD5A1", "#D9AE66", "#E9D2A0"], 37)}</g></g>
      <g transform="translate(0 312)">{fragments(600, 148, 19, 8, water, 94)}</g>
      <g clipPath="url(#mosaic-banks)"><g transform="translate(0 286)">{fragments(600, 160, 22, 7, ["#ABB2A0", "#D4BC9A", "#D99B83", "#879B92", "#B6AF9A", "#DBC7A8"], 80)}</g></g>
      <g clipPath="url(#mosaic-body)"><rect x="32" y="148" width="536" height="204" fill="#54768D" /><g transform="translate(33 150)" stroke="#DCD9C9" strokeWidth="2.5">{fragments(534, 201, 17, 8, stone, 28)}</g></g>
      <path d="M34 350 179 350M421 350H566" fill="none" stroke="#344F5D" strokeWidth="4" />
      <g stroke="#F4E2C9" strokeWidth="2.5">{archTiles()}</g>
      <g transform="translate(25 137)" stroke="#E9DFCC" strokeWidth="2.2">{fragments(550, 26, 20, 1, ["#344F64", "#203B54", "#466B80", "#567D94", "#7796A4"], 71)}</g>
      <path d="M26 136H574" stroke="#9BA8A1" strokeWidth="2" />
      <rect width="600" height="460" filter="url(#mosaic-grain)" opacity=".17" style={{ mixBlendMode: "multiply" }} stroke="none" />
    </g>
  </svg>;
}
