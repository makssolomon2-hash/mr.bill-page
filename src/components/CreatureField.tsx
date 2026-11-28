import Image from "next/image";

const sprites = [
  { src: "bill-1.png", width: 144, height: 167 },
  { src: "bill-2.png", width: 105, height: 169 },
  { src: "bill-3.png", width: 132, height: 174 },
  { src: "bill-4.png", width: 165, height: 182 },
  { src: "bill-5.png", width: 188, height: 218 },
  { src: "bill-6.png", width: 198, height: 239 },
];

const columns = 6;
const rows = 9;

// Deterministic pseudo-random values keep server and client markup identical.
function random(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

const creatures = Array.from({ length: columns * rows }, (_, index) => {
  const column = index % columns;
  const row = Math.floor(index / columns);
  const sprite = sprites[(index * 5 + row) % sprites.length];
  const depth = 0.35 + random(index + 1) * 0.65;
  return {
    id: index,
    sprite,
    left: ((column + 0.15 + random(index + 11) * 0.7) / columns) * 100,
    top: ((row + 0.1 + random(index + 23) * 0.8) / rows) * 100,
    depth: Number(depth.toFixed(2)),
    size: Math.round(54 + depth * 78),
    rotate: Math.round((random(index + 37) - 0.5) * 50),
    flip: random(index + 53) > 0.5 ? -1 : 1,
  };
});

export default function CreatureField() {
  return (
    <div className="creature-field" aria-hidden="true" data-creature-field>
      {creatures.map((creature) => (
        <span
          className="creature"
          data-creature
          data-depth={creature.depth}
          key={creature.id}
          style={{
            left: `${creature.left.toFixed(2)}%`,
            top: `${creature.top.toFixed(2)}%`,
            width: creature.size,
            opacity: 0.12 + creature.depth * 0.36,
            transform: `rotate(${creature.rotate}deg) scaleX(${creature.flip})`,
          }}
        >
          <Image src={`/assets/creatures/${creature.sprite.src}`} alt="" width={creature.sprite.width} height={creature.sprite.height} sizes="140px" />
        </span>
      ))}
    </div>
  );
}
