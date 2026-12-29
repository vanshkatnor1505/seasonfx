
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { SeasonalBackground } from "seasonfx";
import "./style.css";

const AUTUMN_PALETTES = {
  classic: ["#D97706", "#EA580C", "#DC2626", "#B45309", "#CA8A04"],
  sunset: ["#F97316", "#EF4444", "#BE123C", "#C2410C"],
  golden: ["#EAB308", "#CA8A04", "#D97706", "#F59E0B"]
};

const LEAF_SHAPES = {
  mixed: ["maple", "oak", "birch", "ginkgo", "classic"],
  maple: ["maple"],
  oak: ["oak"],
  birch: ["birch"],
  ginkgo: ["ginkgo"],
  classic: ["classic"],
  mixedModern: ["maple", "oak", "ginkgo"]
};

const SPRING_PALETTES = {
  pastel: ["#F9A8D4", "#FBCFE8", "#FDA4AF", "#FDBA74", "#C4B5FD", "#FFFFFF"],
  cherry: ["#F472B6", "#FB7185", "#FDA4AF", "#FFF1F2", "#FFFFFF"],
  lavender: ["#C4B5FD", "#A78BFA", "#F0ABFC", "#FBCFE8", "#FFFFFF"]
};

const SPRING_TYPES = {
  mixed: ["petal", "blossom"],
  petals: ["petal"],
  blossoms: ["blossom"]
};

const SUMMER_PALETTES = {
  golden: ["#FDE047", "#FBBF24", "#F59E0B", "#FDBA74", "#FFF7AE"],
  sunset: ["#F97316", "#FB923C", "#FBBF24", "#EF4444", "#FDE68A"],
  sunlight: ["#FFF7AE", "#FDE047", "#FEF3C7", "#FDBA74", "#FBBF24"]
};

const SUMMER_TYPES = {
  mixed: ["pollen", "glow"],
  pollen: ["pollen"],
  glow: ["glow"]
};

