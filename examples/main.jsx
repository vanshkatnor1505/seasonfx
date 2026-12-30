
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  SeasonalBackground,
  SnowSurface,
} from "seasonfx";
import "./style.css";

const WINTER_PALETTES = {
  arctic: ["#FFFFFF", "#E2E8F0", "#DBEAFE", "#F0F9FF"],
  icy: ["#BAE6FD", "#7DD3FC", "#E0F2FE", "#FFFFFF"],
  white: ["#FFFFFF"],
};

const WINTER_TYPES = {
  mixed: ["classic", "dendritic", "stellar", "soft"],
  classic: ["classic"],
  dendritic: ["dendritic"],
  stellar: ["stellar"],
  soft: ["soft"],
};

const AUTUMN_PALETTES = {
  classic: ["#D97706", "#EA580C", "#DC2626", "#B45309", "#CA8A04"],
  sunset: ["#F97316", "#EF4444", "#BE123C", "#C2410C"],
  golden: ["#EAB308", "#CA8A04", "#D97706", "#F59E0B"],
};

const LEAF_SHAPES = {
  mixed: ["maple", "oak", "birch", "ginkgo", "classic"],
  maple: ["maple"],
  oak: ["oak"],
  birch: ["birch"],
  ginkgo: ["ginkgo"],
  classic: ["classic"],
  mixedModern: ["maple", "oak", "ginkgo"],
};

const SPRING_PALETTES = {
  pastel: ["#F9A8D4", "#FBCFE8", "#FDA4AF", "#FDBA74", "#C4B5FD", "#FFFFFF"],
  cherry: ["#F472B6", "#FB7185", "#FDA4AF", "#FFF1F2", "#FFFFFF"],
  lavender: ["#C4B5FD", "#A78BFA", "#F0ABFC", "#FBCFE8", "#FFFFFF"],
};

const SPRING_TYPES = {
  mixed: ["petal", "blossom"],
  petals: ["petal"],
  blossoms: ["blossom"],
};

const SUMMER_PALETTES = {
  golden: ["#FDE047", "#FBBF24", "#F59E0B", "#FDBA74", "#FFF7AE"],
  sunset: ["#F97316", "#FB923C", "#FBBF24", "#EF4444", "#FDE68A"],
  sunlight: ["#FFF7AE", "#FDE047", "#FEF3C7", "#FDBA74", "#FBBF24"],
};

const SUMMER_TYPES = {
  mixed: ["pollen", "glow"],
  pollen: ["pollen"],
  glow: ["glow"],
};

