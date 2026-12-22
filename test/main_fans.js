const canvas = document.getElementById('gl'); glInit(canvas); canvas.width = 1920; canvas.height = 1536; R.W = 1920; R.H = 1536;
glPrograms(); postPrograms(); toonPrograms(); buildCrowdAtlas();

const VS = `layout(location=0) in vec2 aCorner; out vec2 vUV; void main(){ vUV = aCorner; gl_Position = vec4(aCorner*2.0-1.0, 0.0, 1.0); }`;
const pr = glProgram(VS, `in vec2 vUV; uniform sampler2D uTex; out vec4 o; void main(){ vec4 c = texture(uTex, vUV); o = vec4(c.rgb + vec3(0.45,0.7,0.55)*(1.0-c.a), 1.0); }`, ['aCorner']);
const gl = R.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, 1920, 1536); gl.disable(gl.DEPTH_TEST); gl.useProgram(pr.p); gl.bindTexture(gl.TEXTURE_2D, CROWD.tex); gl.bindVertexArray(R.quadVAO); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
const im = new Image(); im.onload = () => { document.body.innerHTML = ''; im.style.cssText = 'position:fixed;left:0;top:0'; document.body.appendChild(im); setTimeout(() => document.title = 'ready', 200); }; im.src = canvas.toDataURL();
