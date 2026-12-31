
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import {
  SeasonalBackground,
  SnowSurface,
  AutumnSurface,
  SpringSurface,
  MonsoonSurface,
} from "seasonfx";

import "./style.css";

// ==========================================
// WINTER CONFIGURATION
// ==========================================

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

// ==========================================
// AUTUMN CONFIGURATION
// ==========================================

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

// ==========================================
// SPRING CONFIGURATION
// ==========================================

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

// ==========================================
// SUMMER CONFIGURATION
// ==========================================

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

// ==========================================
// SAKURA CONFIGURATION
// ==========================================

const SAKURA_PALETTES = {
  cinematic: ["#FBCFE8", "#F9A8D4", "#F472B6", "#FDA4AF", "#FFF1F2", "#FFFFFF"],
  midnight: ["#FCE7F3", "#F9A8D4", "#DB2777", "#C4B5FD", "#E9D5FF", "#FFFFFF"],
  sunset: ["#FB7185", "#FDA4AF", "#FDBA74", "#FBCFE8", "#FFF1F2"],
};

const SAKURA_TYPES = {
  mixed: ["petal", "cluster", "fragment", "glow"],
  petals: ["petal"],
  clusters: ["cluster"],
  fragments: ["fragment"],
  glow: ["glow"],
  blossoms: ["cluster", "petal"],
};

// ==========================================
// MONSOON CONFIGURATION
// ==========================================

const MONSOON_PALETTES = {
  rainy: ["#BAE6FD", "#7DD3FC", "#38BDF8", "#E0F2FE", "#FFFFFF"],
  storm: ["#64748B", "#94A3B8", "#CBD5E1", "#7DD3FC", "#E2E8F0"],
  tropical: ["#38BDF8", "#0EA5E9", "#A5F3FC", "#CCFBF1", "#FFFFFF"],
};

const MONSOON_TYPES = {
  mixed: ["rain", "drizzle", "splash", "mist"],
  rain: ["rain"],
  drizzle: ["drizzle"],
  splashes: ["splash"],
  mist: ["mist"],
  rainAndDrizzle: ["rain", "drizzle"],
};

// ==========================================
// MAIN APPLICATION
// ==========================================

