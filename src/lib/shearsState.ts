// A single mutable target the scroll choreography writes to and the
// three.js scene eases towards every frame. Keeps GSAP and R3F decoupled.
// The model lies flat in its own X-Z plane, so rx near -PI/2 turns the face
// of the shears toward the camera; ry spins them within that plane.
export const shearsState = {
  x: 0.95,
  y: -0.02,
  z: 0,
  rx: -1.3,
  ry: 0.75,
  rz: 0.12,
  open: 0.28, // 0 closed, 1 fully open
  scale: 1,
  opacity: 1,
  visible: true,
}

/**
 * The atelier drives the shears from its own copy, so the hero's scrubbed
 * timeline and the atelier's never race for the same numbers. The canvas
 * reads whichever section is in view.
 */
export const atelierShears = { ...shearsState, opacity: 0, scale: 0.6 }
