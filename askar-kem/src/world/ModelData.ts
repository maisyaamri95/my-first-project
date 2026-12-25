// every packed model, person and texture as a base64 data URL, in one lazily loaded chunk
export const MODELS = import.meta.glob('../assets/models/*.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
export const ORANG = import.meta.glob('../assets/orang/*', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
export const TEKSTUR = import.meta.glob('../assets/tekstur/*', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
