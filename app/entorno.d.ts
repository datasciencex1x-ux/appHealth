/// <reference types="vite/client" />

declare module '*.module.css' {
  const clases: Readonly<Record<string, string>>;
  export default clases;
}
declare module '*.css';
