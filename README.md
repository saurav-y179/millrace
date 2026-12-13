# Millrace

An interactive Three.js mill on a floating, 124 × 124 voxel landscape with a mountain spring, two cascades, a steel-reinforced timber wheel and three cattle. The self-contained static site includes Three.js r170 and OrbitControls.

## Run

From the repository root, run `python3 -m http.server 8000 --directory dist` and open http://localhost:8000. Run the physics checks with `npm test`. No package installation or build step is required.

## Controls

Drag to orbit and pinch or scroll to zoom. With the scene focused, use the arrow keys to orbit, + and − to zoom, and Space to pause. The bottom bar has pause, reservoir gate, RPM and reset. Settings contains spring discharge (0–8 m³/s), generator load, brake, grid connection and lighting. Expand Station readings for flow, shaft and energy meters. Reset restores the starting view and releases the brake.

## Physics

The stream crosses two cascades and drives the wheel before curving under a footbridge toward a permanent lake. A narrow canal carries water to the flooded half of the rice field. Lake stage and irrigation are prescribed visually. At the wheel, velocity scales with discharge to the power of 0.8 up to 8 m³/s. Above that flow, velocity approaches the ideal speed for the available head and the effective cross-section increases, satisfying Q = A v at steady state. The reference section carries 0.96 m³/s through 0.60 m². A first-order response smooths changes. Surface tracers follow the stream and accelerate on the falls. At 120 fixed steps per simulated second, the wheel model samples submerged strips on each of its 16 paddles. Quadratic drag from the relative water velocity generates shaft torque. Wheel inertia, bearing losses and a friction brake determine angular speed. The RPM readout and 3D wheel both use that state. This is a prescribed-current model. Paddle wakes and pressure feedback into the stream are outside its scope.

## Source

- `dist/physics.js` contains the wheel model in SI units.
- `dist/scene.js` generates the mill, steel fittings, trees and cattle.
- `dist/watershed.js`, `terrain.js` and `river.js` define the stream route, voxel terrain and variable-width water surface.
- `dist/app.js` handles time stepping, interaction and the camera.
- `dist/software-renderer.js` provides a depth-buffered canvas renderer when WebGL 2 is unavailable.
- `tests/physics.test.js` exercises startup, steady flow, coasting and braking.

## Hydroelectric village

Four cottages and their street lamps share a distribution line from the wheel-driven generator. Each circuit lights at another 500 W of available output. The generator represents an adjustable resistive load with 85% shaft-to-electric efficiency. The station integrates electrical power over simulation time to report kWh.

The spring bypasses a 180 m³ side reservoir. A separate hillside seep supplies up to 16% of the spring rate and shuts off when full. Opening the gate adds up to 8 m³/s of stored water depending on level. A chain of 32 reaches delays changes as water travels downstream. When the sources stop, the headwaters recede first, leaving still pools and lake backwater. Day, Night and Cycle control scene lighting. The automatic cycle spends 40 simulation seconds in each lighting state.

## Battery storage

The four cottage circuits have a combined 2 kW demand. After supplying them, the generator sends surplus electricity to a 5 kWh battery. The battery automatically covers a shortfall, including when the generator disconnects. Charging and discharging are each 95% efficient. The charger accepts up to 5 kW. Further surplus travels through the underground grid connection at a simulated ₹4/kWh. Disabling exports sends excess to a dump load. The battery starts empty on reset and advances only during simulation time. The generated-energy total records generator output independently of battery storage.
