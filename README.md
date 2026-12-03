# Millrace

An interactive Three.js mill on a floating, 96 × 96 voxel landscape with a mountain spring, two cascades, a steel-reinforced timber wheel and three cattle. The self-contained static site includes Three.js r170 and OrbitControls.

## Run

From the repository root, run `python3 -m http.server 8000 --directory dist` and open http://localhost:8000. Run the physics checks with `npm test`. No package installation or build step is required.

## Controls

Drag to orbit and pinch or scroll to zoom. With the scene focused, use the arrow keys to orbit, + and − to zoom, and Space to pause. Adjust spring discharge from 0 to 8 m³/s (starting at 3 m³/s) and brake load independently. The current and RPM readouts show the response. Reset restores the starting view and releases the brake.

## Physics

A prescribed mountain stream descends past the house and spills over the exposed edge. At the wheel, velocity scales with source discharge to the power of 0.8 and wetted width scales with velocity to the power of 0.25, satisfying Q = A v at steady state. The reference section carries 0.96 m³/s through 0.60 m². A first-order response smooths changes. Surface tracers follow the stream and accelerate on the falls. At 120 fixed steps per simulated second, the wheel model samples submerged strips on each of its 16 paddles. Quadratic drag from the relative water velocity generates shaft torque. Wheel inertia, bearing losses and a friction brake determine angular speed. The RPM readout and 3D wheel both use that state. This is a prescribed-current model. Paddle wakes and pressure feedback into the stream are outside its scope.

## Source

- `dist/physics.js` contains the wheel model in SI units.
- `dist/scene.js` generates the mill, steel fittings, trees and cattle.
- `dist/watershed.js`, `terrain.js` and `river.js` define the stream route, voxel terrain and variable-width water surface.
- `dist/app.js` handles time stepping, interaction and the camera.
- `dist/software-renderer.js` provides a depth-buffered canvas renderer when WebGL 2 is unavailable.
- `tests/physics.test.js` exercises startup, steady flow, coasting and braking.

## Hydroelectric village

Four cottages and their street lamps share a distribution line from the wheel-driven generator. Each circuit lights at another 500 W of available output. The generator represents an adjustable resistive load with 85% shaft-to-electric efficiency. The station integrates electrical power over simulation time to report kWh.

The spring feeds a finite reservoir. Gate discharge depends on opening and water level. Any overflow joins the millrace, and the current responds progressively to the combined release. Day, Night and Cycle control scene lighting. The automatic cycle spends 40 simulation seconds in each lighting state.

## Battery storage

The four cottage circuits have a combined 2 kW demand. After supplying them, the generator sends surplus electricity to a 5 kWh battery. The battery automatically covers a shortfall, including when the generator disconnects. Charging and discharging are each 95% efficient. A dump load absorbs surplus when the battery is full. The battery starts empty on reset and advances only during simulation time. The generated-energy total records generator output independently of battery storage.
