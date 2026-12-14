// Test stand-in for the "server-only" package. In the app, importing a
// server-only module from browser code fails the build; unit tests run in
// Node, so the guard is replaced with this empty module.
export {};
