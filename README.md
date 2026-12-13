# SeasonFX

Beautiful, lightweight seasonal particle backgrounds for React applications.

SeasonFX brings animated seasonal effects to your website using HTML Canvas, with configurable particle intensity, speed, wind, colors, and automatic light/dark theme support.

## Features

- Animated seasonal particle backgrounds
- Winter snowfall and Autumn falling leaves
- Five Autumn leaf shapes: Maple, Oak, Birch, Ginkgo, and Classic
- Customizable Autumn color palettes
- Canvas-based rendering
- Automatic light/dark theme detection
- Manual light and dark theme selection
- Configurable particle intensity and speed
- Wind control
- Pause and resume support
- Responsive canvas resizing
- Reduced-motion accessibility support
- Lightweight React integration
- Framework-independent internal particle engine

## Installation

```bash
npm install seasonfx
```

**Requirements:** React 18 or later.

## Quick Start

```jsx
import { SeasonalBackground } from "seasonfx";

function App() {
  return (
    <div>
      <SeasonalBackground
        season="winter"
        theme="auto"
        intensity={50}
        speed={1}
      />

      <h1>Welcome to my website!</h1>
    </div>
  );
}

export default App;
```

## Available Seasons

### Winter

Animated snowfall with customizable intensity, speed, wind, and theme-aware snowflake colors.

```jsx
<SeasonalBackground
  season="winter"
  theme="auto"
  intensity={60}
  speed={1.2}
  wind={5}
/>
```

### Autumn

Animated falling leaves with five different leaf shapes and customizable colors.

```jsx
<SeasonalBackground
  season="autumn"
  intensity={60}
  speed={1}
  wind={10}
  leafTypes={["maple", "oak", "ginkgo"]}
/>
```

Available leaf types:

| Leaf Type | Description |
|---|---|
| `maple` | Distinctive pointed maple leaf |
| `oak` | Rounded, lobed oak leaf |
| `birch` | Narrow, serrated birch leaf |
| `ginkgo` | Fan-shaped ginkgo leaf |
| `classic` | Traditional almond-shaped leaf |

Display all leaf types:

```jsx
<SeasonalBackground
  season="autumn"
  leafTypes={[
    "maple",
    "oak",
    "birch",
    "ginkgo",
    "classic"
  ]}
/>
```

Display only one leaf type:

```jsx
<SeasonalBackground
  season="autumn"
  leafTypes={["maple"]}
/>
```

### Custom Autumn Colors

Pass an array of colors to customize the appearance of falling leaves.

```jsx
<SeasonalBackground
  season="autumn"
  colors={[
    "#D97706",
    "#EA580C",
    "#DC2626",
    "#B45309",
    "#CA8A04"
  ]}
/>
```

## Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `season` | string | `"winter"` | Seasonal effect: `"winter"` or `"autumn"` |
| `theme` | string | `"auto"` | Theme: `"auto"`, `"light"`, or `"dark"` |
| `intensity` | number | `50` | Particle intensity (1–100) |
| `speed` | number | `1` | Particle movement speed |
| `wind` | number | `0` | Horizontal wind influence |
| `maxParticles` | number | `250` | Maximum particle capacity |
| `paused` | boolean | `false` | Pauses the animation |
| `colors` | string[] | Effect defaults | Custom Autumn leaf colors |
| `leafTypes` | string[] | All five types | Selects the Autumn leaf shapes |
| `className` | string | `""` | Custom CSS class |
| `style` | object | `{}` | Custom container styles |

## Theme Support

SeasonFX supports three theme modes.

### Automatic Theme

```jsx
<SeasonalBackground theme="auto" />
```

Automatically follows the operating system's light/dark preference and responds to changes.

### Light Theme

```jsx
<SeasonalBackground theme="light" />
```

### Dark Theme

```jsx
<SeasonalBackground theme="dark" />
```

## Customization Examples

### High-Intensity Snowfall

```jsx
<SeasonalBackground
  season="winter"
  intensity={90}
  speed={1.5}
/>
```

### Gentle Snowfall

```jsx
<SeasonalBackground
  season="winter"
  intensity={25}
  speed={0.5}
  wind={2}
/>
```

### Pause Animation

```jsx
<SeasonalBackground paused={true} />
```

### Dynamic Autumn Leaf Selection

The leaf shapes can be changed dynamically without recreating the entire effect.

```jsx
import { useState } from "react";
import { SeasonalBackground } from "seasonfx";

function App() {
  const [leafTypes, setLeafTypes] = useState([
    "maple",
    "oak"
  ]);

  return (
    <>
      <SeasonalBackground
        season="autumn"
        leafTypes={leafTypes}
      />

      <button
        onClick={() => setLeafTypes(["ginkgo"])}
      >
        Show Ginkgo Leaves
      </button>
    </>
  );
}
```

## Accessibility

SeasonFX respects the operating system's `prefers-reduced-motion` setting.

When reduced motion is enabled, particle animation is paused automatically.

## Current Support

| Feature | Status |
|---|---|
| Winter / Snow | Available |
| Autumn / Leaves | Available |
| Maple, Oak, Birch, Ginkgo, Classic | Available |
| Custom Autumn Colors | Available |
| Spring / Petals | Planned |
| Summer / Particles | Planned |
| React Integration | Available |
| Vue Integration | Planned |
| Vanilla JavaScript Integration | Planned |

## Technology

- JavaScript (ES Modules)
- React
- HTML Canvas
- Vite
- Vitest

## Development

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
cd seasonfx
```

Install dependencies:

```bash
npm install
```

Run tests:

```bash
npm test
```

Build the package:

```bash
npm run build
```

Run the demo:

```bash
npm run demo
```

## License

MIT License.