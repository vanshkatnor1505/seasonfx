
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

function App() {
  const [season, setSeason] = useState("winter");
  const [intensity, setIntensity] = useState(50);
  const [speed, setSpeed] = useState(1);
  const [wind, setWind] = useState(0);
  const [paused, setPaused] = useState(false);
  const [palette, setPalette] = useState("classic");
  const [leafShape, setLeafShape] = useState("mixed");

  const isAutumn = season === "autumn";

  return (
    <div className="app">
      <SeasonalBackground
        season={season}
        intensity={intensity}
        speed={speed}
        wind={wind}
        paused={paused}
        maxParticles={250}
        colors={isAutumn ? AUTUMN_PALETTES[palette] : undefined}
        leafTypes={isAutumn ? LEAF_SHAPES[leafShape] : undefined}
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
            </select>
          </div>

          {isAutumn && (
            <>
              <div className="control">
                <label htmlFor="palette">Leaf color palette</label>

                <select
                  id="palette"
                  value={palette}
                  onChange={(event) => setPalette(event.target.value)}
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
              onChange={(event) =>
                setIntensity(Number(event.target.value))
              }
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
              onChange={(event) =>
                setSpeed(Number(event.target.value))
              }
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
              onChange={(event) =>
                setWind(Number(event.target.value))
              }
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