function App() {
  const [season, setSeason] = useState("winter");
  const [intensity, setIntensity] = useState(50);
  const [speed, setSpeed] = useState(1);
  const [wind, setWind] = useState(0);
  const [paused, setPaused] = useState(false);

  const [autumnPalette, setAutumnPalette] = useState("classic");
  const [leafShape, setLeafShape] = useState("mixed");

  const [springPalette, setSpringPalette] = useState("pastel");
  const [springType, setSpringType] = useState("mixed");

  const [summerPalette, setSummerPalette] = useState("golden");
  const [summerType, setSummerType] = useState("mixed");

  const isAutumn = season === "autumn";
  const isSpring = season === "spring";
  const isSummer = season === "summer";

  const selectedColors = isAutumn
    ? AUTUMN_PALETTES[autumnPalette]
    : isSpring
      ? SPRING_PALETTES[springPalette]
      : isSummer
        ? SUMMER_PALETTES[summerPalette]
        : undefined;

  const selectedParticleTypes = isSpring
    ? SPRING_TYPES[springType]
    : isSummer
      ? SUMMER_TYPES[summerType]
      : undefined;

  return (
    <div className="app">
      <SeasonalBackground
        season={season}
        intensity={intensity}
        speed={speed}
        wind={wind}
        paused={paused}
        maxParticles={250}
        colors={selectedColors}
        leafTypes={isAutumn ? LEAF_SHAPES[leafShape] : undefined}
        particleTypes={selectedParticleTypes}
        style={{ zIndex: 0 }}
      />

      <main className="demo-content">
        <section className="hero">
          <span className="eyebrow">SEASONFX · REACT DEMO</span>

          <h1>Bring seasons to life.</h1>

          <p>
            Beautiful animated seasonal particle backgrounds
            for your React applications.
          </p>

          <button
            className="pause-button"
            onClick={() => setPaused((current) => !current)}
          >
            {paused ? "Resume animation" : "Pause animation"}
          </button>
        </section>

        <section className="controls">
          <h2>Customize your seasonal background</h2>

          <div className="control">
            <label htmlFor="season">Season</label>

            <select
              id="season"
              value={season}
              onChange={(event) => {
                setSeason(event.target.value);
                setPaused(false);
              }}
            >
              <option value="winter">Winter ❄️</option>
              <option value="autumn">Autumn 🍂</option>
              <option value="spring">Spring 🌸</option>
              <option value="summer">Summer ☀️</option>
            </select>
          </div>

          {isAutumn && (
            <>
              <div className="control">
                <label htmlFor="autumnPalette">Leaf color palette</label>

                <select
                  id="autumnPalette"
                  value={autumnPalette}
                  onChange={(event) => setAutumnPalette(event.target.value)}
                >
                  <option value="classic">Classic autumn</option>
                  <option value="sunset">Sunset</option>
                  <option value="golden">Golden</option>
                </select>
              </div>

              <div className="control">
                <label htmlFor="leafShape">Leaf shape</label>

                <select
                  id="leafShape"
                  value={leafShape}
                  onChange={(event) => setLeafShape(event.target.value)}
                >
                  <option value="mixed">All leaf types</option>
                  <option value="maple">Maple</option>
                  <option value="oak">Oak</option>
                  <option value="birch">Birch</option>
                  <option value="ginkgo">Ginkgo</option>
                  <option value="classic">Classic</option>
                  <option value="mixedModern">Maple + Oak + Ginkgo</option>
                </select>
              </div>
            </>
          )}

          {isSpring && (
            <>
              <div className="control">
                <label htmlFor="springPalette">Spring color palette</label>

                <select
                  id="springPalette"
                  value={springPalette}
                  onChange={(event) => setSpringPalette(event.target.value)}
                >
                  <option value="pastel">Soft pastel</option>
                  <option value="cherry">Cherry pink</option>
                  <option value="lavender">Lavender dream</option>
                </select>
              </div>

              <div className="control">
                <label htmlFor="springType">Particle type</label>

                <select
                  id="springType"
                  value={springType}
                  onChange={(event) => setSpringType(event.target.value)}
                >
                  <option value="mixed">Petals + Blossoms</option>
                  <option value="petals">Petals only</option>
                  <option value="blossoms">Blossoms only</option>
                </select>
              </div>
            </>
          )}

          {isSummer && (
            <>
              <div className="control">
                <label htmlFor="summerPalette">Summer color palette</label>

                <select
                  id="summerPalette"
                  value={summerPalette}
                  onChange={(event) => setSummerPalette(event.target.value)}
                >
                  <option value="golden">Golden summer</option>
                  <option value="sunset">Summer sunset</option>
                  <option value="sunlight">Soft sunlight</option>
                </select>
              </div>

              <div className="control">
                <label htmlFor="summerType">Particle type</label>

                <select
                  id="summerType"
                  value={summerType}
                  onChange={(event) => setSummerType(event.target.value)}
                >
                  <option value="mixed">Pollen + Glow</option>
                  <option value="pollen">Pollen only</option>
                  <option value="glow">Glow only</option>
                </select>
              </div>
            </>
          )}

          <div className="control">
            <label htmlFor="intensity">
              Intensity <strong>{intensity}%</strong>
            </label>

            <input
              id="intensity"
              type="range"
              min="1"
              max="100"
              value={intensity}
              onChange={(event) => setIntensity(Number(event.target.value))}
            />
          </div>

          <div className="control">
            <label htmlFor="speed">
              Speed <strong>{speed.toFixed(1)}x</strong>
            </label>

            <input
              id="speed"
              type="range"
              min="0.2"
              max="3"
              step="0.1"
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
            />
          </div>

          <div className="control">
            <label htmlFor="wind">
              Wind <strong>{wind}</strong>
            </label>

            <input
              id="wind"
              type="range"
              min="-50"
              max="50"
              value={wind}
              onChange={(event) => setWind(Number(event.target.value))}
            />
          </div>
        </section>

        <footer>
          Built with SeasonFX
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
