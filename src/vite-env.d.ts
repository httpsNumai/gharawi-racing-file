/// <reference types="vite/client" />

// The 3D car model is imported as a URL like any other media file.
declare module "*.glb" {
  const src: string;
  export default src;
}
