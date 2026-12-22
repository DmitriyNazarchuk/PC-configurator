import React, { useEffect, useRef, useState } from 'react';

const VERTEX = `
attribute vec2 position;
varying vec2 uv;
void main() {
  uv = vec2(position.x * 0.5 + 0.5, 0.5 - position.y * 0.5);
  gl_Position = vec4(position, 0.0, 1.0);
}`;

// Top half of each frame is the premultiplied colour, bottom half is the alpha matte.
const FRAGMENT = `
precision mediump float;
uniform sampler2D frame;
varying vec2 uv;
void main() {
  vec3 color = texture2D(frame, vec2(uv.x, uv.y * 0.5)).rgb;
  float alpha = texture2D(frame, vec2(uv.x, uv.y * 0.5 + 0.5)).r;
  gl_FragColor = vec4(min(color, vec3(alpha)), alpha);
}`;

function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  // The frame is not a power of two, so it needs clamping and no mipmaps.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  return (video) => {
    const size = video.videoWidth;
    if (canvas.width !== size) {
      canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// Transparent video for Safari and iOS, which ignore the alpha channel of WebM: a plain
// H.264 file is composited on a canvas. The still image shows until the first frame and
// stays if playback is blocked (for example in Low Power Mode).
export default function AlphaVideo({ src, poster, className }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const draw = createRenderer(canvas);
    if (!draw) return undefined;

    let frame = 0;
    let visible = true;
    let lastTime = -1;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (video.readyState < 2 || video.currentTime === lastTime) return;
      lastTime = video.currentTime;
      draw(video);
      setPlaying(true);
    };
    const play = () => {
      if (visible) video.play().catch(() => {});
    };

    // React does not reliably set the attribute, and iOS only autoplays muted video.
    video.muted = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (!visible) return video.pause();
      play();
      tick();
    });
    observer.observe(canvas);
    // A tap is enough to start a video that autoplay refused.
    window.addEventListener('touchend', play, { passive: true });
    window.addEventListener('click', play);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('touchend', play);
      window.removeEventListener('click', play);
      video.pause();
    };
  }, [src]);

  return (
    <>
      {!playing && <img className={className} src={poster} alt="" />}
      <canvas ref={canvasRef} className={`${className} alpha-video-canvas`} aria-hidden="true" />
      <video
        ref={videoRef}
        className="alpha-video-source"
        src={src}
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        aria-hidden="true"
      />
    </>
  );
}
