// every packed model as a base64 data URL, in one lazily loaded chunk
export default import.meta.glob('../assets/models/*.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>;
