// The look of the picture, shared by every quality level: colour grade and air haze are patched into three's own shader
// chunks, so phones on "Rendah" (drawn without post-processing) get the same colours at no extra pass.
import { ShaderChunk } from 'three';
const ganti = (k: 'tonemapping_pars_fragment' | 'fog_fragment', a: string, b: string) => { if (!ShaderChunk[k].includes(a)) throw new Error('Rupa: ' + k); ShaderChunk[k] = ShaderChunk[k].replace(a, b); };
// natural colours: a little less saturated, warm in the light, neutral (not blue) in the shade
ganti('tonemapping_pars_fragment', 'color = ACESOutputMat * color;', `color = saturate( ACESOutputMat * color );
	float gl = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
	float hijau = smoothstep( 0.0, 0.25, color.g - max( color.r, color.b ) );
	color = mix( vec3( gl ), color, 0.93 - 0.14 * hijau );
	color *= mix( vec3( 1.02, 1.0, 0.95 ), vec3( 1.03, 1.0, 0.955 ), smoothstep( 0.02, 0.5, gl ) );
	color = pow( max( color, 0.0 ), vec3( 0.95 ) );`);
// haze that builds up gently from the first metres instead of starting at a line, and glows toward the sun
ganti('fog_fragment', 'float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );', `float fogT = max( 0.0, vFogDepth - fogNear * 0.2 ) / max( 1.0, fogFar - fogNear * 0.2 );
		float fogFactor = max( 1.0 - exp( - 1.2 * pow( fogT, 1.2 ) ), smoothstep( fogNear, fogFar, vFogDepth ) );`);
ganti('fog_fragment', 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `vec3 fogC = fogColor;
	#if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
		fogC += directionalLights[ 0 ].color * 0.045 * pow( max( 0.0, dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ) ), 6.0 );
	#endif
	// drawn straight to the screen (Rendah): the haze needs the same tone curve as everything else
	#ifdef TONE_MAPPING
		fogC = toneMapping( fogC );
	#endif
	fogC = linearToOutputTexel( vec4( fogC, 1.0 ) ).rgb;
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );`);