function App() {
  const [season, setSeason] = useState("winter");
  const [theme, setTheme] = useState("auto");

  const [intensity, setIntensity] = useState(50);
  const [speed, setSpeed] = useState(1);
  const [wind, setWind] = useState(0);
  const [paused, setPaused] = useState(false);

  const [winterPalette, setWinterPalette] = useState("arctic");
  const [winterType, setWinterType] = useState("mixed");

  const [autumnPalette, setAutumnPalette] = useState("classic");
  const [leafShape, setLeafShape] = useState("mixed");

  const [springPalette, setSpringPalette] = useState("pastel");
  const [springType, setSpringType] = useState("mixed");

  const [summerPalette, setSummerPalette] = useState("golden");
  const [summerType, setSummerType] = useState("mixed");

  const [snowEnabled, setSnowEnabled] = useState(true);
  const [snowAccumulation, setSnowAccumulation] = useState(0.8);
  const [meltOnHover, setMeltOnHover] = useState(true);

  useEffect(() => {
    const syncDocumentTheme = () => {
      const resolvedTheme =
        theme === "auto"
          ? window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light"
          : theme;

      document.documentElement.style.colorScheme = resolvedTheme;

      const themeColor = document.querySelector('meta[name="theme-color"]');
      themeColor?.setAttribute(
        "content",
        resolvedTheme === "dark" ? "#0f172a" : "#f8fafc",
      );
    };

    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
    syncDocumentTheme();
    systemTheme.addEventListener?.("change", syncDocumentTheme);

    return () => {
      systemTheme.removeEventListener?.("change", syncDocumentTheme);
    };
  }, [theme]);

  const isWinter = season === "winter";
  const isAutumn = season === "autumn";
  const isSpring = season === "spring";
  const isSummer = season === "summer";

  const selectedColors = isWinter
    ? WINTER_PALETTES[winterPalette]
    : isAutumn
      ? AUTUMN_PALETTES[autumnPalette]
      : isSpring
        ? SPRING_PALETTES[springPalette]
        : isSummer
          ? SUMMER_PALETTES[summerPalette]
          : undefined;

  const selectedParticleTypes = isWinter
    ? WINTER_TYPES[winterType]
    : isSpring
      ? SPRING_TYPES[springType]
      : isSummer
        ? SUMMER_TYPES[summerType]
        : undefined;

  return (
    <div className={`app theme-${theme}`}>
      <SeasonalBackground
        season={season}
        theme={theme}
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
            <label htmlFor="theme">Appearance</label>

            <select
              id="theme"
              value={theme}
              onChange={(event) => setTheme(event.target.value)}
            >
              <option value="auto">System default</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>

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

          {isWinter && (
            <>
              <div className="control">
                <label htmlFor="winterPalette">Snow color palette</label>

                <select
                  id="winterPalette"
                  value={winterPalette}
                  onChange={(event) => setWinterPalette(event.target.value)}
                >
                  <option value="arctic">Arctic white</option>
                  <option value="icy">Icy blue</option>
                  <option value="white">Pure white</option>
                </select>
              </div>

              <div className="control">
                <label htmlFor="winterType">Snowflake variation</label>

                <select
                  id="winterType"
                  value={winterType}
                  onChange={(event) => setWinterType(event.target.value)}
                >
                  <option value="mixed">All snowflake types</option>
                  <option value="classic">Classic crystals</option>
                  <option value="dendritic">Dendritic branches</option>
                  <option value="stellar">Stellar plates</option>
                  <option value="soft">Soft flakes</option>
                </select>
              </div>

              <div className="snow-controls">
                <h3>Snow accumulation</h3>

                <label className="toggle-control">
                  <input
                    type="checkbox"
                    checked={snowEnabled}
                    onChange={(event) => setSnowEnabled(event.target.checked)}
                  />
                  Enable surface snow
                </label>

                <div className="control">
                  <label htmlFor="snowAccumulation">
                    Accumulation rate{" "}
                    <strong>{snowAccumulation.toFixed(1)}x</strong>
                  </label>

                  <input
                    id="snowAccumulation"
                    type="range"
                    min="0.1"
                    max="2"
                    step="0.1"
                    value={snowAccumulation}
                    disabled={!snowEnabled}
                    onChange={(event) =>
                      setSnowAccumulation(Number(event.target.value))
                    }
                  />
                </div>

                <label className="toggle-control">
                  <input
                    type="checkbox"
                    checked={meltOnHover}
                    onChange={(event) => setMeltOnHover(event.target.checked)}
                    disabled={!snowEnabled}
                  />
                  Melt snow on hover
                </label>
              </div>
            </>
          )}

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

        {isWinter && snowEnabled && (
          <section className="snow-showcase">
            <h2>Snow accumulation showcase</h2>

            <p>
              Watch snow collect on surfaces. Hover over the surfaces to
              see the melting effect.
            </p>

            <div className="snow-showcase-grid">
              <SnowSurface
                accumulation={snowAccumulation}
                maxHeight={24}
                meltOnHover={meltOnHover}
                className="snow-demo-surface"
              >
                <div className="snow-demo-card">
                  <span>❄️</span>
                  <h3>Snow-covered surface</h3>
                  <p>Snow gradually accumulates here.</p>
                </div>
              </SnowSurface>

              <SnowSurface
                accumulation={snowAccumulation}
                maxHeight={24}
                meltOnHover={meltOnHover}
                className="snow-demo-surface"
              >
                <div className="snow-demo-card">
                  <span>🏔️</span>
                  <h3>Winter landscape</h3>
                  <p>Move your pointer over this surface.</p>
                </div>
              </SnowSurface>
            </div>
          </section>
        )}

        <footer>Built with SeasonFX</footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
