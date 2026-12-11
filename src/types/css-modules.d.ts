declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}

// Plain stylesheets imported only for their side effect (global.css, the
// MapLibre stylesheet). TypeScript 7 checks side-effect imports, so they
// need a declaration too.
declare module '*.css';
