// Holds no sockets until Effort #6 (ADR 0004) fills in LISTEN/NOTIFY fan-out.
console.log("realtime ready");

// A top-level await with nothing left to settle it gets killed as a stuck
// promise, so an active timer is what actually keeps this process up.
setInterval(() => undefined, 1 << 30);