function App() {
  const [season, setSeason] = useState("winter");
  const [theme, setTheme] = useState("auto");

  const [intensity, setIntensity] = useState(50);
  const [speed, setSpeed] = useState(1);
  const [wind, setWind] = useState(0);
  const [paused, setPaused] = useState(false);

  // Winter
  const [winterPalette, setWinterPalette] = useState("arctic");
  const [winterType, setWinterType] = useState("mixed");

  const [snowEnabled, setSnowEnabled] = useState(true);
  const [snowAccumulation, setSnowAccumulation] = useState(0.8);
  const [meltOnHover, setMeltOnHover] = useState(true);

  // Autumn
  const [autumnPalette, setAutumnPalette] = useState("classic");
  const [leafShape, setLeafShape] = useState("mixed");

  const [autumnSurfacesEnabled, setAutumnSurfacesEnabled] = useState(true);
  const [autumnAccumulation, setAutumnAccumulation] = useState(0.8);
  const [autumnScatterRadius, setAutumnScatterRadius] = useState(90);
  const [autumnScatterStrength, setAutumnScatterStrength] = useState(1);

  // Spring
  const [springPalette, setSpringPalette] = useState("pastel");
  const [springType, setSpringType] = useState("mixed");

  const [gardenGrowthSpeed, setGardenGrowthSpeed] = useState(1);
  const [gardenDensity, setGardenDensity] = useState(0.7);
  const [gardenButterflies, setGardenButterflies] = useState(3);

  // Summer
  const [summerPalette, setSummerPalette] = useState("golden");
  const [summerType, setSummerType] = useState("mixed");

  // Sakura
  const [sakuraPalette, setSakuraPalette] = useState("cinematic");
  const [sakuraType, setSakuraType] = useState("mixed");
  const [vortexRadius, setVortexRadius] = useState(160);
  const [vortexStrength, setVortexStrength] = useState(1);

  // Monsoon
  const [monsoonPalette, setMonsoonPalette] = useState("rainy");
  const [monsoonType, setMonsoonType] = useState("mixed");
  const [monsoonSurfacesEnabled, setMonsoonSurfacesEnabled] = useState(true);

  // ==========================================
  // THEME SYNCHRONIZATION
  // ==========================================

  useEffect(() => {
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");

    const syncDocumentTheme = () => {
      const resolvedTheme =
        theme === "auto" ? (systemTheme.matches ? "dark" : "light") : theme;

      document.documentElement.style.colorScheme = resolvedTheme;

      const themeColor = document.querySelector('meta[name="theme-color"]');

      themeColor?.setAttribute(
        "content",
        resolvedTheme === "dark" ? "#0f172a" : "#f8fafc",
      );
    };

    syncDocumentTheme();

    systemTheme.addEventListener?.("change", syncDocumentTheme);

    return () => {
      systemTheme.removeEventListener?.("change", syncDocumentTheme);
    };
  }, [theme]);

  // ==========================================
  // SEASON DETECTION
  // ==========================================

  const isWinter = season === "winter";
  const isAutumn = season === "autumn";
  const isSpring = season === "spring";
  const isSummer = season === "summer";
  const isSakura = season === "sakura";
  const isMonsoon = season === "monsoon";

  // ==========================================
  // DYNAMIC COLORS
  // ==========================================

  const selectedColors = isWinter
    ? WINTER_PALETTES[winterPalette]
    : isAutumn
      ? AUTUMN_PALETTES[autumnPalette]
      : isSpring
        ? SPRING_PALETTES[springPalette]
        : isSummer
          ? SUMMER_PALETTES[summerPalette]
          : isSakura
            ? SAKURA_PALETTES[sakuraPalette]
            : isMonsoon
              ? MONSOON_PALETTES[monsoonPalette]
              : undefined;

  const selectedParticleTypes = isWinter
    ? WINTER_TYPES[winterType]
    : isSpring
      ? SPRING_TYPES[springType]
      : isSummer
        ? SUMMER_TYPES[summerType]
        : isSakura
          ? SAKURA_TYPES[sakuraType]
          : isMonsoon
            ? MONSOON_TYPES[monsoonType]
            : undefined;

  // ==========================================
  // RENDER
  // ==========================================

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
        vortexRadius={vortexRadius}
        vortexStrength={vortexStrength}
        style={{ zIndex: 0 }}
      />

      <main className="demo-content">
        {/* ==================================
            HERO
        ================================== */}

        <section className="hero">
          <span className="eyebrow">SEASONFX · REACT DEMO</span>

          <h1>Bring seasons to life.</h1>

          <p>
            Beautiful animated seasonal particle backgrounds for your React
            applications.
          </p>

          <button
            className="pause-button"
            onClick={() => setPaused((current) => !current)}
          >
            {paused ? "Resume animation" : "Pause animation"}
          </button>
        </section>

        {/* ==================================
            MAIN CONTROLS
        ================================== */}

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
              <option value="sakura">Sakura Fall 🌸</option>
              <option value="monsoon">Monsoon 🌧️</option>
            </select>
          </div>

          {/* WINTER CONTROLS */}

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
                    <strong>{snowAccumulation.toFixed(2)}</strong>
                  </label>

                  <input
                    id="snowAccumulation"
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={snowAccumulation}
                    disabled={!snowEnabled}
                    onChange={(event) =>
                      setSnowAccumulation(
                        Math.min(1, Math.max(0, Number(event.target.value))),
                      )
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

          {/* AUTUMN CONTROLS */}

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

              <div className="autumn-surface-controls">
                <h3>Interactive leaf litter</h3>

                <label className="toggle-control">
                  <input
                    type="checkbox"
                    checked={autumnSurfacesEnabled}
                    onChange={(event) =>
                      setAutumnSurfacesEnabled(event.target.checked)
                    }
                  />
                  Enable interactive leaf surfaces
                </label>

                <div className="control">
                  <label htmlFor="autumnAccumulation">
                    Accumulation density{" "}
                    <strong>{autumnAccumulation.toFixed(2)}</strong>
                  </label>

                  <input
                    id="autumnAccumulation"
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={autumnAccumulation}
                    disabled={!autumnSurfacesEnabled}
                    onChange={(event) =>
                      setAutumnAccumulation(Number(event.target.value))
                    }
                  />
                </div>

                <div className="control">
                  <label htmlFor="autumnScatterRadius">
                    Scatter radius <strong>{autumnScatterRadius}px</strong>
                  </label>

                  <input
                    id="autumnScatterRadius"
                    type="range"
                    min="30"
                    max="180"
                    step="5"
                    value={autumnScatterRadius}
                    disabled={!autumnSurfacesEnabled}
                    onChange={(event) =>
                      setAutumnScatterRadius(Number(event.target.value))
                    }
                  />
                </div>

                <div className="control">
                  <label htmlFor="autumnScatterStrength">
                    Wind strength{" "}
                    <strong>{autumnScatterStrength.toFixed(1)}x</strong>
                  </label>

                  <input
                    id="autumnScatterStrength"
                    type="range"
                    min="0.2"
                    max="2.5"
                    step="0.1"
                    value={autumnScatterStrength}
                    disabled={!autumnSurfacesEnabled}
                    onChange={(event) =>
                      setAutumnScatterStrength(Number(event.target.value))
                    }
                  />
                </div>

                <p>
                  Leaves gather naturally on surfaces. Move your pointer over a
                  card to create a gentle gust and scatter them.
                </p>
              </div>
            </>
          )}

          {/* SPRING CONTROLS */}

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

              <div className="spring-garden-controls">
                <h3>Interactive spring gardens</h3>

                <div className="control">
                  <label htmlFor="gardenGrowth">
                    Plant growth speed{" "}
                    <strong>{gardenGrowthSpeed.toFixed(1)}x</strong>
                  </label>

                  <input
                    id="gardenGrowth"
                    type="range"
                    min="0.2"
                    max="3"
                    step="0.1"
                    value={gardenGrowthSpeed}
                    onChange={(event) =>
                      setGardenGrowthSpeed(Number(event.target.value))
                    }
                  />
                </div>

                <div className="control">
                  <label htmlFor="gardenDensity">
                    Plant density <strong>{gardenDensity.toFixed(2)}</strong>
                  </label>

                  <input
                    id="gardenDensity"
                    type="range"
                    min="0.2"
                    max="1"
                    step="0.05"
                    value={gardenDensity}
                    onChange={(event) =>
                      setGardenDensity(Number(event.target.value))
                    }
                  />
                </div>

                <div className="control">
                  <label htmlFor="gardenButterflies">
                    Butterflies <strong>{gardenButterflies}</strong>
                  </label>

                  <input
                    id="gardenButterflies"
                    type="range"
                    min="0"
                    max="8"
                    step="1"
                    value={gardenButterflies}
                    onChange={(event) =>
                      setGardenButterflies(Number(event.target.value))
                    }
                  />
                </div>
              </div>
            </>
          )}

          {/* SUMMER CONTROLS */}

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

          {/* SAKURA CONTROLS */}

          {isSakura && (
            <>
              <div className="control">
                <label htmlFor="sakuraPalette">Sakura color palette</label>

                <select
                  id="sakuraPalette"
                  value={sakuraPalette}
                  onChange={(event) => setSakuraPalette(event.target.value)}
                >
                  <option value="cinematic">Cinematic pink</option>
                  <option value="midnight">Midnight blossom</option>
                  <option value="sunset">Sakura sunset</option>
                </select>
              </div>

              <div className="control">
                <label htmlFor="sakuraType">Sakura particle style</label>

                <select
                  id="sakuraType"
                  value={sakuraType}
                  onChange={(event) => setSakuraType(event.target.value)}
                >
                  <option value="mixed">All particle types</option>
                  <option value="petals">Floating petals</option>
                  <option value="clusters">Blossom clusters</option>
                  <option value="fragments">Tiny fragments</option>
                  <option value="glow">Glowing particles</option>
                  <option value="blossoms">Petals + Clusters</option>
                </select>
              </div>

              <div className="sakura-vortex-controls">
                <h3>Petal vortex</h3>

                <p>
                  Move your pointer across the page to attract nearby petals
                  into a gentle spiral.
                </p>

                <div className="control">
                  <label htmlFor="vortexRadius">
                    Vortex radius <strong>{vortexRadius}px</strong>
                  </label>

                  <input
                    id="vortexRadius"
                    type="range"
                    min="50"
                    max="350"
                    step="10"
                    value={vortexRadius}
                    onChange={(event) =>
                      setVortexRadius(Number(event.target.value))
                    }
                  />
                </div>

                <div className="control">
                  <label htmlFor="vortexStrength">
                    Vortex strength{" "}
                    <strong>{vortexStrength.toFixed(1)}x</strong>
                  </label>

                  <input
                    id="vortexStrength"
                    type="range"
                    min="0"
                    max="3"
                    step="0.1"
                    value={vortexStrength}
                    onChange={(event) =>
                      setVortexStrength(Number(event.target.value))
                    }
                  />
                </div>

                <button
                  type="button"
                  className="pause-button"
                  onClick={() => {
                    setVortexRadius(160);
                    setVortexStrength(1);
                  }}
                >
                  Reset vortex settings
                </button>
              </div>
            </>
          )}

          {/* MONSOON CONTROLS */}

          {isMonsoon && (
            <>
              <div className="control">
                <label htmlFor="monsoonPalette">Rain color palette</label>

                <select
                  id="monsoonPalette"
                  value={monsoonPalette}
                  onChange={(event) => setMonsoonPalette(event.target.value)}
                >
                  <option value="rainy">Rainy blue</option>
                  <option value="storm">Storm clouds</option>
                  <option value="tropical">Tropical rain</option>
                </select>
              </div>

              <div className="control">
                <label htmlFor="monsoonType">Rain and atmosphere effects</label>

                <select
                  id="monsoonType"
                  value={monsoonType}
                  onChange={(event) => setMonsoonType(event.target.value)}
                >
                  <option value="mixed">Full monsoon mix</option>
                  <option value="rain">Rainfall only</option>
                  <option value="drizzle">Drizzle only</option>
                  <option value="splashes">Water splashes</option>
                  <option value="mist">Atmospheric mist</option>
                  <option value="rainAndDrizzle">Rain + drizzle</option>
                </select>
              </div>

              <div className="monsoon-info">
                <h3>Monsoon atmosphere</h3>

                <p>
                  Explore layered rainfall, gentle drizzle, water splashes and
                  drifting mist. Adjust intensity, speed and wind below to shape
                  the weather.
                </p>
              </div>

              <div className="monsoon-surface-controls">
                <h3>Interactive water surfaces</h3>

                <label className="toggle-control">
                  <input
                    type="checkbox"
                    checked={monsoonSurfacesEnabled}
                    onChange={(event) =>
                      setMonsoonSurfacesEnabled(event.target.checked)
                    }
                  />
                  Enable raindrop impacts
                </label>

                <p>
                  Let raindrops collide with cards and create tiny splashes and
                  expanding water ripples.
                </p>
              </div>
            </>
          )}

          {/* GENERAL PARTICLE CONTROLS */}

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

        {/* WINTER SHOWCASE */}

        {isWinter && snowEnabled && (
          <section className="snow-showcase">
            <h2>Snow accumulation showcase</h2>

            <p>
              Watch snow collect on surfaces. Hover over the surfaces to see the
              melting effect.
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

        {/* AUTUMN SHOWCASE */}

        {isAutumn && autumnSurfacesEnabled && (
          <section className="autumn-showcase">
            <div className="autumn-showcase-heading">
              <span className="eyebrow">INTERACTIVE AUTUMN</span>

              <h2>A little wind changes everything.</h2>

              <p>
                Watch autumn leaves gather on these surfaces. Hover over a card
                to create a gust that scatters the leaves before they gently
                settle again.
              </p>
            </div>

            <div className="autumn-showcase-grid">
              <AutumnSurface
                enabled={autumnSurfacesEnabled}
                maxLeaves={35}
                maxDepth={38}
                accumulation={autumnAccumulation}
                scatterRadius={autumnScatterRadius}
                scatterStrength={autumnScatterStrength}
                className="autumn-demo-surface"
              >
                <div className="autumn-demo-card">
                  <span className="autumn-card-icon">🍁</span>

                  <h3>Golden memories</h3>

                  <p>
                    Warm maple leaves gather into a beautiful autumn carpet.
                  </p>

                  <span className="autumn-hover-hint">
                    Hover to create a gust
                  </span>
                </div>
              </AutumnSurface>

              <AutumnSurface
                enabled={autumnSurfacesEnabled}
                maxLeaves={40}
                maxDepth={45}
                accumulation={autumnAccumulation}
                scatterRadius={autumnScatterRadius}
                scatterStrength={autumnScatterStrength * 1.15}
                className="autumn-demo-surface"
              >
                <div className="autumn-demo-card">
                  <span className="autumn-card-icon">🍂</span>

                  <h3>Falling whispers</h3>

                  <p>Leaves dance through the air before settling back down.</p>

                  <span className="autumn-hover-hint">
                    Watch the leaves dance
                  </span>
                </div>
              </AutumnSurface>

              <AutumnSurface
                enabled={autumnSurfacesEnabled}
                maxLeaves={30}
                maxDepth={32}
                accumulation={autumnAccumulation}
                scatterRadius={autumnScatterRadius * 0.8}
                scatterStrength={autumnScatterStrength * 0.85}
                className="autumn-demo-surface"
              >
                <div className="autumn-demo-card">
                  <span className="autumn-card-icon">🌾</span>

                  <h3>Autumn whispers</h3>

                  <p>A quiet little landscape covered in delicate leaves.</p>

                  <span className="autumn-hover-hint">
                    Explore the leaf litter
                  </span>
                </div>
              </AutumnSurface>
            </div>
          </section>
        )}

        {/* SPRING SHOWCASE */}

        {isSpring && (
          <section className="spring-garden-showcase">
            <div className="spring-garden-heading">
              <span className="eyebrow">INTERACTIVE NATURE</span>

              <h2>Let your garden grow.</h2>

              <p>
                Hover over each surface to grow tiny plants and flowers.
                Butterflies will come alive around them. Leave the surface and
                your garden stays exactly where it is.
              </p>
            </div>

            <div className="spring-garden-grid">
              <SpringSurface
                growthSpeed={gardenGrowthSpeed}
                maxHeight={42}
                density={gardenDensity}
                flowerProbability={0.45}
                butterflyCount={gardenButterflies}
                className="spring-demo-surface"
              >
                <div className="spring-demo-card">
                  <span className="spring-card-icon">🌱</span>

                  <h3>Little beginnings</h3>

                  <p>Every garden starts somewhere.</p>

                  <span className="spring-hover-hint">Hover to grow</span>
                </div>
              </SpringSurface>

              <SpringSurface
                growthSpeed={gardenGrowthSpeed * 0.8}
                maxHeight={55}
                density={gardenDensity}
                flowerProbability={0.65}
                butterflyCount={gardenButterflies}
                className="spring-demo-surface"
              >
                <div className="spring-demo-card">
                  <span className="spring-card-icon">🌷</span>

                  <h3>Blooming dreams</h3>

                  <p>Watch little flowers come to life.</p>

                  <span className="spring-hover-hint">Hover to grow</span>
                </div>
              </SpringSurface>

              <SpringSurface
                growthSpeed={gardenGrowthSpeed * 1.2}
                maxHeight={35}
                density={Math.min(1, gardenDensity + 0.15)}
                flowerProbability={0.3}
                butterflyCount={gardenButterflies}
                className="spring-demo-surface"
              >
                <div className="spring-demo-card">
                  <span className="spring-card-icon">🦋</span>

                  <h3>Butterfly meadow</h3>

                  <p>A little ecosystem inside your card.</p>

                  <span className="spring-hover-hint">Hover to grow</span>
                </div>
              </SpringSurface>
            </div>
          </section>
        )}

        {/* SAKURA SHOWCASE */}

        {isSakura && (
          <section className="sakura-showcase">
            <div className="sakura-showcase-heading">
              <span className="eyebrow">INTERACTIVE SAKURA</span>

              <h2>Follow the flow of petals.</h2>

              <p>
                Move your pointer anywhere across the page. Watch nearby petals
                spiral around it, then gradually return to their natural
                drifting motion when you move away.
              </p>
            </div>

            <div className="sakura-showcase-grid">
              <article className="sakura-demo-card">
                <span className="sakura-card-icon">🌸</span>

                <h3>Petal Whirl</h3>

                <p>
                  Bring your pointer close to floating petals and watch them
                  follow its movement.
                </p>

                <span className="sakura-hover-hint">
                  Move your pointer nearby
                </span>
              </article>

              <article className="sakura-demo-card">
                <span className="sakura-card-icon">🌺</span>

                <h3>Blossom Drift</h3>

                <p>
                  Petals and blossom clusters create a soft, cinematic
                  atmosphere.
                </p>

                <span className="sakura-hover-hint">
                  Explore the particles
                </span>
              </article>

              <article className="sakura-demo-card">
                <span className="sakura-card-icon">✨</span>

                <h3>Gentle Return</h3>

                <p>
                  Move away and the particles smoothly return to their natural
                  drifting paths.
                </p>

                <span className="sakura-hover-hint">
                  Watch the motion settle
                </span>
              </article>
            </div>
          </section>
        )}

        {/* MONSOON SHOWCASE */}

        {isMonsoon && monsoonSurfacesEnabled && (
          <section className="monsoon-showcase">
            <div className="monsoon-showcase-heading">
              <span className="eyebrow">INTERACTIVE RAINFALL</span>

              <h2>Let the rain touch your UI.</h2>

              <p>
                Watch raindrops collide with these surfaces. Each impact creates
                tiny water droplets and expanding ripples along the card edges.
              </p>
            </div>

            <div className="monsoon-showcase-grid">
              <MonsoonSurface
                enabled={monsoonSurfacesEnabled}
                maxImpacts={60}
                className="monsoon-demo-surface"
              >
                <div className="monsoon-demo-card">
                  <span className="monsoon-card-icon">🌧️</span>

                  <h3>Rainy moments</h3>

                  <p>Every raindrop leaves a tiny splash.</p>

                  <span className="monsoon-hover-hint">
                    Watch the water ripple
                  </span>
                </div>
              </MonsoonSurface>

              <MonsoonSurface
                enabled={monsoonSurfacesEnabled}
                maxImpacts={80}
                className="monsoon-demo-surface"
              >
                <div className="monsoon-demo-card">
                  <span className="monsoon-card-icon">💧</span>

                  <h3>Water in motion</h3>

                  <p>Multiple impacts create overlapping ripples.</p>

                  <span className="monsoon-hover-hint">
                    Multiple water impacts
                  </span>
                </div>
              </MonsoonSurface>

              <MonsoonSurface
                enabled={monsoonSurfacesEnabled}
                maxImpacts={100}
                className="monsoon-demo-surface"
              >
                <div className="monsoon-demo-card">
                  <span className="monsoon-card-icon">🌊</span>

                  <h3>Little water worlds</h3>

                  <p>Experience rainfall interacting with UI surfaces.</p>

                  <span className="monsoon-hover-hint">
                    Natural splash effects
                  </span>
                </div>
              </MonsoonSurface>
            </div>
          </section>
        )}

        {/* FOOTER */}

        <footer>Built with SeasonFX</footer>
      </main>
    </div>
  );
}

// ==========================================
// APPLICATION ENTRY
// ==========================================

createRoot(document.getElementById("root")).render(<App />);

