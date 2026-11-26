const canvas = document.querySelector(".paint-background");
const gl = canvas && canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "low-power"
});

if (!gl) {
    console.warn("WebGL2 is unavailable; using the static green background.");
} else {
    const vertexSource = `#version 300 es
        const vec2 vertices[3] = vec2[3](
            vec2(-1.0, -1.0),
            vec2(3.0, -1.0),
            vec2(-1.0, 3.0)
        );
        void main() {
            gl_Position = vec4(vertices[gl_VertexID], 0.0, 1.0);
        }
    `;

    const fragmentSource = `#version 300 es
        precision highp float;
        uniform vec2 uResolution;
        uniform vec2 uPointer;
        uniform float uTime;
        uniform float uClick;
        out vec4 outColor;

        float hash(vec2 p) {
            p = fract(p * vec2(123.34, 456.21));
            p += dot(p, p + 45.32);
            return fract(p.x * p.y);
        }

        float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
                mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
                f.y
            );
        }

        float fbm(vec2 p) {
            float value = 0.0;
            float amplitude = 0.5;
            mat2 turn = mat2(0.80, -0.60, 0.60, 0.80);
            for (int i = 0; i < 5; i++) {
                value += amplitude * noise(p);
                p = turn * p * 2.02 + 17.1;
                amplitude *= 0.5;
            }
            return value;
        }

        void main() {
            vec2 uv = gl_FragCoord.xy / uResolution;
            vec2 p = uv - 0.5;
            p.x *= uResolution.x / uResolution.y;

            vec2 mouse = uPointer - 0.5;
            mouse.x *= uResolution.x / uResolution.y;
            vec2 fromMouse = p - mouse;
            float mousePull = exp(-dot(fromMouse, fromMouse) * 10.0);
            p -= fromMouse * mousePull * 0.075;

            float radius = length(p);
            float angle = atan(p.y, p.x);
            float turn = 1.9 * exp(-radius * 1.25) + 0.22 * sin(radius * 5.2 - uTime * 0.18);
            angle += turn + uTime * 0.035;
            vec2 swirl = vec2(cos(angle), sin(angle)) * radius;
            vec2 q = swirl * 4.6;

            vec2 warp = vec2(
                fbm(q + vec2(0.0, uTime * 0.045)),
                fbm(q + vec2(5.2, -uTime * 0.04))
            );
            q += (warp - 0.5) * 3.1;

            float pigment = fbm(q * 1.15 + warp * 1.4);
            float ribbons = 0.5 + 0.5 * sin(q.x * 2.15 + q.y * 1.45 + warp.y * 5.0 + uTime * 0.09);
            float grain = hash(floor(gl_FragCoord.xy * 0.55) + floor(uTime * 3.0)) - 0.5;
            float clickWave = sin(length(fromMouse) * 38.0 - uClick * 8.0) * exp(-length(fromMouse) * 4.5) * exp(-uClick * 1.8);
            float field = pigment * 0.72 + ribbons * 0.2 + clickWave * 0.08 + grain * 0.025;

            vec3 deep = vec3(0.035, 0.24, 0.16);
            vec3 green = vec3(0.10, 0.43, 0.29);
            vec3 mint = vec3(0.23, 0.61, 0.41);
            vec3 light = vec3(0.37, 0.70, 0.48);
            vec3 color = mix(deep, green, smoothstep(0.18, 0.55, field));
            color = mix(color, mint, smoothstep(0.53, 0.75, field));
            color = mix(color, light, smoothstep(0.76, 0.91, field) * 0.48);

            float shade = 1.0 - smoothstep(0.35, 0.9, radius) * 0.28;
            color *= shade;
            outColor = vec4(color, 1.0);
        }
    `;

    const compileShader = (type, source) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error("Balatro background shader failed to compile:", gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    };

    const vertexShader = compileShader(gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
    const program = vertexShader && fragmentShader ? gl.createProgram() : null;

    if (!program) {
        console.error("Balatro background could not create a WebGL program.");
    } else {
        gl.attachShader(program, vertexShader);
        gl.attachShader(program, fragmentShader);
        gl.linkProgram(program);
        gl.deleteShader(vertexShader);
        gl.deleteShader(fragmentShader);

        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error("Balatro background shader failed to link:", gl.getProgramInfoLog(program));
            gl.deleteProgram(program);
        } else {
            const resolutionLocation = gl.getUniformLocation(program, "uResolution");
            const pointerLocation = gl.getUniformLocation(program, "uPointer");
            const timeLocation = gl.getUniformLocation(program, "uTime");
            const clickLocation = gl.getUniformLocation(program, "uClick");
            const pointer = { x: 0.5, y: 0.5 };
            const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            let clickTime = 10;
            let startTime = performance.now();
            let frame = 0;

            const resize = () => {
                const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
                const width = Math.max(1, Math.floor(window.innerWidth * ratio));
                const height = Math.max(1, Math.floor(window.innerHeight * ratio));
                if (canvas.width !== width || canvas.height !== height) {
                    canvas.width = width;
                    canvas.height = height;
                    gl.viewport(0, 0, width, height);
                }
            };

            const render = (now) => {
                resize();
                gl.useProgram(program);
                gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
                gl.uniform2f(pointerLocation, pointer.x, pointer.y);
                gl.uniform1f(timeLocation, reducedMotion ? 0 : (now - startTime) / 1000);
                gl.uniform1f(clickLocation, clickTime);
                gl.drawArrays(gl.TRIANGLES, 0, 3);
                if (!reducedMotion) {
                    clickTime += 1 / 60;
                    frame = requestAnimationFrame(render);
                }
            };

            window.addEventListener("pointermove", (event) => {
                pointer.x = event.clientX / window.innerWidth;
                pointer.y = 1 - event.clientY / window.innerHeight;
            }, { passive: true });

            window.addEventListener("pointerdown", (event) => {
                pointer.x = event.clientX / window.innerWidth;
                pointer.y = 1 - event.clientY / window.innerHeight;
                clickTime = 0;
            }, { passive: true });

            window.addEventListener("resize", resize, { passive: true });
            document.addEventListener("visibilitychange", () => {
                if (document.hidden) {
                    cancelAnimationFrame(frame);
                } else if (!reducedMotion) {
                    frame = requestAnimationFrame(render);
                }
            });

            gl.clearColor(0.07, 0.32, 0.22, 1);
            frame = requestAnimationFrame(render);
        }
    }
}
